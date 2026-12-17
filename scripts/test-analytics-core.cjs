'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../src/analytics/core.js'),'utf8');
const core = vm.runInThisContext(source+'\nLTAnalyticsCore;', {filename:'analytics/core.js'});
const KEY = 'last-two.analytics.distinct.v1';
const ID = 'a1234567-1234-4123-8123-123456789abc';
const ID2 = 'b1234567-1234-4123-8123-123456789abc';
const LOCATION = {origin:'https://blacksmith-tombokiri.github.io',pathname:'/last-two-free/'};
const ENDPOINT = 'https://us.i.posthog.com/i/v0/e/';
function fixture(overrides = {}) {
  const values = new Map([['last-two.rm.save.v1','game data'],['other-app','keep']]);
  const calls = []; let consent = true, reads = 0, writes = 0, generated = 0;
  const storage = {
    getItem(k){reads++;return values.get(k)??null;},
    setItem(k,v){writes++;values.set(k,v);},
    removeItem(k){values.delete(k);}
  };
  const config = {enabled:true,projectToken:'phc_synthetic_test_only',appVersion:'0.10.11',
    hasConsent:()=>consent,getLocation:()=>LOCATION,getStorage:()=>storage,isOnline:()=>true,
    randomId:()=>{generated++;return ID;},
    fetcher:async (url,opts)=>{calls.push({url,...opts,parsed:JSON.parse(opts.body)});return {ok:true};},
    ...overrides};
  return {client:core.create(config), config, calls, values, storage,
    setConsent:v=>{consent=v;}, stats:()=>({reads,writes,generated})};
}
test('classic script load is inert, even without browser globals',()=>{
  const context = vm.createContext({fetch(){throw Error('network');},get localStorage(){throw Error('storage');}});
  const copy = vm.runInContext(source+'\nLTAnalyticsCore;',context);
  assert.equal(copy.events.length,15);
});
test('default constructor sends nothing',async()=>{assert.equal(await core.create().capture('app_open'),false);});
for (const [name,overrides] of [
  ['disabled',{enabled:false}],['non-boolean enable',{enabled:'true'}],['no token',{projectToken:''}],
  ['personal key rejected',{projectToken:'phx_synthetic_test_only'}],['no version',{appVersion:''}],
  ['no consent',{hasConsent:()=>false}],['non-boolean consent',{hasConsent:()=>1}],
  ['consent read failure',{hasConsent:()=>{throw Error();}}],
  ['offline',{isOnline:()=>false}],['file origin',{getLocation:()=>({origin:'null',pathname:'/last-two-free/'})}],
  ['other app same origin',{getLocation:()=>({...LOCATION,pathname:'/ccc/'})}],
  ['wrong host',{getLocation:()=>({...LOCATION,origin:'https://example.com'})}],
  ['subpath',{getLocation:()=>({...LOCATION,pathname:'/last-two-free/debug'})}]
]) test(name+' fails closed before storage/UUID/transport',async()=>{
  const f=fixture(overrides); assert.equal(await f.client.capture('app_open'),false);
  assert.deepEqual(f.stats(),{reads:0,writes:0,generated:0}); assert.equal(f.calls.length,0);
});
test('all 15 events only permit closed event names and value sets',async()=>{
  const cases = [
    ['app_open',{viewport_category:'wide',entry_source:'note'}],['menu_select',{menu:'random'}],
    ['game_start',{game_mode:'normal',rule_type:'network',starting_points:30000,uma:'5-15',activity_id:ID2}],
    ['game_complete',{game_mode:'free',finish_rank:2,duration_sec:60,hands_played:2}],
    ['game_abandon',{game_mode:'miracle'}],['rotation_start',{match_format:'STANDARD'}],
    ['rotation_complete',{match_format:'LONG',matches_completed:4,finish_rank:1}],
    ['rotation_resume',{match_format:'LONG',matches_completed:2}],
    ['training_start',{training_theme:'DIVIDE',training_tier:'M'}],
    ['training_complete',{training_theme:'PROTECT',duration_sec:25}],
    ['replay_open',{game_mode:'rotation'}],['share_use',{share_action:'export'}],
    ['career_view',{}],['help_view',{}],['settings_change',{setting:'speed'}]
  ];
  const f=fixture();
  assert.deepEqual(core.events,[...cases.map(([n])=>n)]);
  for(const [event,properties] of cases) assert.equal(await f.client.capture(event,properties),true,event);
  assert.equal(f.calls.length,15);
  for(let i=0;i<cases.length;i++){
    const {url,parsed,credentials,referrerPolicy,redirect,headers,method}=f.calls[i];
    assert.equal(url,ENDPOINT);assert.equal(credentials,'omit');assert.equal(referrerPolicy,'no-referrer');
    assert.equal(redirect,'error');assert.equal(method,'POST');assert.deepEqual(headers,{'Content-Type':'application/json'});
    assert.deepEqual(parsed,{api_key:'phc_synthetic_test_only',event:cases[i][0],distinct_id:ID,
      properties:{...cases[i][1],app_version:'0.10.11',analytics_schema:1,'$geoip_disable':true,'$process_person_profile':false}});
  }
  assert.equal(f.stats().generated,1);assert.equal(f.stats().writes,1);
});
test('rejects unknown, raw, nested, malformed or reserved data without side effects',async()=>{
  const f=fixture();let getterInvoked=false;
  const getter={get menu(){getterInvoked=true;return 'free';}};
  const cases=[['$pageview',{}],['toString',{}],['__proto__',{}],
    ['app_open',{url:'private-url'}],['app_open',{distinct_id:ID}],['app_open',{'$geoip_disable':false}],
    ['app_open',{app_version:'0.10.11'}],['app_open',{entry_source:'https://note.com/private'}],
    ['app_open',{viewport_category:{w:1280}}],['menu_select',{menu:'dev'}],['menu_select',{}],
    ['menu_select',getter],['menu_select',Object.create({menu:'free'})],
    ['game_start',{game_mode:'free',seed:123}],['game_start',{game_mode:'free',hand:['m1']}],
    ['game_start',{game_mode:'free',rule_type:'m-league',starting_points:30000}],
    ['game_complete',{game_mode:'free',finish_rank:5}],['game_complete',{game_mode:'free',duration_sec:1}],
    ['game_complete',{game_mode:'free',hands_played:Infinity}],['game_abandon',{game_mode:'free',activity_id:'raw-save-id'}],
    ['rotation_complete',{match_format:'STANDARD',matches_completed:5}],['settings_change',{setting:'email'}],
    ['career_view',{[Symbol('private')]:1}],['career_view',[]],['career_view',null]];
  for(const [event,props] of cases) assert.equal(await f.client.capture(event,props),false,event);
  assert.equal(getterInvoked,false);assert.equal(f.calls.length,0);assert.deepEqual(f.stats(),{reads:0,writes:0,generated:0});
});
test('stored UUID survives a new instance without extra ID creation',async()=>{
  const f=fixture();assert.equal(await f.client.capture('app_open'),true);
  const next=core.create({...f.config,randomId:()=>{throw Error('must reuse');}});
  assert.equal(await next.capture('app_open'),true);assert.equal(f.calls[1].parsed.distinct_id,ID);
});
test('storage access denied, malformed ID, or silent failed write fails closed',async()=>{
  for(const f of [fixture({getStorage:()=>{throw Error('denied');}}),fixture({randomId:()=>null}),
    fixture({getStorage:()=>({getItem:()=>null,setItem:()=>{}})})]){
    assert.equal(await f.client.capture('app_open'),false);assert.equal(f.calls.length,0);
  }
  const f=fixture();f.values.set(KEY,'some private data');assert.equal(await f.client.capture('app_open'),false);
});
test('while consent changes before microtask, no transport occurs',async()=>{
  const f=fixture();const p=f.client.capture('app_open');f.setConsent(false);assert.equal(await p,false);
  assert.equal(f.calls.length,0);assert.equal(await f.client.capture('app_open'),false);
});
test('withdrawal aborts pending request and removes only analytics ID',async()=>{
  let signal;const f=fixture({fetcher:(_,opts)=>{signal=opts.signal;return new Promise(()=>{});}});
  const p=f.client.capture('app_open');await Promise.resolve();f.setConsent(false);
  assert.equal(f.client.revoke(),true);assert.equal(signal.aborted,true);assert.equal(await p,false);
  assert.equal(f.values.has(KEY),false);assert.equal(f.values.get('last-two.rm.save.v1'),'game data');
  assert.equal(f.values.get('other-app'),'keep');f.setConsent(true);assert.equal(await f.client.capture('app_open'),false);
});
test('explicit new opt-in uses a fresh instance and new UUID',async()=>{
  const f=fixture();await f.client.capture('app_open');f.client.revoke();
  const next=core.create({...f.config,randomId:()=>ID2});assert.equal(await next.capture('app_open'),true);
  assert.equal(f.calls[1].parsed.distinct_id,ID2);
});
test('network failure, HTTP failure, synchronous failure are swallowed, with no retry',async()=>{
  for(const fetcher of [()=>{throw Error('fail');},async()=>{throw Error('offline');},async()=>({ok:false,status:429})]){
    let attempts=0;const f=fixture({fetcher:(...a)=>{attempts++;return fetcher(...a);}});
    assert.equal(await f.client.capture('app_open'),false);assert.equal(attempts,1);
  }
});
test('timeout aborts and releases the pending slot',async()=>{
  let signal;const f=fixture({timeoutMs:10,fetcher:(_,opts)=>{signal=opts.signal;return new Promise(()=>{});}});
  assert.equal(await f.client.capture('app_open'),false);assert.equal(signal.aborted,true);
  assert.equal(await f.client.capture('app_open'),false);
});
test('concurrent bound is four, overflow is dropped without queueing',async()=>{
  let requests=0;const f=fixture({fetcher:()=>{requests++;return new Promise(()=>{});}});
  const tasks=Array.from({length:4},()=>f.client.capture('app_open'));
  assert.equal(await f.client.capture('app_open'),false);assert.equal(requests,4);
  f.client.revoke();assert.deepEqual(await Promise.all(tasks),[false,false,false,false]);assert.equal(requests,4);
});
test('explicit index.html production path works, no other shared-origin path allowed',async()=>{
  const f=fixture({getLocation:()=>({...LOCATION,pathname:'/last-two-free/index.html'})});
  assert.equal(await f.client.capture('app_open'),true);
});

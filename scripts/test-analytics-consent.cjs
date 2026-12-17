'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const {core,factory}=vm.runInThisContext(['core','events','consent'].map(p=>read('src/analytics/'+p+'.js')).join('\n')+'\n({core:LTAnalyticsCore,factory:LTAnalyticsConsent});');
const KEY=factory.key, ID='last-two.analytics.distinct.v1', OFF='v1:off';
const uuid=n=>'a1234567-1234-4123-8123-'+String(n).padStart(12,'0');
const location={origin:'https://blacksmith-tombokiri.github.io',pathname:'/last-two-free/'};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(){
 const map=new Map(), requests=[], signals=[], pending=[];
 let nonce=0, identities=0, failRead=false, failSet=false, failRemove=false, hold=false;
 const storage={getItem:k=>{if(failRead)throw Error('read');return map.get(k)??null;},setItem:(k,v)=>{if(failSet)throw Error('set');map.set(k,v);},removeItem:k=>{if(failRemove)throw Error('remove');map.delete(k);}};
 const make=(opts={})=>factory.create({enabled:true,revision:'test-v1',projectToken:'phc_synthetic_only',appVersion:'0.10.11',termsAccepted:()=>true,
  getStorage:()=>storage,getLocation:()=>location,uuid:()=>uuid(++nonce),width:()=>800,
  createTransport:options=>{const t=core.create({...options,randomId:()=>uuid(100+(++identities)),isOnline:()=>true,
   fetcher:async(_,o)=>{requests.push(JSON.parse(o.body));signals.push(o.signal);if(hold)return new Promise(()=>{});return {ok:true};}});
   return {revoke:t.revoke,capture:(...args)=>{const p=t.capture(...args);pending.push(p);return p;}};
  },...opts});
 return {map,requests,signals,make,identities:()=>identities,fail:(r,s,d)=>{failRead=r;failSet=s;failRemove=d;},hold:()=>hold=true,
  drain:async()=>{await flush();await Promise.all(pending.splice(0));}};
}
const game=()=>({s:{rule:'m-league',origin:25000},id:0,final:{log:[{}]}});
const end={final:{rank:[1,2,3,4]}};
test('first visit and explicit denial: zero events, zero identity; unrelated storage preserved',async()=>{
 const f=fixture(),a=f.make();f.map.set('game.save','keep');assert.equal(a.status().state,'unset');a.hooks.start(game());a.hooks.menu('help');assert.equal(a.choose(false),true);a.hooks.open(800);await f.drain();assert.equal(f.map.get(KEY),OFF);assert.equal(f.map.get('game.save'),'keep');assert.equal(f.map.has(ID),false);assert.equal(f.identities(),0);assert.deepEqual(f.requests,[]);
});
test('preview choices persist but cannot start even if enabled flag accidentally set',async()=>{
 const f=fixture(),a=f.make({revision:'preview-v1'});assert.equal(a.choose(true),true);assert.equal(a.status().state,'on');assert.equal(a.status().enabled,false);a.hooks.start(game());await f.drain();assert.equal(f.map.has(ID),false);assert.equal(f.identities(),0);assert.equal(f.requests.length,0);assert.equal(f.make({revision:'reviewed-v2'}).status().state,'unset');
});
test('wrong origin or path never reads or writes storage',()=>{
 for(const loc of [{origin:'null',pathname:'/last-two-free/'},{...location,pathname:'/other/'}]){
  const f=fixture(),a=f.make({getLocation:()=>loc,getStorage:()=>{throw Error('should not read');}});assert.equal(a.status().state,'unavailable');assert.equal(a.choose(true),false);assert.equal(a.choose(false),false);a.hooks.menu('help');assert.equal(f.map.size,0);
 }
});
test('grant starts only new activities, reload preserves ID, repeated allow does not renew epoch',async()=>{
 const f=fixture(),a=f.make(),old=game();a.hooks.start(old);assert.ok(a.choose(true));await f.drain();const epoch=f.map.get(KEY),id=f.map.get(ID);assert.ok(a.choose(true));assert.equal(f.map.get(KEY),epoch);a.hooks.complete(old,end);const g=game();a.hooks.start(g);a.hooks.complete(g,end);await f.drain();assert.deepEqual(f.requests.map(x=>x.event),['app_open','game_start','game_complete']);const reload=f.make();assert.equal(reload.status().state,'on');await f.drain();assert.equal(f.requests.at(-1).distinct_id,id);assert.equal(f.identities(),1);
});
test('withdrawal cancels in-flight work, removes ID and no previous match after regrant',async()=>{
 const f=fixture(),a=f.make();a.choose(true);await f.drain();const old=game(),first=f.map.get(ID);f.hold();a.hooks.start(old);await flush();assert.equal(f.signals.at(-1).aborted,false);assert.ok(a.choose(false));assert.equal(f.signals.at(-1).aborted,true);assert.equal(f.map.has(ID),false);await f.drain();const n=f.requests.length;a.hooks.complete(old,end);assert.ok(a.choose(true));await flush();assert.notEqual(f.map.get(ID),first);a.hooks.complete(old,end);assert.equal(f.requests.length,n+1);a.choose(false);await f.drain();
});
test('cross-tab deny stops hooks even before storage event, aborts pending on sync',async()=>{
 const f=fixture(),a=f.make(),b=f.make();a.choose(true);await f.drain();b.status();await f.drain();f.hold();b.hooks.start(game());await flush();const signal=f.signals.at(-1);assert.ok(a.choose(false));const n=f.requests.length;b.hooks.menu('help');await f.drain();assert.equal(signal.aborted,true);assert.equal(b.status().state,'off');assert.equal(f.requests.length,n);
});
test('rapid off/on across tabs keeps new ID, discards old activity',async()=>{
 const f=fixture(),a=f.make(),b=f.make(),old=game();a.choose(true);b.status();await f.drain();b.hooks.start(old);await f.drain();const previous=f.map.get(ID);a.choose(false);a.choose(true);await f.drain();const current=f.map.get(ID);assert.notEqual(previous,current);b.hooks.complete(old,end);await f.drain();assert.equal(f.map.get(ID),current);assert.equal(f.requests.some(x=>x.event==='game_complete'),false);
});
test('corrupt or old consent version does not activate',async()=>{
 const f=fixture();for(const v of ['true','on','test-v1:on:bad','old-v0:on:'+uuid(1)]){f.map.set(KEY,v);const a=f.make();assert.equal(a.status().state,'unset');a.hooks.open(500);}await f.drain();assert.equal(f.requests.length,0);assert.equal(f.identities(),0);
});
test('blocked reads fail closed, denial falls back to key removal on write failure',async()=>{
 const f=fixture(),a=f.make();a.choose(true);await f.drain();let n=f.requests.length;f.fail(true,true,true);a.hooks.menu('help');assert.equal(a.status().state,'error');await f.drain();assert.equal(f.requests.length,n);f.fail(false,true,false);assert.ok(a.choose(false));assert.equal(f.map.has(KEY),false);assert.equal(f.map.has(ID),false);
});
test('failed denial persistence latches local OFF; retry required; no false success',async()=>{
 const f=fixture(),a=f.make();a.choose(true);await f.drain();f.fail(false,true,true);assert.equal(a.choose(false),false);assert.equal(a.status().issue,'deny-storage');assert.equal(a.status().state,'error');f.fail(false,false,false);const n=f.requests.length;a.hooks.menu('help');await f.drain();assert.equal(f.requests.length,n);assert.ok(a.choose(false));assert.equal(a.status().state,'off');
});
test('ID removal failure denies regrant until cleanup succeeds',async()=>{
 const f=fixture(),a=f.make();a.choose(true);await f.drain();f.fail(false,false,true);assert.equal(a.choose(false),false);assert.equal(a.status().state,'off');assert.equal(a.status().issue,'identity-storage');assert.equal(a.choose(true),false);assert.equal(a.status().state,'error');f.fail(false,false,false);assert.ok(a.choose(true));await f.drain();assert.equal(a.status().state,'on');assert.equal(f.identities(),2);
});
test('failed grant does not claim consent or send',async()=>{
 const f=fixture(),a=f.make();f.fail(false,true,false);assert.equal(a.choose(true),false);assert.equal(a.status().state,'error');a.hooks.menu('help');await f.drain();assert.equal(f.requests.length,0);assert.equal(f.map.has(ID),false);
});
test('clear storage stops collection; new consent must be explicit',async()=>{
 const f=fixture(),a=f.make();a.choose(true);await f.drain();f.map.clear();a.hooks.menu('help');await f.drain();assert.equal(a.status().state,'unset');assert.equal(f.requests.length,1);
});
test('source UI is optional, independent, trusted, and no network activation',()=>{
 const html=read('src/index.template.html'),boot=read('src/analytics/boot.js'),src=read('src/analytics/consent.js');
 for(const id of ['analyticsAllow','analyticsDeny','analyticsConsentStatus'])assert.equal(html.match(new RegExp('id="'+id+'"','g')).length,1);
 assert.match(html,/role="status" aria-live="polite">OFF（初期設定）/);
 assert.match(boot,/if\(e\.isTrusted\)\{LTConsent\.choose\(true\)/);
 assert.match(boot,/addEventListener\('storage'/);
 assert.match(src,/const LTConsent=LTAnalyticsConsent\.create\(\{termsAccepted:/);
 assert.doesNotMatch(read('src/ui/config-options.js'),/analyticsConsent|analyticsAllow|analyticsDeny/);
 assert.match(html,/connect-src 'none'/);
});

test('actual boot UI only accepts trusted clicks and refreshes on cross-tab events',()=>{
 const f=fixture(),a=f.make({revision:'preview-v1'}),elements=new Map(),windowHandlers={},documentHandlers={};
 const element=id=>{if(!elements.has(id))elements.set(id,{disabled:false,textContent:'',addEventListener(name,fn){this[name]=fn;}});return elements.get(id);};
 vm.runInNewContext(read('src/analytics/boot.js'),{LTConsent:a,LTAnalytics:a.hooks,LTAnalyticsConsent:factory,$:element,
  addEventListener:(n,fn)=>windowHandlers[n]=fn,document:{addEventListener:(n,fn)=>documentHandlers[n]=fn,hidden:false}});
 const allow=element('analyticsAllow'),deny=element('analyticsDeny'),status=element('analyticsConsentStatus');
 assert.match(status.textContent,/OFF（未選択）/);allow.click({isTrusted:false});assert.equal(f.map.has(KEY),false);
 allow.click({isTrusted:true});assert.match(status.textContent,/ON（許可済み）/);assert.equal(allow.disabled,true);
 const b=f.make({revision:'preview-v1'});b.choose(false);windowHandlers.storage({key:KEY});assert.match(status.textContent,/OFF（拒否済み）/);assert.equal(allow.disabled,false);
 b.choose(true);documentHandlers.visibilitychange();assert.match(status.textContent,/ON（許可済み）/);
 deny.click({isTrusted:true});assert.equal(f.map.get(KEY),OFF);
});
test('withdrawal before queued fetch microtask prevents transmission across tabs',async()=>{
 const f=fixture(),a=f.make(),b=f.make();a.choose(true);b.status();await f.drain();const n=f.requests.length;
 a.hooks.start(game());b.choose(false);a.sync();await f.drain();assert.equal(f.requests.length,n);assert.equal(f.map.has(ID),false);
});

test('new disclosure invalidates old preview, and every preview revision is inert',async()=>{
 const f=fixture();const old=f.make({revision:'preview-v1'});old.choose(true);
 const next=f.make({revision:'preview-1-1'});assert.equal(next.status().state,'unset');
 assert.ok(next.choose(true));next.hooks.start(game());await f.drain();
 assert.equal(next.status().enabled,false);assert.equal(f.requests.length,0);assert.equal(f.map.has(ID),false);
 assert.equal(f.make({revision:'privacy-1-1'}).status().state,'unset');
});
test('mandatory terms acceptance alone is insufficient and current terms are checked live',async()=>{
 const f=fixture();let accepted=false;
 const a=f.make({revision:'privacy-1-1',termsAccepted:()=>accepted});
 assert.equal(a.status().state,'terms');assert.equal(a.choose(true),false);accepted=true;
 a.hooks.start(game());await f.drain();assert.equal(f.requests.length,0);
 assert.ok(a.choose(true));await f.drain();const g=game();a.hooks.start(g);await f.drain();
 accepted=false;a.hooks.complete(g,end);await f.drain();assert.equal(a.status().state,'terms');
 assert.deepEqual(f.requests.map(x=>x.event),['app_open','game_start']);
 accepted=true;a.hooks.complete(g,end);await f.drain();assert.equal(f.requests.some(x=>x.event==='game_complete'),false);
});
test('privacy notice is shared by mandatory terms and separate optional UI',()=>{
 const html=read('src/index.template.html'),terms=read('src/ui/terms-preview.js');
 for(const phrase of ['PostHog, Inc.','US Cloud','IPアドレス','ランダムID','初期設定はOFF','既送信','無料プランの標準イベント保存期間は1年','問い合わせ窓口は準備中'])assert.ok(html.includes(phrase),phrase);
 assert.match(terms,/const version='1\.1', key='last-two\.terms\.accepted'/);
 assert.match(terms,/計測への許可は本規約への同意には含まれません/);
 assert.match(terms,/document\.getElementById\('analyticsPrivacyNotice'\)/);
 assert.doesNotMatch(terms,/LTConsent\.choose|analyticsAllow/);
 assert.match(html,/connect-src 'none'/);
});

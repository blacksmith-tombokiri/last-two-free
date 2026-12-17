'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../src/analytics/events.js'),'utf8');
const coreSource=fs.readFileSync(path.join(__dirname,'../src/analytics/core.js'),'utf8');
const {factory,core}=vm.runInThisContext(coreSource+'\n'+source+'\n({factory:LTAnalyticsEvents,core:LTAnalyticsCore});');
const ID='a1234567-1234-4123-8123-123456789abc';
function setup(){let on=true,t=0,n=0;const calls=[];const e=factory.create({enabled:()=>on,capture:(event,p)=>{calls.push([event,p]);},uuid:()=>{n++;return ID;},now:()=>t});return {e,calls,set:v=>on=v,time:v=>t=v,ids:()=>n,names:()=>calls.map(x=>x[0])};}
const scenario={rule:'network',origin:30000,network:{uma:'10-20'},scores:[1,2,3,4],seed:999};
const game=(kind='normal')=>({s:scenario,ltMode:{kind,theme:'PROTECT',tier:'M'},id:2,final:{log:[{},{}]},seed:123});
const end={final:{rank:[1,2,4,3],scores:[1,2,3,4]}};
const session=()=>({plan:{format:'LONG',scenario},completedCount:0,standings:{ranksByPlayer:{YOU:2}},id:'private'});
test('default disabled and no reads of game when disabled',()=>{const e=factory.create();let reads=0;const bad=new Proxy({},{get(){reads++;throw Error('read');}});e.start(bad);e.complete(bad,bad);e.rotation(bad);e.open(999);assert.equal(reads,0);});
test('no collection before consent or retrospective completion',()=>{const f=setup(),g=game();f.set(false);f.e.start(g);f.e.open(300);assert.equal(f.ids(),0);f.set(true);f.e.complete(g,end);assert.deepEqual(f.calls,[]);f.e.open(300);assert.deepEqual(f.names(),['app_open']);});
test('open once, known menu and HELP only',()=>{const f=setup();f.e.open(1200);f.e.open(300);f.e.menu('dev');f.e.menu('help');f.e.menu('random');assert.deepEqual(f.calls,[['app_open',{viewport_category:'wide'}],['menu_select',{menu:'help'}],['help_view',{}],['menu_select',{menu:'random'}]]);});
test('start and finish exactly once with safe scalar payload and correct engine rank',()=>{const f=setup(),g=game();f.e.start(g);f.e.start(g);f.time(12600);f.e.complete(g,end);f.e.complete(g,end);f.e.abandon(g,{});assert.deepEqual(f.calls,[['game_start',{game_mode:'normal',rule_type:'network',starting_points:30000,uma:'10-20',activity_id:ID}],['game_complete',{game_mode:'normal',rule_type:'network',starting_points:30000,uma:'10-20',activity_id:ID,duration_sec:15,finish_rank:4,hands_played:2}]]);});
test('training adds dedicated events without extra general events',()=>{const f=setup(),g=game('training');f.e.start(g);f.e.complete(g,end);assert.deepEqual(f.names(),['game_start','training_start','game_complete','training_complete']);});
test('explicit abandonment terminal once, no fake completion',()=>{const f=setup(),g=game();f.e.start(g);f.e.abandon(g,{});f.e.abandon(g,{});f.e.complete(g,end);assert.deepEqual(f.names(),['game_start','game_abandon']);});
test('excluded debug and restored games not counted',()=>{const f=setup(),g=game();f.e.start(g,false);f.e.complete(g,end);f.e.abandon(g,{});assert.deepEqual(f.calls,[]);assert.equal(f.ids(),0);});
test('RM four games one set start and complete, not a fifth game',()=>{const f=setup(),s=session();for(let i=0;i<4;i++){f.e.rotation(s);const g=game();g.ltRotation={number:i+1};f.e.start(g);f.e.complete(g,end);s.completedCount++;f.e.rotationComplete(s);}f.e.rotationComplete(s);assert.equal(f.names().filter(n=>n==='game_start').length,4);assert.equal(f.names().filter(n=>n==='game_complete').length,4);assert.equal(f.names().filter(n=>n==='rotation_start').length,1);assert.equal(f.names().filter(n=>n==='rotation_complete').length,1);});
test('resume is not new start, completed saved set is not re-counted',()=>{const f=setup(),s=session();s.completedCount=2;f.e.rotation(s,true);s.completedCount=4;f.e.rotationComplete(s);f.e.rotation(s,true);const old=session();old.completedCount=4;f.e.rotation(old,true);f.e.rotationComplete(old);assert.deepEqual(f.names(),['rotation_resume','rotation_complete']);assert.equal(f.calls[0][1].matches_completed,2);assert.equal(Object.hasOwn(f.calls[1][1],'duration_sec'),false);});
test('reset prevents pre-withdrawal game completion',()=>{const f=setup(),g=game();f.e.start(g);f.e.reset();f.e.complete(g,end);assert.deepEqual(f.names(),['game_start']);});
test('feature events contain no raw user data',()=>{const f=setup();f.e.replay();f.e.share('copy');f.e.share('import');f.e.share('export');f.e.share('raw');f.e.career();f.e.setting('speed');f.e.setting('email');assert.deepEqual(f.names(),['replay_open','share_use','share_use','share_use','career_view','settings_change']);});
test('capture failure does not escape hook',async()=>{for(const capture of [()=>{throw Error('fail');},()=>Promise.reject(Error('fail'))]){const e=factory.create({enabled:()=>true,capture,uuid:()=>ID});assert.doesNotThrow(()=>e.start(game()));await Promise.resolve();}});
test('manifest order and network block remain intact',()=>{const root=path.join(__dirname,'..'),m=JSON.parse(fs.readFileSync(path.join(root,'build-manifest.json'))),p=m.script_parts;assert.ok(p.indexOf('src/analytics/core.js')<p.indexOf('src/analytics/events.js'));assert.ok(p.indexOf('src/analytics/events.js')<p.indexOf('src/ui/config-options.js'));assert.ok(p.indexOf('src/analytics/events.js')<p.indexOf('src/analytics/consent.js'));assert.ok(p.indexOf('src/analytics/consent.js')<p.indexOf('src/ui/config-options.js'));assert.equal(p.at(-1),'src/analytics/boot.js');assert.match(fs.readFileSync(path.join(root,'src/index.template.html'),'utf8'),/connect-src 'none'/);assert.equal(JSON.parse(fs.readFileSync(path.join(root,'public-build-policy.json'))).status,'BLOCKED');});
test('all 15 events pass the real core allowlist using only synthetic transport',async()=>{
 const requests=[],pending=[],storage=new Map();
 const transport=core.create({enabled:true,projectToken:'phc_synthetic_test_only',appVersion:'0.10.11',hasConsent:()=>true,
 getLocation:()=>({origin:'https://blacksmith-tombokiri.github.io',pathname:'/last-two-free/'}),getStorage:()=>({getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}),isOnline:()=>true,randomId:()=>ID,fetcher:async(_,o)=>{requests.push(JSON.parse(o.body));return {ok:true};}});
 const e=factory.create({enabled:()=>true,uuid:()=>ID,now:()=>0,capture:(n,p)=>{pending.push(transport.capture(n,p));}});
 const drain=async()=>{const batch=pending.splice(0);assert.ok((await Promise.all(batch)).every(Boolean));};
 e.open(1200);e.menu('help');await drain();
 const g=game('training');e.start(g);await drain();e.complete(g,end);await drain();
 const a=game();e.start(a);e.abandon(a,{});await drain();
 const s=session();e.rotation(s);await drain();s.completedCount=4;e.rotationComplete(s);await drain();
 const resumed=session();resumed.completedCount=2;e.rotation(resumed,true);await drain();
 e.replay();e.share('export');e.career();e.setting('speed');await drain();
 assert.deepEqual([...new Set(requests.map(x=>x.event))].sort(),[...core.events].sort());
 assert.ok(requests.every(x=>!Object.hasOwn(x.properties,'seed')&&!Object.hasOwn(x.properties,'scores')));
});
test('source anchors consume RM entry once and exclude debug restore retries',()=>{
 const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
 assert.match(read('src/ui/rotation/controller.js'),/if\(this\.analyticsEntry!==null\)\{LTAnalytics\.rotation\([^;]+;[^}]+this\.analyticsEntry=null;\}LTAnalytics\.start\(game\)/);
 assert.match(read('src/diagnostics/debug-config.js'),/state=f\.state\(\);analyticsExcludedLaunch=true/);
 assert.match(read('src/ui/live-flow.js'),/state=next;if\(next\.final\)\{LTAnalytics\.complete/);
});

test('classic bundle begins in strict mode',()=>{
 const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const parts=JSON.parse(read('build-manifest.json')).script_parts;
 assert.deepEqual(parts.slice(0,3),['src/ui/bootstrap.js','src/analytics/core.js','src/analytics/events.js']);
 assert.match(read(parts[0]).trimStart(),/^'use strict';/);
});

test('RM controller distinguishes personal saves from shared codes on first match only',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../src/ui/rotation/controller.js'),'utf8');
 for(const [entry,expected] of [
  ['new',['start']],['resume',['resume']],['import',['resume']],['code',['start','import']]
 ]){
  const calls=[];
  const ui=vm.runInNewContext("'use strict'; let game,state,paused,riichiMode;\n"+source+'\nRMUI',{
   busy:false,releaseMatch(){},$:()=>({classList:{add(){}}}),LTSE:{prepare(){}},message(){},render(){},
   LTAnalytics:{rotation:(_,resume)=>calls.push(resume?'resume':'start'),share:a=>calls.push(a),start:()=>calls.push('game')}
  });
  ui.session={phase:'READY',plan:{format:'STANDARD'}};
  ui.bridge={startNext:()=>({token:{matchNo:2},state:{}}),get liveGame(){return {};}};
  ui.analyticsEntry=entry;
  await ui.next();
  await ui.next();
  assert.deepEqual(calls,[...expected,'game','game'],entry);
 }
});

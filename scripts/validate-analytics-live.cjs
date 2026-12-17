'use strict';
// Manual QA only. Never included in build-manifest and never sent from CI.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const {core,consent}=vm.runInThisContext(['core','events','consent'].map(p=>read('src/analytics/'+p+'.js')).join('\n')+'\n({core:LTAnalyticsCore,consent:LTAnalyticsConsent})');
const ORIGIN='https://blacksmith-tombokiri.github.io',ENDPOINT='https://us.i.posthog.com/i/v0/e/';
const QA_PREFIX='qa_pa0966__', ID='last-two.analytics.distinct.v1';
const send=process.argv.includes('--send'),probe=process.argv.includes('--probe');
if(probe&&!send)throw Error('--probe requires --send');
if(send&&process.env.LT_QA_SEND!=='approved')throw Error('Explicit QA authorization required');
const projectToken=send?process.env.LT_QA_PROJECT_TOKEN:'phc_synthetic_only';
if(!/^phc_[A-Za-z0-9_-]{8,128}$/.test(projectToken||''))throw Error('Missing QA project token');
const runId=crypto.randomUUID(),map=new Map(),wire=[],pending=[],results=[];
const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
const scenario={rule:'network',origin:30000,network:{uma:'10-20'}};
const game=(kind='normal')=>({s:scenario,ltMode:{kind,theme:'PROTECT',tier:'M'},id:0,final:{log:[{}]}});
const end={final:{rank:[2,1,3,4]}};
const session=(completedCount=0)=>({plan:{format:'LONG',scenario},completedCount,standings:{ranksByPlayer:{YOU:2}}});
function make(){
 return consent.create({enabled:true,revision:'qa-0966',projectToken,appVersion:'0.10.11',termsAccepted:()=>true,
  getStorage:()=>storage,getLocation:()=>({origin:ORIGIN,pathname:'/last-two-free/'}),width:()=>1280,
  createTransport:options=>{
   const t=core.create({...options,isOnline:()=>true,timeoutMs:send?10000:3000,
    fetcher:async(url,o)=>{
     // Never emit a production event name. Run ID is QA-only; never present in production core.
     assert.equal(url,ENDPOINT);assert.equal(o.credentials,'omit');assert.equal(o.referrerPolicy,'no-referrer');assert.equal(o.mode,'cors');
     const body=JSON.parse(o.body);assert.ok(core.events.includes(body.event));assert.equal(body.properties.$geoip_disable,true);assert.equal(body.properties.$process_person_profile,false);
     body.event=QA_PREFIX+body.event;body.properties.qa_run_id=runId;
     wire.push({event:body.event,distinct_id:body.distinct_id,properties:body.properties});
     if(!send)return {ok:true};
     // Explicit Origin matches the browser origin. Real browser CORS is verified separately.
     const r=await fetch(url,{...o,headers:{...o.headers,Origin:ORIGIN},body:JSON.stringify(body)});
     // A recognized response is transport acknowledgement only; independently query the QA run.
     const response=await r.json().catch(()=>null);
     const ack=response?.status===1?'1':response?.status==='Ok'?'Ok':'unrecognized';
     results.push({event:body.event,http:r.status,cors:r.headers.get('access-control-allow-origin'),ack});
     return {ok:r.ok&&ack!=='unrecognized'&&[ORIGIN,'*'].includes(r.headers.get('access-control-allow-origin'))};
    }});
   return {revoke:t.revoke,capture:(...args)=>{const p=t.capture(...args);pending.push(p);return p;}};
  }});
}
async function drain(){const p=pending.splice(0);const accepted=await Promise.all(p);assert.ok(accepted.every(Boolean),'Adapter rejected capture; do not retry blindly');}
async function main(){
 if(send){
  const r=await fetch(ENDPOINT,{method:'OPTIONS',headers:{Origin:ORIGIN,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'},signal:AbortSignal.timeout(10000)});
  assert.ok(r.ok);assert.ok([ORIGIN,'*'].includes(r.headers.get('access-control-allow-origin')));assert.match(r.headers.get('access-control-allow-methods')||'',/POST/i);assert.match(r.headers.get('access-control-allow-headers')||'',/content-type/i);
 }
 const a=make(),before=game();
 a.hooks.start(before);a.hooks.menu('help');await drain();assert.equal(wire.length,0);assert.equal(map.has(ID),false);
 assert.ok(a.choose(true));await drain();const first=map.get(ID);assert.ok(first);
 if(probe){assert.equal(wire.length,1);assert.ok(a.choose(false));console.log(JSON.stringify({mode:'live-qa-probe',run_id:runId,events:wire.length,http:results,ingestion:'unverified'}));return;}
 a.hooks.complete(before,end);a.hooks.menu('help');await drain();
 const tr=game('training');a.hooks.start(tr);await drain();a.hooks.complete(tr,end);await drain();
 const g=game();a.hooks.start(g);await drain();a.hooks.abandon(g,{});await drain();
 const rm=session();a.hooks.rotation(rm);await drain();rm.completedCount=4;a.hooks.rotationComplete(rm);await drain();
 const resumed=session(2);a.hooks.rotation(resumed,true);await drain();
 a.hooks.replay();a.hooks.share('export');a.hooks.career();a.hooks.setting('speed');await drain();
 assert.deepEqual([...new Set(wire.map(x=>x.event.slice(QA_PREFIX.length)))].sort(),[...core.events].sort());
 const b=make();b.status();await drain();assert.equal(map.get(ID),first);
 assert.ok(b.choose(false));a.hooks.menu('help');await drain();assert.equal(map.has(ID),false);const count=wire.length;
 a.hooks.replay();b.hooks.setting('speed');await drain();assert.equal(wire.length,count);
 assert.ok(a.choose(true));await drain();assert.notEqual(map.get(ID),first);assert.equal(wire.at(-1).event,QA_PREFIX+'app_open');
 assert.ok(a.choose(false));assert.equal(map.has(ID),false);
 assert.ok(wire.every(x=>x.event.startsWith(QA_PREFIX)&&x.properties.qa_run_id===runId));
 const report={mode:send?'live-qa':'dry-run',ingestion:send?'unverified':'not_attempted',run_id:runId,events:wire.length,types:new Set(wire.map(x=>x.event)).size,distinct_ids:[...new Set(wire.map(x=>x.distinct_id))],http:results,
  checks:{before_consent_zero:true,withdrawal_zero:true,new_id:true,all_15_types:true,qa_only:true}};
 console.log(JSON.stringify(report));
}
main().catch(e=>{console.error('QA failed:',e.message,'run_id:',runId,'attempted:',wire.length,'http:',JSON.stringify(results));process.exitCode=1;});

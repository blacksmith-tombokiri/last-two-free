"""Targeted performance regression: real games, cursor equivalence, lifecycle and endurance log formats."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,sys,time
R=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(offline=True,accept_downloads=True);p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('dialog',lambda d:d.accept())
 p.evaluate("Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})")
 p.set_content(next(R.glob('*.html')).read_text());p.evaluate("applyOptionsBackup({...optionDefaults,motion:'0',se:'0',speed:'40'})")
 result=p.evaluate('''async()=>{const F=await init(),M=vendorRequire('@kobalab/majiang-core');let frames=0,hands=0,events=0,baselineEvents=0,optimizedEvents=0,fullBytes=0,compactBytes=0,baseMs=0,optMs=0;const assert=(v,m)=>{if(!v)throw Error(m)};
 const snap=x=>JSON.stringify(x); const cpu='condition-v16';
 for(let i=0;i<4;i++){const r=await enduranceMatch(F,i,cpu);assert(r.status==='pass'&&!r.audit.failed.length,'match '+i+': '+r.error);assert(r.cpuPolicy===cpu,'CPU');const p=r.paipu;fullBytes+=new Blob([JSON.stringify(r)]).size;const {paipu,...summary}=r;compactBytes+=new Blob([JSON.stringify({...summary,hands:p.log.length,logSignature:signature(p.log)})]).size;
  for(let h=0;h<p.log.length;h++){hands++;let len=p.log[h].length;events+=len;baselineEvents+=len*(len+1)/2;optimizedEvents+=len;let refs=[];let t=performance.now();for(let j=0;j<len;j++)refs.push(snap(paipuFrame(M,p,h,j)));baseMs+=performance.now()-t;replayCursor=null;t=performance.now();for(let j=0;j<len;j++){assert(snap(cursorPaipuFrame(M,p,h,j))===refs[j],'forward '+i+'/'+h+'/'+j);frames++;}optMs+=performance.now()-t;for(let j of [len-1,0,Math.floor(len/2),len-1,1,0]){assert(snap(cursorPaipuFrame(M,p,h,j))===refs[j],'seek');frames++;}}
 }
 // Complete match through regular UI; final -> replay -> final -> retry -> menu.
 selectMenu('random');$('randomKind').value='miracle';$('randomKind').dispatchEvent(new Event('change'));$('useDebugMatch').checked=true;$('seedInput').value='227';await launchMatch();if(!paused)$('pause').click();let n=0;while(!state.final){assert(++n<20000,'step limit');state=game.advance(state.serial,verificationChoice(state.choices));}render();const old=game,record=game.record(),before=snap(state);openPaipu(record,true);const cache=cursorPaipuFrame;let domChecks=0;const dom=()=>JSON.stringify(['table','replayOutcome','replayFinal','replayEvent','replayPosition'].map(id=>$(id).innerHTML));for(const reveal of [true,false]){replayReveal=reveal;for(let h=0;h<record.log.length;h++)for(let j of [0,1,Math.floor(record.log[h].length/2),record.log[h].length-1]){seekPaipu(h,j);const a=dom();cursorPaipuFrame=paipuFrame;drawPaipu();cursorPaipuFrame=cache;assert(dom()===a,'DOM frame mismatch');domChecks++;}}
 $('replayExit').click();assert(game===old&&snap(state)===before&&!$('final').hidden&&!replayCursor,'return');await launchMatch('retry');assert(game!==old&&game.s.miracle,'retry');if(!paused)$('pause').click();$('new').click();assert(!game&&!state&&!controlGame&&!tableReviewGame&&!viewing&&!replayCursor&&!priorSettlementView&&!replaySettlementView&&!timer,'release');openPaipu(record);$('replayExit').click();assert(!viewing&&!replayCursor&&!game,'external replay exit');
 // Real built-in runner, one-case test batches to avoid changing the production run count.
 endurance={version:'0.04.6',cpuPolicy:cpu,recordRetention:'failed-only',planned:1,results:[]};await enduranceRun(true);assert(endurance.results.length===1&&endurance.results[0].status==='pass'&&!endurance.results[0].paipu&&endurance.results[0].cpuPolicy===cpu,'compact runner');const newLog=JSON.parse(JSON.stringify(endurance));newLog.planned=32;
 const basic=await enduranceMatch(F,0,'basic');assert(basic.status==='pass'&&!basic.audit.failed.length,'basic');delete basic.cpuPolicy;const oldLog={version:'0.04.5',planned:32,results:[basic]};
 return {frames,hands,events,baselineEvents,optimizedEvents,fullBytes,compactBytes,baseMs,optMs,domChecks,steps:n,newLog,oldLog};}''')
 for k in ['newLog','oldLog']:
  p.locator('#enduranceImport').set_input_files({'name':k+'.json','mimeType':'application/json','buffer':json.dumps(result[k]).encode()});p.wait_for_function("$('enduranceImport').value==='' && endurance?.results?.length===1")
  expected='basic' if k=='oldLog' else 'condition-v16';assert p.evaluate('endurance.cpuPolicy')==expected
  p.evaluate('endurance.planned=2');p.evaluate('enduranceRun(true)');actual=p.evaluate('''()=>({policy:endurance.results[1].cpuPolicy,paipu:!!endurance.results[1].paipu,status:endurance.results[1].status})''');assert actual=={'policy':expected,'paipu':k=='oldLog','status':'pass'},actual
  result[k+'Resume']=actual;del result[k]
 result['errors']=errors;assert not errors,errors;(R/'regression.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps(result,ensure_ascii=False,indent=2),flush=True);b.close()

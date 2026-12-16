import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,time
R=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(offline=True,viewport={'width':1280,'height':800});p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('dialog',lambda d:d.accept());p.evaluate("Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})");p.set_content(next(R.glob('*.html')).read_text());p.evaluate("document.fonts.ready.then(()=>true)");p.evaluate("applyOptionsBackup({...optionDefaults,motion:'0',se:'0',speed:'40'});$('cpuLogEnabled').checked=true;window.ltWeak=[];window.ltCycle=0")
 d=c.new_cdp_session(p);d.send('HeapProfiler.enable');res=[]
 def sample(label):
  d.send('HeapProfiler.collectGarbage');d.send('HeapProfiler.collectGarbage');x=p.evaluate("()=>({surviving:ltWeak.map((x,i)=>x.deref()?i:null).filter(x=>x!==null),refs:{game:!!game,controlGame:!!controlGame,tableReviewGame:!!tableReviewGame,state:!!state,viewing:!!viewing},trace:game?.trace?.length??0,thought:game?.thoughtLog?.length??0,animations:document.getAnimations().length})");res.append({'label':label,'heap':d.send('Runtime.getHeapUsage'),'dom':d.send('Memory.getDOMCounters'),'js':x,'errors':err.copy()});print(res[-1],flush=True)
 start=time.monotonic();sample('before')
 for i in range(30):
  p.evaluate('''async i=>{selectMenu('free');$('rule').value='network';$('rule').dispatchEvent(new Event('input'));$('round').value='4';$('seat').value=String(i%4);$('useDebugMatch').checked=true;$('seedInput').value=String(9900+i);await launchMatch();if(!state||!game)throw Error('start');if(!paused)$('pause').click();ltWeak.push(new WeakRef(game));if(i%3===0){$('liveOptions').click();$('closeOptions').click();}for(let j=0;j<2;j++){if(!state.final)await step(verificationChoice(state.choices));} $('new').click();if(state||!$('play').hidden)throw Error('menu');}''',i)
  if (i+1)%5==0:sample(str(i+1))
 sample('menu-idle');p.wait_for_timeout(1000);sample('menu-idle+1s')
 # Product release is the test; no manual clearing that could mask a regression.
 assert not err,err
 for row in res[1:]:
  assert not row['js']['surviving'] and not any(row['js']['refs'].values()),row
  assert not row['js']['animations'],row
 (R/'lifecycle.json').write_text(json.dumps({'cycles':30,'seconds':time.monotonic()-start,'samples':res,'errors':err,'pass':True},ensure_ascii=False,indent=2));b.close()

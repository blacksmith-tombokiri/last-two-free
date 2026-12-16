import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,sys
R=Path(__file__).resolve().parent; mode=sys.argv[1]; duration=int(sys.argv[2]); out=R/f'perf-{mode}.jsonl';out.unlink(missing_ok=True)
def log(o):
 with out.open('a') as f:f.write(json.dumps(o,ensure_ascii=False)+'\n')
 print(str(o)[:300],flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']);c=b.new_context(offline=True,viewport={'width':1280,'height':800});p=c.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)));p.on('dialog',lambda d:d.accept());p.evaluate("Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})");t=time.monotonic();p.set_content(next(R.glob('*.html')).read_text());p.evaluate('document.fonts.ready.then(()=>true)');d=c.new_cdp_session(p);d.send('Performance.enable');d.send('HeapProfiler.enable');log({'type':'boot','seconds':time.monotonic()-t,'browser':b.version})
 def sample(label):
  raw=d.send('Runtime.getHeapUsage');d.send('HeapProfiler.collectGarbage');gc=d.send('Runtime.getHeapUsage');dom=d.send('Memory.getDOMCounters');m={x['name']:x['value'] for x in d.send('Performance.getMetrics')['metrics']};js=p.evaluate("()=>({visible:document.querySelectorAll('*').length,animations:document.getAnimations().length,motion:LTMotion.active,audio:LTSE.status,serial:state?.serial??null,phase:state?.phase??null,error:$('error').hidden?null:$('error').textContent,gameRetained:!!game,viewing:!!viewing,trace:game?.trace?.length??0,thoughtLog:game?.thoughtLog?.length??0})");log({'type':'sample','label':label,'raw':raw,'gc':gc,'dom':dom,'metrics':{k:m[k] for k in ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration'] if k in m},'js':js,'errors':err.copy()})
 p.evaluate('init().then(()=>true)');sample('warmup');start=time.monotonic();n=0
 if mode=='engine':
  js=(R/'match.js').read_text();cases=[]
  for j,(rule,origin) in enumerate([('network',25000),('network',30000),('m-league',25000)]):
   cases.extend([{'kind':'free','rule':rule,'origin':origin,'round':3,'seat':j,'flags':j},{'kind':'normal','rule':rule,'origin':origin,'round':3,'seat':j,'flags':j},{'kind':'miracle','rule':'m-league','origin':25000,'round':4,'seat':3,'flags':j}]);cases.extend({'kind':'training','theme':th,'rule':rule,'origin':origin,'round':3 if th=='DIVIDE' else 3+i%2,'seat':0 if th=='DIVIDE' else (i+j)%4,'flags':i+j} for i,th in enumerate(['PROTECT','BALANCE','ADAPT','ROUTE','DIVIDE','RELATION']))
  while time.monotonic()-start<duration:
   t=time.monotonic();r=p.evaluate(js,{'i':1000+n,'c':cases[n%len(cases)]});r['elapsed']=time.monotonic()-t;log(r);n+=1
   if n%5==0:sample(str(n))
   if not r['pass']:break
 elif mode=='ui':
  p.evaluate("applyOptionsBackup({...optionDefaults,motion:'0',se:'0',speed:'40'});$('cpuLogEnabled').checked=true")
  while time.monotonic()-start<duration:
   r=p.evaluate('''async n=>{if(!$('play').hidden)$('new').click();selectMenu('free');$('rule').value=n%2?'network':'m-league';$('rule').dispatchEvent(new Event('input'));$('round').value=n%3===0?'3':'4';$('seat').value=String(n%4);$('useDebugMatch').checked=true;$('seedInput').value=String(7000+n);await launchMatch();if(!paused)$('pause').click();let times=[],t=performance.now(),steps=0;while(!state.final){if(++steps>10000)throw Error('step limit');let k=verificationChoice(state.choices),s=state.serial,x=performance.now();await step(k);times.push(performance.now()-x);if(state.serial<=s)throw Error('serial '+$('error').textContent);if(steps%30===0)await new Promise(r=>setTimeout(r,0));}const a=auditMatch({scenario:game.s,paipu:game.record()});if(a.failed.length)throw Error(a.failed.join(';'));let p0=performance.now();openPaipu(game.record(),true);for(let j=0;j<30;j++){let h=j%viewing.log.length;seekPaipu(h,Math.floor((viewing.log[h].length-1)*((j%11)/10)));}let replayMs=performance.now()-p0;$('replayExit').click();const hands=game.record().log.length;$('new').click();return {type:'ui_match',n,steps,hands,audit:a.checks,ms:performance.now()-t,stepMs:times,replayMs,pass:true}}''',n);log(r);n+=1;sample(str(n))
 elif mode=='timer-isolated':
  p.evaluate("applyOptionsBackup({...optionDefaults,motion:'1',se:'1',speed:'40'});$('rule').value='network';$('rule').dispatchEvent(new Event('input'));$('round').value='4';$('seat').value='0';$('useDebugMatch').checked=true;$('seedInput').value='8100';")
  p.locator('#form button[type=submit]').click();p.wait_for_function('state!==null');p.evaluate('''()=>{window.perfEvents={motion:{},se:{},maxVoices:0};for(const k of ['motion','se'])document.addEventListener('lt:'+k,e=>{const v=e.detail.phase+':'+(e.detail.reason||e.detail.kind);perfEvents[k][v]=(perfEvents[k][v]||0)+1;perfEvents.audioResults??={};if(k==='se'&&e.detail.phase==='result'){const r=String(e.detail.ok)+':'+(e.detail.reason||'ok');perfEvents.audioResults[r]=(perfEvents.audioResults[r]||0)+1;}perfEvents.maxVoices=Math.max(perfEvents.maxVoices,LTSE.status.active)})}''');nextsample=0
  while time.monotonic()-start<duration:
   i=p.evaluate('''()=>({serial:state?.serial,final:!!state?.final,busy,paused,choices:state?.choices,error:$('error').hidden?null:$('error').textContent})''')
   if i['error']:raise RuntimeError(i['error'])
   if i['final'] and not i['busy']:
    log(p.evaluate('''()=>{const a=auditMatch({scenario:game.s,paipu:game.record()});return {type:'timer_match',hands:game.record().log.length,serial:state.serial,audit:a.checks,failed:a.failed}}'''));n+=1;p.evaluate("$('new').click();$('useDebugMatch').checked=true;$('seedInput').value=String(8101+"+str(n)+")");p.locator('#form button[type=submit]').click()
   elif not i['busy'] and not i['paused'] and i['choices']:p.evaluate('''()=>{if(!busy&&!paused&&state?.choices.length&&!state.final)void step(verificationChoice(state.choices))}''')
   if time.monotonic()-start>=nextsample:sample('timer-'+str(round(time.monotonic()-start)));nextsample+=10
   p.wait_for_timeout(20)
  p.evaluate("if(!paused)$('pause').click();stopPaipu();LTSE.stopAll('test-end');LTMotion.cancel('test-end')");p.wait_for_timeout(500);log({'type':'events','events':p.evaluate('perfEvents')})
 sample('end');log({'type':'done','elapsed':time.monotonic()-start,'completed':n,'errors':err});b.close()

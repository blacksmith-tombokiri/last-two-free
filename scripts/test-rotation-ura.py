from pathlib import Path
from current_build import current_html
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
html=(current_html()).read_text()
results={};errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required'])
 c=b.new_context(offline=True);page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.evaluate("()=>Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})")
 page.set_content(html,timeout=20000)
 results['commentary_fixtures']=page.evaluate((root/'tests/rotation/commentary.js').read_text())
 page.evaluate("setMotion('1');setSE('1','60');rmSetBgm(true,40);LTRotationBGM.select('opening')")
 page.wait_for_function('()=>LTRotationBGM.status.duration>0&&!LTRotationBGM.status.paused',timeout=5000)
 results['audio']=page.evaluate('''async()=>{await LTSE.prepare();let a=await LTSE.play('rmDrumroll',{gesture:true,loop:true});let b=await LTSE.play('rmCymbal',{gesture:true});LTSE.stopAll();return [a,b]}''')
 assert all(x['ok'] for x in results['audio']) and results['audio'][0]['loop'] and not results['audio'][1]['loop']
 page.evaluate('''()=>{window.reveals=0;window.reads=[];window.soundRequests=[];let old=rmUraSound;rmUraSound=(k,o)=>{soundRequests.push(k);old(k,o);};window.begin=n=>rmUraBegin({name:'プレイヤー',minHan:2,count:n},{revealAt:i=>{reads.push(i);return ['z4','p2','m9','s4','z1'][i]},onReveal:()=>reveals++});}''')
 for n in range(1,6):
  page.evaluate('n=>{reads=[];soundRequests=[];begin(n)}',n)
  assert page.locator('.rm-ura-tile').count()==n and page.evaluate('reads.length')==0
  assert page.evaluate('LTRotationBGM.status.suspended&&LTRotationBGM.status.paused')
  if n==5:
   page.wait_for_timeout(6400)
   assert page.evaluate('LTSE.status.active')==1 and page.evaluate('reads.length')==0
  for i in range(n):
   assert page.locator('.rm-ura-tile').nth(i).is_enabled()
   page.locator('.rm-ura-tile').nth(i).click()
   assert page.evaluate('reads')==list(range(i+1))
   assert page.locator('.rm-ura-tile.revealed').count()==i+1
   assert page.evaluate('soundRequests')==['rmDrumroll']+['rmCymbal']*(i+1)
   if i<n-1: assert page.evaluate('reveals')==n-1
  page.wait_for_function('n=>reveals===n',arg=n,timeout=3000)
  assert page.locator('.rm-ura-drama').count()==0
  assert not page.evaluate('LTRotationBGM.status.suspended')
 results['counts_1_to_5']=True;results['loop_6400ms']=True
 page.evaluate('begin(5)');page.locator('.rm-ura-drama button').last.click();assert page.evaluate('reveals')==6 and not page.evaluate('rmUraActive()')
 page.evaluate('begin(3);rmCancelUraDrama()');assert page.evaluate('reveals')==6 and not page.evaluate('rmUraActive()')
 page.evaluate("setMotion('0')");assert page.evaluate('begin(2)') is False
 page.evaluate("setMotion('1');setSE('0','0');rmSetCommentaryPrefs({live:false,analysis:false});begin(2)")
 assert '実況：' not in page.locator('.rm-ura-drama').inner_text()
 for i in range(2): page.locator('.rm-ura-tile').nth(i).click()
 page.wait_for_function('()=>reveals===7',timeout=3000);assert page.evaluate('LTSE.status.active')==0
 results['skip_cancel_motion_muted']=True;assert not errors,errors;results['page_errors']=errors
 b.close()
print(json.dumps(results,ensure_ascii=False,indent=2))
out=root/'.test-results/ura';out.mkdir(parents=True,exist_ok=True)
(out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2))

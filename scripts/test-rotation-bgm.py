#!/usr/bin/env python3
from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=root/'.test-results/bgm';out.mkdir(parents=True,exist_ok=True)
html=(root/json.loads((root/'build-manifest.json').read_text())['output']).read_text();results=[];errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']);c=b.new_context(offline=True);page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.evaluate("()=>Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})");page.set_content(html,timeout=60000)
 def wait(key):
  page.wait_for_function('k=>LTRotationBGM.status.loaded===k&&LTRotationBGM.status.desired===k',arg=key,timeout=10000)
  page.wait_for_function('()=>LTRotationBGM.status.duration>0&&!LTRotationBGM.status.paused',timeout=10000)
  results.append({'track':key,'duration':page.evaluate('LTRotationBGM.status.duration')});print(results[-1],flush=True)
 wait('opening')
 page.wait_for_function('()=>LTRotationBGM.status.currentTime>0.2')
 for menu in ['rotation','free','random','training','share','replay','options','help','dev','rotation']:
  before=page.evaluate('LTRotationBGM.status.currentTime');page.locator('[data-menu='+menu+']').click();assert page.evaluate('LTRotationBGM.status.loaded')=='opening';assert page.evaluate('LTRotationBGM.status.currentTime')>=before-0.05
 results.append({'menu_tabs_continuous':10})
 assert page.evaluate("()=>new Set(Array.from({length:2048},(_,i)=>LTRotationBGM.order('session'+i).join(','))).size") == 24
 assert page.evaluate("()=>Array.from({length:2048},(_,i)=>'session'+i).every(id=>new Set(LTRotationBGM.order(id)).size===4&&[1,2,3,4].every(n=>LTRotationBGM.trackFor(id,n)===LTRotationBGM.order(id)[n-1]))")
 results.append({'playlist_permutations':24,'playlist_ids_checked':2048})
 for key in ['katana','musmus','routine','final']:
  page.evaluate('k=>LTRotationBGM.select(k)',key);wait(key)
 page.evaluate("rmSetBgm(false,40)");assert page.evaluate('LTRotationBGM.status.loaded') is None
 page.evaluate("rmSetBgm(true,25)");wait('final');assert page.evaluate('LTRotationBGM.status.volume')==25
 page.evaluate("rmSetBgm(true,0)");assert page.evaluate('LTRotationBGM.status.loaded') is None
 page.evaluate("rmSetBgm(true,40);rmSyncBgm();rmShowPreview(LTRotationScenario.generate({format:'STANDARD',rule:'network',origin:25000,seat:1,qijia:2,random:makeSeedRng(991)}))");wait('opening')
 page.locator('#rmPreview button.primary').click();page.wait_for_function('()=>RMUI.active');page.evaluate("paused=true;setMotion('0');setSE('0','0');render()");order=page.evaluate('LTRotationBGM.order(RMUI.session.id)');results.append({'playlist':order})
 for n in range(1,5):
  key=order[n-1];wait(key)
  page.evaluate('''()=>{let steps=0;while(!state.final){if(++steps>6000)throw Error('limit');state=RMUI.advance(state.serial,verificationChoice(state.choices));}render();}''')
  if n<4:
   assert page.evaluate('LTRotationBGM.status.desired')==key
   page.evaluate('RMUI.next()');page.wait_for_function(f'()=>RMUI.active&&game.ltRotation.number==={n+1}');page.evaluate('paused=true;render()')
  else:wait('opening')
 page.locator('#progressDock button').filter(has_text='REPLAY / 選択').click();assert page.evaluate('LTRotationBGM.status.loaded') is None
 page.locator('#replayExit').click();wait('opening')
 page.locator('#progressDock button').filter(has_text='MAIN MENU').click();wait('opening')
 page.locator('[data-menu=free]').click();wait('opening')
 page.evaluate('launchMatch()');page.wait_for_function("()=>!$('play').hidden&&!RMUI.active");key=page.evaluate('ltNormalTrack(game)');wait(key);assert key in ['katana','musmus','routine','final'];page.evaluate('paused=true;render()');assert page.evaluate('LTRotationBGM.status.desired')==key;results.append({'ordinary_match_music':key});page.evaluate("launchMatch('retry')");page.wait_for_function('()=>!busy');key2=page.evaluate('ltNormalTrack(game)');wait(key2);assert key2!=key;results.append({'ordinary_retry_music':key2})
 page.locator('#new').click();wait('opening')
 page.evaluate('rmSetBgm(false,40)');assert page.evaluate('LTRotationBGM.status.loaded') is None
 page.locator('[data-menu=rotation]').click();page.locator('[data-menu=free]').click();assert page.evaluate('LTRotationBGM.status.loaded') is None
 page.evaluate('rmSetBgm(true,40)');wait('opening')
 assert not errors,errors
 (out/'results.json').write_text(json.dumps({'pass':True,'results':results,'pageErrors':errors},ensure_ascii=False,indent=2));print('PASS',flush=True);b.close()

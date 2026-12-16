import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
p=next(Path.cwd().glob('*.html'))
def log(x):
 with open('results.jsonl','a') as f:f.write(json.dumps(x,ensure_ascii=False)+'\n')
 print(str(x)[:220],flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']); c=b.new_context(offline=True,accept_downloads=True); page=c.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.evaluate("Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})");page.set_content(p.read_text());log({'type':'boot','title':page.title(),'header':page.locator('h1').inner_text(),'storage':page.locator('#optionsSaveStatus').get_attribute('data-storage'),'errors':errors.copy()})
 for key in ['free','random','training','share','replay','options','help','dev']:
  page.evaluate('(k)=>selectMenu(k)',key);log({'type':'menu','key':key,'pass':page.evaluate('(k)=>selectedMenu===k && !$(menuDefinitions[k][2]).hidden && document.querySelectorAll("#setup .menu-pane:not([hidden])").length===1',key)})
 page.evaluate("selectMenu('options')")
 for version in [1,2,3]:
  opts={'discard':'two','speed':'40','standings':'0','conditions':'0','reveal':'0','discards':'0'}
  if version>=2:opts['motion']='0'
  if version>=3:opts.update(se='0',seVolume='17')
  page.evaluate("$('optionsBackupStatus').textContent=''");page.locator('#optionsFile').set_input_files({'name':'options.json','mimeType':'application/json','buffer':json.dumps({'format':'LAST-TWO-options','version':version,'options':opts}).encode()});page.wait_for_function("$('optionsBackupStatus').textContent.includes('読み込みました')",timeout=5000)
  snap=page.evaluate('optionSnapshot()');log({'type':'import','version':version,'pass':all(snap[k]==v for k,v in opts.items()) and len(snap)==9,'snapshot':snap})
 with page.expect_download() as d: page.locator('#exportOptions').click()
 log({'type':'export','pass':json.loads(Path(d.value.path()).read_text())['options']==snap});log({'type':'storage_readback','pass':page.evaluate('Object.fromEntries(Object.entries(optionKeys).map(([k,v])=>[k,localStorage.getItem(v)]))')==snap});page.evaluate("selectMenu('options')");page.locator('#resetOptions').click();log({'type':'reset','pass':page.evaluate('JSON.stringify(optionSnapshot())===JSON.stringify(optionDefaults)')})
 log({'type':'invalid_options','pass':page.evaluate('''()=>{let n=0;for(const x of [{},{format:'LAST-TWO-options',version:3,options:{}},{format:'LAST-TWO-options',version:3,options:{...optionDefaults,seVolume:'101'}}])try{parseOptionsBackup(JSON.stringify(x))}catch(e){n++}return n===3}''')})
 bad=b.new_context(offline=True);bad.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked storage')}})");q=bad.new_page();q.set_content(p.read_text());log({'type':'storage_block','pass':q.evaluate('''()=>{applyOptionsBackup({...optionDefaults,discard:'two',speed:'40',motion:'0',se:'0',seVolume:'17'});retryOptionStorage();return optionSnapshot().discard==='two'&&optionSnapshot().seVolume==='17'&&$('optionsSaveStatus').dataset.storage==='unavailable'}''')});bad.close()
 cases=[];rules=[('network',25000),('network',30000),('m-league',25000)]
 for j,(rule,origin) in enumerate(rules):
  for i in range(2):cases.append({'kind':'normal','rule':rule,'origin':origin,'round':3+i,'seat':(j+i)%4,'flags':j+i})
  for i,theme in enumerate(['PROTECT','BALANCE','ADAPT','ROUTE','DIVIDE','RELATION']):cases.append({'kind':'training','theme':theme,'rule':rule,'origin':origin,'round':3+(i+j)%2,'seat':0 if theme=='DIVIDE' else (i+j)%4,'flags':i+j})
 for i in range(4):cases.append({'kind':'miracle','rule':'m-league','origin':25000,'round':4,'seat':3,'flags':i})
 for i in range(32):cases.append({'kind':'free','rule':'network','origin':25000 if i%2==0 else 30000,'round':3+i%2,'seat':i%4,'flags':i})
 for i in range(4):cases.append({'kind':'free','rule':'m-league','origin':25000,'round':3+i%2,'seat':i,'flags':i})
 js=Path('match.js').read_text()
 for i,cfg in enumerate(cases):
  try:log(page.evaluate(js,{'i':i,'c':cfg}))
  except Exception as e:log({'type':'match','i':i,'c':cfg,'pass':False,'error':str(e)})
 log({'type':'errors','errors':errors});b.close()

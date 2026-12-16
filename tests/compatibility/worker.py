import os
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
p=next(Path.cwd().glob('*.html'))
def log(x):
 with open('worker'+sys.argv[1]+'.jsonl','a') as f:f.write(json.dumps(x,ensure_ascii=False)+'\n')
 print(str(x)[:220],flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']); c=b.new_context(offline=True,accept_downloads=True); page=c.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept());page.evaluate("Object.defineProperty(window,'localStorage',{value:{data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}}})");page.set_content(p.read_text());log({'type':'boot','title':page.title(),'header':page.locator('h1').inner_text(),'storage':page.locator('#optionsSaveStatus').get_attribute('data-storage'),'errors':errors.copy()})
 cases=[];rules=[('network',25000),('network',30000),('m-league',25000)]
 for j,(rule,origin) in enumerate(rules):
  for i in range(2):cases.append({'kind':'normal','rule':rule,'origin':origin,'round':3+i,'seat':(j+i)%4,'flags':j+i})
  for i,theme in enumerate(['PROTECT','BALANCE','ADAPT','ROUTE','DIVIDE','RELATION']):cases.append({'kind':'training','theme':theme,'rule':rule,'origin':origin,'round':3+(i+j)%2,'seat':0 if theme=='DIVIDE' else (i+j)%4,'flags':i+j})
 for i in range(4):cases.append({'kind':'miracle','rule':'m-league','origin':25000,'round':4,'seat':3,'flags':i})
 for i in range(32):cases.append({'kind':'free','rule':'network','origin':25000 if i%2==0 else 30000,'round':3+i%2,'seat':i%4,'flags':i})
 for i in range(4):cases.append({'kind':'free','rule':'m-league','origin':25000,'round':3+i%2,'seat':i,'flags':i})
 js=Path('match.js').read_text()
 for i,cfg in list(enumerate(cases))[int(sys.argv[1]):int(sys.argv[2])]:
  try:log(page.evaluate(js,{'i':i,'c':cfg}))
  except Exception as e:log({'type':'match','i':i,'c':cfg,'pass':False,'error':str(e)})
 log({'type':'errors','errors':errors});b.close()

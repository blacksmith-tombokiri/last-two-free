import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=next(Path.cwd().glob('*.html'))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']);c=b.new_context(offline=True);page=c.new_page();page.set_content(p.read_text());
 for j,(rule,origin) in enumerate([('network',25000),('network',30000),('m-league',25000)]):
  r=page.evaluate('''({rule,origin,j})=>{let rows=[];const norm=localRequire('./rules').normalize;for(const round of [3,4,'random'])for(const seat of [0,1,2,3,'random']){const x={rule,origin,round,seat,network:{}};try{const g=generateMatch('normal',12345+j*100+rows.length,x);const s=norm(g.scenario);if(s.rule!==rule||s.origin!==origin||(round!=='random'&&s.round!==round)||(seat!=='random'&&g.seat!==seat))throw Error('settings mismatch');rows.push({kind:'normal',rule,origin,round,seat,pass:true})}catch(e){rows.push({kind:'normal',rule,origin,round,seat,pass:false,error:e.message})}}for(const theme of LTTraining.themes)for(const tier of LTTraining.tiers){try{const g=LTTraining.generate(theme,tier,23567+j*100+rows.length,10000,{rule,origin,network:{}});const s=norm(g.scenario);if(s.rule!==rule||s.origin!==origin||g.classification[theme]?.tier!==tier)throw Error('theme/tier mismatch');rows.push({kind:'training',rule,origin,theme,tier,pass:true,attempts:g.attempts,round:s.round,seat:g.seat})}catch(e){rows.push({kind:'training',rule,origin,theme,tier,pass:false,error:e.message})}}return rows}''',{'rule':rule,'origin':origin,'j':j});
  with open('gen.jsonl','a') as f:
   for x in r:f.write(json.dumps(x,ensure_ascii=False)+'\n')
  print(rule,origin,len(r),[x for x in r if not x['pass']],flush=True)
 r=page.evaluate('''()=>[1,2,3].map(seat=>{try{generateMatch('training',1,{rule:'network',origin:25000,round:4,seat,network:{}},'DIVIDE');return {kind:'invalid_divide',seat,pass:false}}catch(e){return {kind:'invalid_divide',seat,pass:e.message.includes('東家')}}})''');
 with open('gen.jsonl','a') as f:
  for x in r:f.write(json.dumps(x,ensure_ascii=False)+'\n')
 b.close()

#!/usr/bin/env python3
"""P1 tests: generated plans and real Freeplay engine, no RM product UI."""
from pathlib import Path
import argparse, hashlib, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--output',type=Path);p.add_argument('--smoke',action='store_true');a=p.parse_args()
out=(a.output or ROOT/'.test-results'/('rotation-'+time.strftime('%Y%m%d-%H%M%S'))).resolve();out.mkdir(parents=True,exist_ok=False)
html=out/'test-target.html';subprocess.run([sys.executable,str(ROOT/'scripts/build-offline.py'),'--output',str(html)],check=True)
cases=[dict(i=i,format=fmt,rule=rule,origin=origin,fixed=('tie' if i==4 else 'sticks' if i==3 else None)) for i,(fmt,rule,origin) in enumerate((fmt,rule,origin) for fmt in ('STANDARD','LONG') for rule,origin in [('network',25000),('network',30000),('m-league',25000)])]
if a.smoke:cases=cases[:1]
rows=[];errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_context(offline=True).new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.read_text())
 for name,arg in [('unit',None)]+[('integration',case) for case in cases]:
  try:r=page.evaluate((ROOT/'tests/rotation'/f'{name}.js').read_text(),arg)
  except Exception as e:r={'pass':False,'case':arg,'error':str(e)}
  if name=='unit' and r.get('pass'):
   try:
    q=page.evaluate((ROOT/'tests/rotation/conditions.js').read_text());r['conditions']=q;r['assertions']+=q['assertions'];r['pass']=r['pass'] and q['pass']
   except Exception as e:r['pass']=False;r['conditions_error']=str(e)
  rows.append(r);print(name,json.dumps(r,ensure_ascii=False)[:350],flush=True)
  (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 b.close()
complete=len(rows)==len(cases)+1 and all(len(r.get('matches',[]))==4 for r in rows[1:]);summary={'scope':'P2 smoke' if a.smoke else 'P2 representative full','sha256':hashlib.sha256(html.read_bytes()).hexdigest(),'pass':complete and all(r['pass'] for r in rows) and not errors,'unit':rows[0],'sets':sum(r['pass'] for r in rows[1:]),'matches':sum(len(r.get('matches',[])) for r in rows[1:]),'hands':sum(r.get('hands',0) for r in rows[1:]),'steps':sum(r.get('steps',0) for r in rows[1:]),'audits':sum(r.get('audits',0) for r in rows[1:]),'assertions':sum(r.get('assertions',0) for r in rows),'legacy_comparison_steps':sum(r.get('comparison',0) for r in rows[1:]),'errors':errors,'failures':[r for r in rows if not r['pass']]};(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(json.dumps(summary,ensure_ascii=False,indent=2),flush=True);sys.exit(0 if summary['pass'] else 1)

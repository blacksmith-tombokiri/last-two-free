#!/usr/bin/env python3
"""Paired final matches with P1's exact plans/cumulative points and seeds; no UI."""
from pathlib import Path
import json,sys,os,subprocess
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];out=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'.test-results/rotation-cpu';out.mkdir(parents=True,exist_ok=False)
html=out/'target.html';subprocess.run([sys.executable,str(ROOT/'scripts/build-offline.py'),'--output',str(html)],check=True)
base=json.loads((ROOT/'tests/results/rotation-p1/results.json').read_text())[1:];rows=[];errors=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_context(offline=True).new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.read_text())
 for r in base:
  try:x=page.evaluate((ROOT/'tests/rotation/cpu-pair.js').read_text(),{k:r[k] for k in ['plan','matches','i']})
  except Exception as e:x={'pass':False,'i':r['i'],'error':str(e)}
  rows.append(x);(out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2));print(json.dumps(x,ensure_ascii=False),flush=True)
 b.close()
summary={'pass':all(r['pass'] for r in rows) and not errors and len(rows)==len(base),'pairs':len(rows),'changed_records':sum(not r.get('same',True) for r in rows),'errors':errors};(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2));print(summary);sys.exit(0 if summary['pass'] else 1)

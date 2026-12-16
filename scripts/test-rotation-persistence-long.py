#!/usr/bin/env python3
from pathlib import Path
from current_build import current_html
from playwright.sync_api import sync_playwright
import json,os,sys,hashlib
root=Path(__file__).resolve().parents[1];target=current_html();out=Path(sys.argv[1]) if len(sys.argv)>1 else root/'.test-results/rotation-p4-long';out.mkdir(parents=True,exist_ok=True)
report={'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'cases':[],'pageErrors':[]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if Path('/usr/bin/chromium').exists() else None),args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_context(offline=True).new_page();page.on('pageerror',lambda e:report['pageErrors'].append(str(e)));page.set_content(target.read_text());src=(root/'tests/rotation/persistence-long.js').read_text()
 for rule,origin,seed in [('m-league',25000,0x524d4000),('network',30000,0x524d5000)]:
  result=page.evaluate(src,{'rule':rule,'origin':origin,'seed':seed});report['cases'].append(result);print(result,flush=True);(out/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
 report['pass']=len(report['cases'])==2 and all(x['pass'] for x in report['cases']) and not report['pageErrors'];(out/'results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));b.close();assert report['pass']

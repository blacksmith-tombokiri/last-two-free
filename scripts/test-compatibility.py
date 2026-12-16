#!/usr/bin/env python3
"""Run inherited compatibility checks on a freshly generated offline build."""
from pathlib import Path
import os,argparse,json,shutil,subprocess,sys,time
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--smoke',action='store_true');p.add_argument('--output',type=Path);a=p.parse_args()
out=(a.output or ROOT/'.test-results'/time.strftime('%Y%m%d-%H%M%S')).resolve();out.mkdir(parents=True,exist_ok=False)
def run(args):
 print('RUN',*args,flush=True);subprocess.run([sys.executable,*args],cwd=out,check=True,env={**os.environ,"PYTHONUTF8":"1"})
def rows(f):return [json.loads(x) for x in (out/f).read_text(encoding="utf-8").splitlines() if x.strip()]
for f in (ROOT/'tests/compatibility').iterdir():
 if f.is_file():shutil.copy2(f,out/f.name)
run([str(ROOT/'scripts/build-offline.py'),'--output',str(out/'test-target.html')]);run(['options.py']);run(['gen.py']);run(['ui.py'])
ranges=[(0,1),(2,3),(24,25),(28,29)] if a.smoke else [(0,64)]
for start,end in ranges:run(['worker.py',str(start),str(end)])
source=(out/'test.py').read_text(encoding="utf-8"); marker=' cases=[];';assert marker in source
(out/'menu_only.py').write_text(source[:source.index(marker)]+" log({'type':'errors','errors':errors});b.close()\n",encoding='utf-8');run(['menu_only.py'])
opts=json.loads((out/'options.json').read_text(encoding="utf-8"));gen=rows('gen.jsonl');ui=rows('ui.jsonl');menu=rows('results.jsonl');matches=[v for start,end in ranges for v in rows(f'worker{start}.jsonl')];allrows=opts+gen+ui+menu+matches
bad=[v for v in allrows if v.get('pass') is False or v.get('failed',0) or v.get('errors')]
matchrows=[v for v in matches if v.get('type')=='match']; expected=[i for start,end in ranges for i in range(start,end)]
counts={'menu':sum('pass' in v for v in menu),'options_combinations':sum(v['total'] for v in opts if v['type']=='parse_matrix'),'option_values':sum(v['total'] for v in opts if v['type']=='apply_values'),'generation':len(gen),'ui_modes':sum('pass' in v for v in ui),'matches':len(matchrows),'hands':sum(v.get('hands',0) for v in matchrows),'steps':sum(v.get('n',0) for v in matchrows)}
complete=counts['menu']==16 and counts['options_combinations']==39072 and counts['option_values']==118 and counts['generation']==102 and counts['ui_modes']==9 and sorted(v['i'] for v in matchrows)==expected
summary={'scope':'smoke' if a.smoke else 'full','counts':counts,'complete':complete,'failed':bad,'pass':complete and not bad};(out/'summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding="utf-8");print(json.dumps(summary,ensure_ascii=False,indent=2),flush=True);sys.exit(0 if summary['pass'] else 1)

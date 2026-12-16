#!/usr/bin/env python3
"""Current-product regression; archived comparisons are explicit separate commands."""
from pathlib import Path
import argparse, datetime, json, os, subprocess, sys, time
ROOT=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--full',action='store_true');a=p.parse_args()
out=ROOT/'.test-results'/('regression-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'));(out/'logs').mkdir(parents=True)
py=sys.executable
jobs=[('assets',[py,'scripts/check-assets.py']),('build',[py,'scripts/build-offline.py']),('syntax',[py,'scripts/check-syntax.py']),('v35-fixed',['node','scripts/benchmark/rotation-v35-test.cjs']),('v35-special',['node','scripts/benchmark/rotation-v35-special-fixtures.cjs']),('v35-replay',['node','scripts/benchmark/test-current-v35.cjs']),('compatibility',[py,'scripts/test-compatibility.py','--output',str(out/'compatibility')]+([] if a.full else ['--smoke'])),('rm',[py,'scripts/test-rotation.py','--output',str(out/'rm')]+([] if a.full else ['--smoke']))]
if a.full:
    for n in ['ui','persistence','persistence-long','career','commentary']:
        jobs.append((n,[py,f'scripts/test-rotation-{n}.py',str(out/n)]))
    jobs += [('lab',[py,'scripts/build-commentary-lab.py'])]+[(n,[py,f'scripts/test-rotation-{n}.py']) for n in ['commentary2','bgm','ura','final']]+[(n,[py,'scripts/test-endurance.py',n]) for n in ['lifecycle','regression']]
else:
    jobs.append(('ura',[py,'scripts/test-rotation-ura.py']))
rows=[]
for name,cmd in jobs:
    print('RUN',name,flush=True);start=time.monotonic()
    try:
        with (out/'logs'/f'{name}.log').open('w',encoding='utf-8') as f:
            rc=subprocess.run(cmd,cwd=ROOT,stdout=f,stderr=subprocess.STDOUT,env={**os.environ,'PYTHONUTF8':'1'},timeout=3600).returncode
    except subprocess.TimeoutExpired:rc=124
    rows.append({'name':name,'returncode':rc,'seconds':round(time.monotonic()-start,3)});print(name,'PASS' if rc==0 else f'FAIL {rc}',flush=True)
    (out/'summary.json').write_text(json.dumps({'scope':'full' if a.full else 'smoke','scheduled':len(jobs),'completed':len(rows),'pass':len(rows)==len(jobs) and all(r['returncode']==0 for r in rows),'jobs':rows},indent=2),encoding='utf-8')
    if rc!=0 and name in ['assets','build']:break
print(out);sys.exit(0 if len(rows)==len(jobs) and all(r['returncode']==0 for r in rows) else 1)

#!/usr/bin/env python3
from pathlib import Path
import os,argparse,shutil,subprocess,sys,time
root=Path(__file__).resolve().parents[1];p=argparse.ArgumentParser();p.add_argument('mode',choices=['engine','ui','timer','timer-isolated','lifecycle','regression']);p.add_argument('--seconds',type=int,default=60);a=p.parse_args();assert a.seconds>0
out=root/'.test-results'/('endurance-'+a.mode+'-'+time.strftime('%Y%m%d-%H%M%S'));out.mkdir(parents=True,exist_ok=False)
for f in (root/'tests/endurance').glob('*.py'):shutil.copy2(f,out/f.name)
shutil.copy2(root/'tests/compatibility/match.js',out/'match.js');subprocess.run([sys.executable,str(root/'scripts/build-offline.py'),'--output',str(out/'test-target.html')],check=True)
args=[a.mode+'.py'] if a.mode in ('lifecycle','regression') else ['perf-isolated.py' if a.mode=='timer-isolated' else 'perf.py',a.mode,str(a.seconds)];subprocess.run([sys.executable,*args],cwd=out,check=True,env={**os.environ,"PYTHONUTF8":"1"});print('Logs:',out)

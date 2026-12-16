from pathlib import Path
import subprocess,re,tempfile,sys
ROOT=Path(__file__).resolve().parents[1]
import importlib.util
spec=importlib.util.spec_from_file_location('builder',ROOT/'scripts/build-offline.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
m,h=mod.build();js=re.search(rb'<script>(.*?)</script>',h,re.S)[1]
with tempfile.TemporaryDirectory() as t:
 f=Path(t)/'compiled.js';f.write_bytes(js);subprocess.run(['node','--check',str(f)],check=True)
 for p in m['script_parts']:
  if p.endswith('.js'):subprocess.run(['node','--check',str(ROOT/p)],check=True)
print('Combined JavaScript and standalone source chunks: syntax OK')

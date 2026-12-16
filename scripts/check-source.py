#!/usr/bin/env python3
"""Manifest and JS syntax checks independent of binary assets."""
from pathlib import Path
import json,re,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1]
m=json.loads((ROOT/'build-manifest.json').read_text(encoding='utf-8'))
inv=json.loads((ROOT/'asset-inventory.json').read_text(encoding='utf-8'))['files']
parts=m['script_parts'];css=[m['css'],*m.get('css_parts',[])];template=m['template']
assert len(parts)==len(set(parts)) and len(css)==len(set(css))
for p in [*parts,*css,template]:assert p.startswith('src/') and (ROOT/p).is_file(),p
js=b''.join((ROOT/p).read_bytes() for p in parts);styles=b''.join((ROOT/p).read_bytes() for p in css);t=(ROOT/template).read_bytes()
assert t.count(b'__LT_VERSION__')==2 and t.count(b'__LT_JS__')==t.count(b'__LT_CSS__')==1
assert {a['path'] for a in m['assets'].values()}<=set(inv)
for k in m['assets']:assert js.count(k.encode())+styles.count(k.encode())==1,k
assert set(re.findall(rb'__LT_ASSET_\d+__',js+styles))=={k.encode() for k in m['assets']}
with tempfile.TemporaryDirectory() as tmp:
 f=Path(tmp)/'combined.js';f.write_bytes(js);subprocess.run(['node','--check',str(f)],check=True)
 for p in parts:
  if p.endswith('.js'):subprocess.run(['node','--check',str(ROOT/p)],check=True)
print(f'Source-only checks PASS: {len(parts)} JS parts, {len(css)} CSS parts, {len(m["assets"])} asset references')

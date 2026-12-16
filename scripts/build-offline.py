#!/usr/bin/env python3
"""Deterministic, offline-only builder. Python standard library only."""
from pathlib import Path
import argparse,base64,hashlib,json,re,sys
ROOT=Path(__file__).resolve().parents[1]
def read(path): return (ROOT/path).read_bytes()
def build():
 m=json.loads(read('build-manifest.json')); missing=[a['path'] for a in m['assets'].values() if not (ROOT/a['path']).is_file()]
 if missing: raise SystemExit('Missing local asset overlay. See README.md and asset-inventory.json.\n'+'\n'.join(missing))
 css=read(m['css'])+b''.join(read(p) for p in m.get('css_parts',[])); js=b''.join(read(p) for p in m['script_parts']); template=read(m['template'])
 for key,asset in m['assets'].items():
  token=key.encode(); payload=asset['prefix'].encode()+base64.b64encode(read(asset['path']))
  if css.count(token)+js.count(token)!=1: raise ValueError(f'Missing or duplicate asset token: {key}')
  css=css.replace(token,payload);js=js.replace(token,payload)
 if template.count(b'__LT_VERSION__')!=2: raise ValueError('Product version tokens missing')
 template=template.replace(b'__LT_VERSION__',m['source_version'].encode())
 for token,payload in [(b'__LT_CSS__',css),(b'__LT_JS__',js)]:
  if template.count(token)!=1: raise ValueError(f'Missing or duplicate template token: {token}')
  template=template.replace(token,payload)
 if re.search(rb'__LT_ASSET_\d+__',template): raise ValueError('Unresolved asset')
 return m,template
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--verify-baseline',action='store_true');p.add_argument('--output',type=Path);a=p.parse_args();m,h=build();sha=hashlib.sha256(h).hexdigest()
 if a.verify_baseline and sha!=m['baseline_sha256']:sys.exit(f'Baseline mismatch: {sha}')
 out=a.output or ROOT/m['output'];out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(h);print(f'{out}: {len(h)} bytes SHA256={sha}')

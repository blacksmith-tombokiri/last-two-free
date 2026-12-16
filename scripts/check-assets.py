#!/usr/bin/env python3
from pathlib import Path
import hashlib,json,sys
ROOT=Path(__file__).resolve().parents[1]
files=json.loads((ROOT/'asset-inventory.json').read_text(encoding='utf-8'))['files'];errors=[]
for path,expected in files.items():
 p=ROOT/path
 if not p.is_file():errors.append(f'missing: {path}');continue
 b=p.read_bytes()
 if len(b)!=expected['bytes'] or hashlib.sha256(b).hexdigest()!=expected['sha256']:errors.append(f'changed: {path}')
if errors:
 print('Asset check failed. Restore local asset overlay. Do not publish unverified assets.');print('\n'.join(errors));sys.exit(1)
print(f'Asset inventory PASS: {len(files)} files')

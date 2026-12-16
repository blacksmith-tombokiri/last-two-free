#!/usr/bin/env python3
"""PA-02: explicit asset classification and verified local staging; never publishes."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
ROOTS = {"public": "assets/public", "private": "assets/private", "working": "src/assets"}

def fail(message):
    raise ValueError(message)

def load(root):
    p = json.loads((root / 'asset-policy.json').read_text(encoding='utf-8'))
    if any(p.get(k + '_root') != v for k, v in ROOTS.items()) or p['inventory'] != 'asset-inventory.json':
        fail('Unexpected policy roots')
    inv = json.loads((root / p['inventory']).read_text(encoding='utf-8'))['files']
    result = {}
    for group in p['groups']:
        storage = group['storage']
        if storage not in ('public', 'private'):
            fail('Unknown storage')
        if ('prefix' in group) == ('paths' in group):
            fail('Exactly one selector required')
        paths = group.get('paths') if 'paths' in group else [x.removeprefix('src/assets/') for x in inv if x.startswith('src/assets/' + group['prefix'])]
        if len(paths) != group['count']:
            fail('Group count mismatch: ' + group['provider'])
        for rel in paths:
            pp = PurePosixPath(rel)
            if pp.is_absolute() or '..' in pp.parts or str(pp) != rel or '\\' in rel or rel in result or 'src/assets/' + rel not in inv:
                fail('Invalid, duplicate or unknown asset: ' + rel)
            # Audio stays private until a separate, reviewed publication design.
            if rel.startswith('sound/') and storage != 'private':
                fail('Audio must remain private: ' + rel)
            if storage == 'public' and group['license'] not in ('CC0-1.0', 'OFL-1.1'):
                fail('Public license not allowlisted: ' + rel)
            result[rel] = (storage, inv['src/assets/' + rel])
    if {'src/assets/' + x for x in result} != set(inv):
        fail('Policy does not cover inventory exactly')
    manifest = json.loads((root / 'build-manifest.json').read_text(encoding='utf-8'))
    if not {v['path'] for v in manifest['assets'].values()} <= set(inv):
        fail('Unclassified build reference')
    if not any(x == 'fonts/LICENSE.txt' and v[0] == 'public' for x,v in result.items()):
        fail('Font license missing')
    return result

def safe(root, rel):
    path = root / rel
    for item in (path, *path.parents):
        if item == root:
            break
        if item.is_symlink():
            fail('Symlink prohibited: ' + str(item))
    return path

def verify(path, expected):
    if not path.is_file():
        fail('Missing: ' + str(path))
    verify_bytes(path.read_bytes(), expected, str(path))

def verify_bytes(b, expected, label):
    if len(b) != expected['bytes'] or hashlib.sha256(b).hexdigest() != expected['sha256']:
        fail('Hash/size mismatch: ' + label)

def check_directory(root, entries, kind):
    folder = safe(root, ROOTS[kind])
    allowed = {rel for rel,(storage,_) in entries.items() if kind == 'working' or storage == kind}
    if folder.exists():
        for path in folder.rglob('*'):
            if path.is_symlink() or (path.is_file() and path.relative_to(folder).as_posix() not in allowed):
                fail('Unexpected asset: ' + str(path))
    for rel in sorted(allowed):
        verify(safe(root, ROOTS[kind] + '/' + rel), entries[rel][1])
    print(f'{kind}: PASS ({len(allowed)} files)')

def transfer(root, entries, split):
    # Preflight all source files and any existing destinations before writing.
    for kind in (('working',) if split else ('public', 'private')):
        check_directory(root, entries, kind)
    copies = []
    for rel,(storage,expected) in sorted(entries.items()):
        origin,dest = ('working',storage) if split else (storage,'working')
        src = safe(root, ROOTS[origin] + '/' + rel)
        dst = safe(root, ROOTS[dest] + '/' + rel)
        if dst.exists():
            verify(dst, expected)
        else:
            copies.append((src,dst))
    for src,dst in copies:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src,dst)
    for kind in (('public','private') if split else ('working',)):
        check_directory(root, entries, kind)
    print(f'Copied {len(copies)} files; existing verified files preserved')

def check_tracked(root, entries):
    raw = subprocess.check_output(['git','ls-files','-z','--cached'],cwd=root)
    allowed = {'assets/public/' + rel: e for rel,(s,e) in entries.items() if s == 'public'}
    private_hashes = {e['sha256'] for s,e in entries.values() if s == 'private'}
    private_sizes = {e['bytes'] for s,e in entries.values() if s == 'private'}
    for rel in sorted(set(raw.decode('utf-8').split('\0')) - {''}):
        if rel.startswith(('assets/private/','src/assets/','dist/')) or rel.startswith('assets/public/') and rel not in allowed or Path(rel).suffix.lower() in ('.mp3','.ogg','.wav','.flac','.m4a','.aac','.opus'):
            fail('Forbidden tracked asset: ' + rel)
        path = safe(root, rel)
        size = int(subprocess.check_output(['git','cat-file','-s',':'+rel],cwd=root))
        if rel in allowed or size in private_sizes:
            blob = subprocess.check_output(['git','show',':'+rel],cwd=root)
            if rel in allowed:
                verify_bytes(blob, allowed[rel], rel)
                verify(path, allowed[rel])
            elif hashlib.sha256(blob).hexdigest() in private_hashes:
                fail('Restricted asset tracked under another name: ' + rel)
    print('Tracked asset guard: PASS (partial public asset set allowed; no publication)')

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('command',choices=['check-policy','check-public','check-private','check-tracked','split-legacy','stage'])
    a = ap.parse_args()
    entries = load(ROOT)
    print('Policy PASS:', len(entries), 'assets;', sum(s=='public' for s,e in entries.values()), 'public;', sum(s=='private' for s,e in entries.values()), 'private')
    if a.command in ('check-public','check-private'):
        check_directory(ROOT,entries,a.command.split('-')[1])
    elif a.command == 'check-tracked':
        check_tracked(ROOT,entries)
    elif a.command in ('split-legacy','stage'):
        transfer(ROOT,entries,a.command=='split-legacy')

if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as exc:
        print('Asset guard FAILED:', exc, file=sys.stderr)
        sys.exit(1)

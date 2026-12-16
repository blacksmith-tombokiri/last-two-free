#!/usr/bin/env python3
"""PA-08: validate a local optimized candidate; never authorizes publication."""
import argparse
import base64
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ('opus64', 'opus80', 'compat80')
OLD_NOTICE = '書体：BIZ UDPゴシック（SIL OFL 1.1）。'.encode()
NEW_NOTICE = '書体：BIZ UDPゴシック由来の軽量書体（SIL OFL 1.1）。未収録文字は端末の書体で表示します。'.encode()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def load(root, name):
    spec = importlib.util.spec_from_file_location('pa08_' + name.replace('-', '_'), root / 'scripts' / (name + '.py'))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def restore_visual(data, prior, report, entries, inventory, originals):
    if report.get('status') != 'LOCAL_ONLY_BLOCKED' or report.get('html_sha256') != digest(data) or report.get('html_bytes') != len(data):
        raise ValueError('Visual artifact/report mismatch')
    if report.get('source_html_sha256') != digest(prior) or report.get('source_html_bytes') != len(prior):
        raise ValueError('Visual source/report mismatch')
    rows = report['assets']
    if len(rows) != len(entries) or {r['path'] for r in rows} != set(entries):
        raise ValueError('Visual asset coverage mismatch')
    found = {}
    for match in re.finditer(rb'data:(?:image/svg\+xml|font/woff2);base64,[A-Za-z0-9+/]+={0,2}', data):
        uri = match.group()
        payload = base64.b64decode(uri.split(b',', 1)[1], validate=True)
        found.setdefault(digest(payload), []).append((uri, len(payload)))
    restored = data
    for row in rows:
        path = row['path']; ref = inventory[path]; raw = originals[path]
        prefix = entries[path]['prefix'].encode()
        hits = found.get(row['derived_sha256'], [])
        if (digest(raw) != ref['sha256'] or len(raw) != ref['bytes'] or
                row['original_sha256'] != ref['sha256'] or row['original_bytes'] != ref['bytes'] or
                len(hits) != 1 or not hits[0][0].startswith(prefix) or hits[0][1] != row['derived_bytes'] or
                not 0 < row['derived_bytes'] < len(raw) or restored.count(hits[0][0]) != 1):
            raise ValueError('Visual payload mismatch: ' + path)
        restored = restored.replace(hits[0][0], prefix + base64.b64encode(raw), 1)
    if restored.count(NEW_NOTICE) != 1:
        raise ValueError('Derived font credit missing or duplicated')
    restored = restored.replace(NEW_NOTICE, OLD_NOTICE, 1)
    if restored != prior:
        raise ValueError('Change outside declared visual payloads and credit')


def validate_candidate(root, profile):
    if profile not in PROFILES:
        raise ValueError('Invalid candidate profile')
    root = root.resolve()
    manager = load(root, 'manage-assets')
    visual = load(root, 'optimize-visual')
    pa05 = load(root, 'build-public')
    manifest = read_json(root / 'build-manifest.json')
    inventory = read_json(root / 'asset-inventory.json')['files']
    # PA-07's prior verifier restores every PA-06 BGM and compares to an isolated PA-05 rebuild.
    prior, audio_report = visual.verified_candidate(root, profile, pa05, inventory, manifest)
    directory = manager.safe(root, 'dist/pa07-local-' + profile)
    data = manager.safe(root, 'dist/pa07-local-' + profile + '/index.html').read_bytes()
    report = read_json(manager.safe(root, 'dist/pa07-local-' + profile + '/report.json'))
    if report.get('profile') != profile:
        raise ValueError('Profile mismatch')
    entries = {a['path']: a for a in manifest['assets'].values() if Path(a['path']).name in visual.FONT_NAMES or (a['path'].startswith('src/assets/tiles/') and a['path'].endswith('.svg'))}
    if len(entries) != 42:
        raise ValueError('Visual manifest mismatch')
    originals = {p: manager.safe(root, 'assets/public/' + p.removeprefix('src/assets/')).read_bytes() for p in entries}
    restore_visual(data, prior, report, entries, inventory, originals)
    return data, {'status': 'VERIFIED_LOCAL_CANDIDATE_NOT_APPROVED', 'profile': profile, 'bytes': len(data), 'sha256': digest(data), 'original_assets': len(inventory), 'bgm_derivatives': len(audio_report['tracks']), 'visual_derivatives': len(entries), 'game_source_restored_exactly': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--profile', choices=PROFILES, default='opus64')
    args = parser.parse_args()
    _, result = validate_candidate(ROOT, args.profile)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError) as exc:
        sys.exit('PA-08 FAILED: ' + str(exc))

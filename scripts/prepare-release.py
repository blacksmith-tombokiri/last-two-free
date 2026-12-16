#!/usr/bin/env python3
"""PA-09: versioned LOCAL candidate archive; no upload or release authorization."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import importlib.util

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ('opus64', 'opus80', 'compat80')
STATUS = 'VERIFIED_LOCAL_CANDIDATE_NOT_APPROVED'
FILES = ('index.html', 'audio-stage.html', 'audio-report.json', 'visual-report.json')
SCRIPTS = ('build-offline', 'build-terms-preview', 'build-public', 'manage-assets',
           'optimize-audio', 'optimize-visual', 'validate-release')


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load(root, name):
    spec = importlib.util.spec_from_file_location('lt_pa09_' + name.replace('-', '_'), root / 'scripts' / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def bundle_path(root, name):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]{0,79}', name):
        raise ValueError('Invalid candidate ID')
    base = root / 'dist' / 'release-candidates'
    for p in (root / 'dist', base, base / name):
        if p.is_symlink():
            raise ValueError('Symlink output prohibited: ' + str(p))
    return base / name


def source_snapshot(root, dst=None):
    manager = load(root, 'manage-assets')
    builder = load(root, 'build-public')
    m = read_json(root / 'build-manifest.json')
    entries = manager.load(root)
    for kind in ('public', 'private'):
        manager.check_directory(root, entries, kind)
    sources = [m['template'], m['css'], *m.get('css_parts', []), *m['script_parts'],
             'src/ui/terms-preview.js', 'src/vendor/LICENSE-NOTICES.txt']
    paths = [*sources, 'build-manifest.json', 'asset-inventory.json', 'asset-policy.json',
             *('scripts/' + n + '.py' for n in SCRIPTS)]
    if any(not p.startswith('src/') or p.startswith('src/assets/') for p in sources):
        raise ValueError('Unexpected source path')
    hashes = {}
    for rel in sorted(set(paths)):
        # Same path validation used by the isolated public builder.
        if dst is not None:
            builder.copy_source(root, dst, rel, manager)
            hashes[rel] = sha((dst / rel).read_bytes())
        else:
            from pathlib import PurePosixPath
            p = PurePosixPath(rel)
            if p.is_absolute() or '..' in p.parts or str(p) != rel or '\\' in rel:
                raise ValueError('Unsafe source path')
            hashes[rel] = sha(manager.safe(root, rel).read_bytes())
    for rel, (kind, expected) in sorted(entries.items()):
        path = manager.ROOTS[kind] + '/' + rel
        data = manager.safe(root, path).read_bytes()
        manager.verify_bytes(data, expected, path)
        if dst is not None:
            target = dst / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        hashes[path] = sha(data)
    return {'product_version': m['source_version'], 'input_sha256': hashes}


def verify_bundle(path):
    if not path.is_dir() or path.is_symlink():
        raise ValueError('Missing or unsafe candidate directory')
    if {p.name for p in path.iterdir()} != {*FILES, 'candidate.json'}:
        raise ValueError('Candidate file set mismatch')
    for p in path.iterdir():
        if p.is_symlink() or not p.is_file():
            raise ValueError('Unsafe candidate file')
    record = read_json(path / 'candidate.json')
    if record.get('status') != STATUS or record.get('candidate_id') != path.name:
        raise ValueError('Candidate identity/status mismatch')
    if set(record.get('files', {})) != set(FILES):
        raise ValueError('Candidate manifest coverage mismatch')
    for name in FILES:
        data = (path / name).read_bytes()
        if record['files'][name] != {'bytes': len(data), 'sha256': sha(data)}:
            raise ValueError('Candidate hash/size mismatch: ' + name)
    if record['validation']['sha256'] != record['files']['index.html']['sha256'] or record['validation']['bytes'] != record['files']['index.html']['bytes']:
        raise ValueError('Validation identity mismatch')
    for report_name, html_name in (('audio-report.json', 'audio-stage.html'), ('visual-report.json', 'index.html')):
        report = read_json(path / report_name)
        if report.get('html_sha256') != record['files'][html_name]['sha256'] or report.get('html_bytes') != record['files'][html_name]['bytes']:
            raise ValueError('Stage report mismatch: ' + report_name)
    return record


def write_bundle(path, payloads, record):
    if set(payloads) != set(FILES):
        raise ValueError('Unexpected archive file set')
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    # Exclusive directory creation: never replace an old candidate, even when empty.
    path.mkdir(mode=0o700)
    try:
        for name, data in payloads.items():
            (path / name).write_bytes(data)
        record = {**record, 'status': STATUS, 'candidate_id': path.name,
                  'files': {k: {'bytes': len(v), 'sha256': sha(v)} for k, v in payloads.items()}}
        (path / 'candidate.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        return verify_bundle(path)
    except BaseException:
        shutil.rmtree(path)
        raise


def collect(root, profile):
    validator = load(root, 'validate-release')
    data, result = validator.validate_candidate(root, profile)
    return {'index.html': data,
            'audio-stage.html': (root / 'dist' / ('pa06-local-' + profile) / 'index.html').read_bytes(),
            'audio-report.json': (root / 'dist' / ('pa06-local-' + profile) / 'report.json').read_bytes(),
            'visual-report.json': (root / 'dist' / ('pa07-local-' + profile) / 'report.json').read_bytes()}, result


def prepare(root, name, profile, reuse=False):
    path = bundle_path(root, name)
    if path.exists():
        raise ValueError('Candidate already exists: ' + name)
    if reuse:
        snapshot = source_snapshot(root)
        payloads, result = collect(root, profile)
        if source_snapshot(root) != snapshot:
            raise ValueError('Build inputs changed during audit')
    else:
        with tempfile.TemporaryDirectory(prefix='lt-pa09-private-') as tmp:
            work = Path(tmp)
            snapshot = source_snapshot(root, work)
            load(work, 'optimize-audio').build(work, profile)
            load(work, 'optimize-visual').build(work, profile)
            payloads, result = collect(work, profile)
            if source_snapshot(root) != snapshot:
                raise ValueError('Build inputs changed during preparation')
    return write_bundle(path, payloads, {**snapshot, 'profile': profile, 'validation': result,
                                         'mode': 'reuse_verified' if reuse else 'fresh_isolated_build',
                                         'publication': 'BLOCKED', 'python': sys.version.split()[0]})


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    b = sub.add_parser('prepare'); b.add_argument('candidate_id'); b.add_argument('--profile', choices=PROFILES, default='opus64'); b.add_argument('--reuse-existing', action='store_true')
    v = sub.add_parser('verify'); v.add_argument('candidate_id')
    args = p.parse_args()
    if args.command == 'prepare':
        record = prepare(ROOT, args.candidate_id, args.profile, args.reuse_existing)
    else:
        record = verify_bundle(bundle_path(ROOT, args.candidate_id))
    print('LOCAL ONLY; NOT RELEASE APPROVAL:', args.candidate_id, record['files']['index.html'])


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        sys.exit('PA-09 FAILED: ' + str(exc))

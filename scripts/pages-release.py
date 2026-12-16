#!/usr/bin/env python3
"""PA-09.4: prepare an approved two-file Pages commit locally; never push."""
import argparse
import hashlib
import importlib.util
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
HEX = re.compile(r'[0-9a-f]{64}')
OID = re.compile(r'[0-9a-f]{40}')
BRANCH = 'refs/heads/gh-pages'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def load(root, name):
    spec = importlib.util.spec_from_file_location('lt_pages_' + name.replace('-', '_'), root / 'scripts' / (name + '.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def git(root, *args, data=None):
    return subprocess.run(['git', '-C', str(root), *args], input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True).stdout


def check_oid(value):
    if not OID.fullmatch(value):
        raise ValueError('Expected a full 40-character Git commit SHA')


def verify_commit(root, commit, expected):
    check_oid(commit)
    if not HEX.fullmatch(expected):
        raise ValueError('Expected a SHA256 digest')
    if git(root, 'cat-file', '-t', commit).strip() != b'commit':
        raise ValueError('Expected a commit object')
    rows = git(root, 'ls-tree', '-z', commit).split(b'\0')[:-1]
    entries = {}
    for row in rows:
        meta, name = row.split(b'\t', 1)
        mode, typ, oid = meta.split()
        if mode != b'100644' or typ != b'blob':
            raise ValueError('Unexpected Pages tree mode/type')
        entries[name] = oid.decode('ascii')
    if set(entries) != {b'index.html', b'.nojekyll'}:
        raise ValueError('Unexpected Pages tree file set')
    if git(root, 'cat-file', 'blob', entries[b'.nojekyll']) != b'':
        raise ValueError('Nonempty .nojekyll')
    if sha(git(root, 'cat-file', 'blob', entries[b'index.html'])) != expected:
        raise ValueError('Pages HTML SHA256 mismatch')
    return expected


def approved_html(root):
    builder = load(root, 'build-public')
    config, blockers = builder.gate(root)
    if blockers:
        raise ValueError('Publication BLOCKED: ' + '; '.join(blockers))
    validator = load(root, 'validate-release')
    data, _ = validator.validate_candidate(root, config['candidate_profile'])
    builder.verify_public(data, config['approval'])
    output = root / 'dist' / 'pa05-public' / 'index.html'
    if any(p.is_symlink() for p in (root / 'dist', output.parent, output)):
        raise ValueError('Symlink public output')
    if output.read_bytes() != data or {p.name for p in output.parent.iterdir()} != {'index.html'}:
        raise ValueError('Public output differs from validated candidate or has extra files')
    return data


def create_commit(root, data, expected, parent=None, previous=None):
    if not HEX.fullmatch(expected) or sha(data) != expected:
        raise ValueError('Target SHA256 mismatch')
    if parent is None:
        if previous is not None:
            raise ValueError('Initial deployment has no previous hash')
    else:
        if previous is None:
            raise ValueError('Previous approved HTML hash required')
        verify_commit(root, parent, previous)
    html = git(root, 'hash-object', '-w', '--stdin', data=data).strip().decode('ascii')
    empty = git(root, 'hash-object', '-w', '--stdin', data=b'').strip().decode('ascii')
    tree = git(root, 'mktree', data=f'100644 blob {empty}\t.nojekyll\n100644 blob {html}\tindex.html\n'.encode()).strip().decode('ascii')
    args = ['commit-tree', tree]
    if parent is not None:
        args += ['-p', parent]
    commit = git(root, *args, '-m', 'LAST-TWO FREE Pages: SHA256 ' + expected).strip().decode('ascii')
    verify_commit(root, commit, expected)
    return commit


def prepare(root, expected, parent=None, previous=None):
    if not HEX.fullmatch(expected):
        raise ValueError('Expected a SHA256 digest')
    data = approved_html(root)
    return create_commit(root, data, expected, parent, previous)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    b = sub.add_parser('prepare'); b.add_argument('--sha256', required=True); b.add_argument('--parent', required=True, help='Current gh-pages commit SHA, or none for first deployment'); b.add_argument('--previous-sha256')
    v = sub.add_parser('verify'); v.add_argument('commit'); v.add_argument('--sha256', required=True)
    a = p.parse_args()
    if a.command == 'verify':
        verify_commit(ROOT, a.commit, a.sha256)
        print('Pages tree verified; this is not release authorization:', a.commit)
    else:
        commit = prepare(ROOT, a.sha256, None if a.parent == 'none' else a.parent, a.previous_sha256)
        print('LOCAL COMMIT ONLY; NO REF UPDATE OR PUSH:', commit)
        print('After explicit deployment approval and remote-head check, push without force:')
        print(f'git push https://github.com/blacksmith-tombokiri/last-two-free.git {commit}:{BRANCH}')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        sys.exit('PA-09.4 FAILED: ' + str(exc))

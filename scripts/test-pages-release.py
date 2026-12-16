#!/usr/bin/env python3
"""Local Git fixtures; no network or actual game publication."""
import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('pages_release', Path(__file__).with_name('pages-release.py'))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)


class PagesTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'dev'
        self.root.mkdir()
        p.git(self.root, 'init', '-b', 'main')
        p.git(self.root, 'config', 'user.name', 'PA09 fixture')
        p.git(self.root, 'config', 'user.email', 'fixture@example.invalid')
        (self.root / 'source.txt').write_text('development only')
        p.git(self.root, 'add', 'source.txt')
        p.git(self.root, 'commit', '-m', 'source')
        self.main = p.git(self.root, 'rev-parse', 'HEAD')
        self.a, self.b = b'<html>fixture 1</html>', b'<html>fixture 2</html>'

    def create(self, data, parent=None, previous=None):
        return p.create_commit(self.root, data, p.sha(data), parent, previous)

    def test_initial_tree_and_no_ref_change(self):
        first = self.create(self.a)
        self.assertEqual(p.verify_commit(self.root, first, p.sha(self.a)), p.sha(self.a))
        self.assertEqual(p.git(self.root, 'rev-list', '--count', first).strip(), b'1')
        self.assertEqual(p.git(self.root, 'rev-parse', 'HEAD'), self.main)
        self.assertEqual(p.git(self.root, 'branch', '--list').strip(), b'* main')
        self.assertEqual(p.git(self.root, 'status', '--porcelain'), b'')

    def test_update_rollback_and_stale_push(self):
        remote = Path(self.tmp.name) / 'remote.git'
        p.git(self.root, 'init', '--bare', str(remote))
        first = self.create(self.a)
        second = self.create(self.b, first, p.sha(self.a))
        rollback = self.create(self.a, second, p.sha(self.b))
        stale = self.create(b'other', first, p.sha(self.a))
        for commit, data in [(first, self.a), (second, self.b), (rollback, self.a)]:
            p.git(self.root, 'push', str(remote), commit + ':' + p.BRANCH)
            self.assertEqual(p.git(remote, 'rev-parse', p.BRANCH).strip().decode(), commit)
            self.assertEqual(p.git(remote, 'show', p.BRANCH + ':index.html'), data)
        with self.assertRaises(subprocess.CalledProcessError):
            p.git(self.root, 'push', str(remote), stale + ':' + p.BRANCH)
        self.assertEqual(p.git(remote, 'rev-parse', p.BRANCH).strip().decode(), rollback)
        self.assertEqual(p.git(self.root, 'rev-list', '--count', rollback).strip(), b'3')
        self.assertEqual(p.git(self.root, 'rev-parse', 'HEAD'), self.main)

    def test_wrong_target_hash(self):
        with self.assertRaises(ValueError):
            p.create_commit(self.root, self.a, p.sha(self.b))

    def test_wrong_previous_hash(self):
        first = self.create(self.a)
        with self.assertRaises(ValueError):
            self.create(self.b, first, p.sha(self.b))

    def test_missing_previous_hash(self):
        with self.assertRaises(ValueError):
            self.create(self.b, self.create(self.a))

    def test_source_tree_rejected(self):
        with self.assertRaises(ValueError):
            self.create(self.a, self.main.strip().decode(), p.sha(self.a))

    def test_verify_modified_hash(self):
        with self.assertRaises(ValueError):
            p.verify_commit(self.root, self.create(self.a), p.sha(self.b))

    def test_invalid_oid(self):
        with self.assertRaises(ValueError):
            p.verify_commit(self.root, 'HEAD', p.sha(self.a))

    def test_blocked_gate_no_commit(self):
        with patch.object(p, 'load') as load, patch.object(p, 'create_commit') as create:
            load.return_value.gate.return_value = ({}, ['not approved'])
            with self.assertRaisesRegex(ValueError, 'BLOCKED'):
                p.prepare(self.root, p.sha(self.a))
            create.assert_not_called()

    def test_approved_output_mismatch_and_extra(self):
        out = self.root / 'dist' / 'pa05-public'
        out.mkdir(parents=True)
        builder = unittest.mock.Mock()
        builder.gate.return_value = ({'candidate_profile': 'opus64', 'approval': {}}, [])
        validator = unittest.mock.Mock()
        validator.validate_candidate.return_value = (self.a, {})
        (out / 'index.html').write_bytes(self.b)
        with patch.object(p, 'load', side_effect=[builder, validator]), self.assertRaises(ValueError):
            p.approved_html(self.root)
        (out / 'index.html').write_bytes(self.a)
        (out / 'raw.mp3').write_bytes(b'fixture')
        with patch.object(p, 'load', side_effect=[builder, validator]), self.assertRaises(ValueError):
            p.approved_html(self.root)
        (out / 'raw.mp3').unlink()
        with patch.object(p, 'load', side_effect=[builder, validator]):
            self.assertEqual(p.approved_html(self.root), self.a)


if __name__ == '__main__':
    unittest.main(verbosity=2)

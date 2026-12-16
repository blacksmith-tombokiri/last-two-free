#!/usr/bin/env python3
"""PA-09 source-only archive fixtures. No audio assets or publication."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('prepare_release', Path(__file__).with_name('prepare-release.py'))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)


class ArchiveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.path = p.bundle_path(self.root, 'rc-001')
        def report(data):
            return {'bytes': len(data), 'sha256': p.sha(data)}
        self.payloads = {'index.html': b'<html>synthetic</html>', 'audio-stage.html': b'<html>stage</html>'}
        for name, html in [('audio-report.json', 'audio-stage.html'), ('visual-report.json', 'index.html')]:
            r = report(self.payloads[html])
            self.payloads[name] = json.dumps({'html_bytes': r['bytes'], 'html_sha256': r['sha256']}).encode()
        self.record = {'validation': report(self.payloads['index.html']), 'publication': 'BLOCKED'}

    def seal(self):
        return p.write_bundle(self.path, self.payloads, self.record)

    def test_roundtrip(self):
        self.assertEqual(self.seal(), p.verify_bundle(self.path))
        self.assertEqual(p.verify_bundle(self.path)['status'], p.STATUS)

    def test_no_overwrite(self):
        original = self.seal()
        with self.assertRaises(FileExistsError):
            self.seal()
        self.assertEqual(original, p.verify_bundle(self.path))

    def test_second_version(self):
        original = self.seal()
        other = p.bundle_path(self.root, 'rc-002')
        p.write_bundle(other, self.payloads, self.record)
        self.assertEqual(original, p.verify_bundle(self.path))
        self.assertEqual(p.verify_bundle(other)['candidate_id'], 'rc-002')

    def test_tampered_html(self):
        self.seal()
        (self.path / 'index.html').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            p.verify_bundle(self.path)

    def test_extra_file(self):
        self.seal()
        (self.path / 'unreviewed.txt').write_text('not allowed')
        with self.assertRaises(ValueError):
            p.verify_bundle(self.path)

    def test_bad_id(self):
        for name in ('', '../escape', '/tmp/a', 'a/b', 'a.b', 'a'*81):
            with self.subTest(name=name), self.assertRaises(ValueError):
                p.bundle_path(self.root, name)

    def test_report_mismatch_cleanup(self):
        self.payloads['audio-report.json'] = b'{}'
        with self.assertRaises(ValueError):
            self.seal()
        self.assertFalse(self.path.exists())

    def test_symlink_output(self):
        target = self.root / 'target'
        target.mkdir()
        (self.root / 'dist').symlink_to(target, target_is_directory=True)
        with self.assertRaises(ValueError):
            p.bundle_path(self.root, 'rc-001')


if __name__ == '__main__':
    unittest.main(verbosity=2)

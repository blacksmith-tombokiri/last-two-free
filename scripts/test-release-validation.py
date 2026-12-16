#!/usr/bin/env python3
"""Source-only validation fixtures; no real media or browser required."""
import base64
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('release', ROOT / 'scripts/validate-release.py')
v = importlib.util.module_from_spec(spec); spec.loader.exec_module(v)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.path = 'src/assets/tiles/example.svg'
        self.prefix = 'data:image/svg+xml;base64,'
        self.old = b'<svg>  </svg>'; self.new = b'<svg></svg>'
        self.prior = b'game ' + self.prefix.encode() + base64.b64encode(self.old) + b' ' + v.OLD_NOTICE
        self.data = b'game ' + self.prefix.encode() + base64.b64encode(self.new) + b' ' + v.NEW_NOTICE
        self.entries = {self.path: {'prefix': self.prefix}}
        self.inv = {self.path: {'sha256': v.digest(self.old), 'bytes': len(self.old)}}
        self.originals = {self.path: self.old}
        self.report = {'status': 'LOCAL_ONLY_BLOCKED', 'html_sha256': v.digest(self.data), 'html_bytes': len(self.data), 'source_html_sha256': v.digest(self.prior), 'source_html_bytes': len(self.prior), 'assets': [{'path': self.path, 'original_sha256': v.digest(self.old), 'original_bytes': len(self.old), 'derived_sha256': v.digest(self.new), 'derived_bytes': len(self.new)}]}

    def verify(self):
        v.restore_visual(self.data, self.prior, self.report, self.entries, self.inv, self.originals)

    def refresh(self):
        self.report.update(html_sha256=v.digest(self.data), html_bytes=len(self.data))

    def test_exact_restoration(self):
        self.verify()

    def test_hash_mismatch(self):
        self.data += b'!'
        with self.assertRaises(ValueError): self.verify()

    def test_modified_game_even_with_updated_hash(self):
        self.data = self.data.replace(b'game', b'evil'); self.refresh()
        with self.assertRaises(ValueError): self.verify()

    def test_wrong_original(self):
        self.originals[self.path] = b'wrong'
        with self.assertRaises(ValueError): self.verify()

    def test_missing_derivative(self):
        self.report['assets'] = []
        with self.assertRaises(ValueError): self.verify()

    def test_wrong_derived_size(self):
        self.report['assets'][0]['derived_bytes'] += 1
        with self.assertRaises(ValueError): self.verify()

    def test_duplicate_payload(self):
        self.data += self.prefix.encode() + base64.b64encode(self.new); self.refresh()
        with self.assertRaises(ValueError): self.verify()

    def test_missing_credit(self):
        self.data = self.data.replace(v.NEW_NOTICE, b''); self.refresh()
        with self.assertRaises(ValueError): self.verify()

    def test_wrong_prior(self):
        self.prior += b'!'
        with self.assertRaises(ValueError): self.verify()


if __name__ == '__main__':
    unittest.main(verbosity=2)

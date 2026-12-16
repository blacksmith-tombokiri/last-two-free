#!/usr/bin/env python3
"""Source-only brand assets and menu wiring checks, no private asset dependency."""
import base64
import hashlib
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class BrandTests(unittest.TestCase):
    def setUp(self):
        self.manifest = json.loads((ROOT / 'build-manifest.json').read_text())
        self.template = (ROOT / self.manifest['template']).read_text(encoding='utf-8')
        self.styles = (ROOT / 'src/styles/brand-menu.css').read_text(encoding='utf-8')

    def assert_webp(self, text, size, digest):
        hits = re.findall(r'data:image/webp;base64,([A-Za-z0-9+/]+={0,2})', text)
        self.assertEqual(len(hits), 1)
        data = base64.b64decode(hits[0], validate=True)
        self.assertEqual(data[:4], b'RIFF')
        self.assertEqual(data[8:16], b'WEBPVP8 ')
        self.assertEqual(data[23:26], b'\x9d\x01\x2a')
        self.assertEqual(int.from_bytes(data[26:28], 'little') & 0x3fff, size)
        self.assertEqual(int.from_bytes(data[28:30], 'little') & 0x3fff, size)
        self.assertEqual(hashlib.sha256(data).hexdigest(), digest)

    def test_approved_derivatives(self):
        self.assert_webp(self.styles, 256, '6bc0008d7ae81690e831ee6153256e052c8f1379ceb84fd60545126e352a3edd')
        self.assert_webp(self.template, 32, '20a395833e46cabef45fe2dae02eb16c7d46fbc1fe6c0e53a8311c4281c01ee2')

    def test_manifest_and_menu(self):
        self.assertEqual(self.manifest['css_parts'][-1], 'src/styles/brand-menu.css')
        self.assertEqual(self.manifest['css_parts'].count('src/styles/brand-menu.css'), 1)
        self.assertEqual(re.findall(r'data-menu="([^"]+)"', self.template),
                         ['free', 'random', 'rotation', 'training', 'share', 'replay', 'options', 'help', 'dev'])
        self.assertEqual(self.template.count('class="lt-brand-mark"'), 1)
        self.assertIn('role="img" aria-label="LAST-TWO ロゴ"', self.template)
        self.assertIn('connect-src \'none\'', self.template)
        self.assertNotIn('https://', self.styles)
        self.assertIn('.lt-brand-mark{display:none}', self.styles)
        self.assertIn('body:has(#setup:not([hidden]))>header .lt-brand-mark{display:block', self.styles)


if __name__ == '__main__':
    unittest.main(verbosity=2)

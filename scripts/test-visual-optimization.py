#!/usr/bin/env python3
"""PA-07 source tests; no proprietary media or optional packages needed."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('pa07',ROOT/'scripts/optimize-visual.py')
v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
class VisualTests(unittest.TestCase):
    def test_characters(self):
        chars=v.collect_chars('麻雀 &#x9EBB; \\u5B57 \\u{1F004}')
        self.assertTrue({ord('麻'),ord('雀'),ord('字'),0x1f004,ord('A'),ord('あ'),ord('ア'),ord('！')}<=chars)
    def test_surrogates(self):
        self.assertNotIn(0xd800,v.collect_chars(r'\ud800'))
    def test_compact(self):
        raw=b'<svg xmlns="http://www.w3.org/2000/svg">\n <!-- credit -->\n <path d="M 0 0 L 1 1"/>\n</svg>'
        self.assertEqual(v.compact_svg(raw),b'<svg xmlns="http://www.w3.org/2000/svg"><!-- credit --><path d="M 0 0 L 1 1"/></svg>')
    def test_text_rejected(self):
        with self.assertRaises(ValueError):v.compact_svg(b'<svg><text> A </text></svg>')
    def test_space_rejected(self):
        with self.assertRaises(ValueError):v.compact_svg(b'<svg xml:space="preserve"><g/></svg>')
    def test_dtd_rejected(self):
        with self.assertRaises(ValueError):v.compact_svg(b'<!DOCTYPE svg [<!ENTITY a "a">]><svg/>')
    def test_nonblank_text_change_rejected(self):
        with self.assertRaises(ValueError):v.compact_svg(b'<svg><g><![CDATA[> <]]></g></svg>')
    def test_output_local(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);self.assertEqual(v.output_dir(root,'opus64'),root/'dist/pa07-local-opus64');self.assertFalse((root/'dist').exists())
    def test_existing_output(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);p=root/'dist/pa07-local-opus64';p.mkdir(parents=True);(p/'index.html').write_bytes(b'keep')
            with self.assertRaises(ValueError):v.output_dir(root,'opus64')
            self.assertEqual((p/'index.html').read_bytes(),b'keep')
    def test_invalid_profile(self):
        with tempfile.TemporaryDirectory() as d:
            with self.assertRaises(ValueError):v.output_dir(Path(d),'../public')
    def test_symlink(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d);(root/'elsewhere').mkdir();(root/'dist').symlink_to(root/'elsewhere',target_is_directory=True)
            with self.assertRaises(ValueError):v.output_dir(root,'opus64')
if __name__=='__main__':unittest.main(verbosity=2)

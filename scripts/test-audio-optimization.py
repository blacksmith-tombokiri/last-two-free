#!/usr/bin/env python3
"""PA-06 source-only tests. No real media or FFmpeg required."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('pa06', ROOT/'scripts/optimize-audio.py')
a = importlib.util.module_from_spec(spec); spec.loader.exec_module(a)


class AudioOptimizationTests(unittest.TestCase):
    def test_payload(self):
        old = b'prefix data:audio/mpeg;base64,YWJj suffix'
        self.assertEqual(a.replace_payload(old, b'abc', b'def', 'data:audio/mpeg;base64,', 'data:audio/ogg;base64,'), b'prefix data:audio/ogg;base64,ZGVm suffix')

    def test_missing_payload(self):
        with self.assertRaises(ValueError):
            a.replace_payload(b'none', b'abc', b'def', '', '')

    def test_duplicate_payload(self):
        with self.assertRaises(ValueError):
            a.replace_payload(b'YWJj YWJj', b'abc', b'def', '', '')

    def test_loop_rescale(self):
        info = {'format': {}, 'streams': [{'sample_rate': '44100', 'tags': {'LOOPSTART': '44100', 'LOOPEND': '88200', 'LOOPLENGTH': '44100'}}]}
        self.assertEqual(a.loop_tags(info, 48000), {'LOOPSTART':48000, 'LOOPEND':96000, 'LOOPLENGTH':48000})
        self.assertEqual(a.loop_tags(info, 44100), {'LOOPSTART':44100, 'LOOPEND':88200, 'LOOPLENGTH':44100})

    def test_metadata_case_and_merge(self):
        info = {'format': {'tags': {'artist': 'A'}}, 'streams': [{'tags': {'TITLE':'B'}}]}
        self.assertEqual(a.tags(info), {'ARTIST':'A','TITLE':'B'})

    def test_no_loop_tags(self):
        self.assertEqual(a.loop_tags({'format': {}, 'streams': [{'sample_rate':'44100'}]}, 48000), {})

    def test_output_is_local(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for profile in a.PROFILES:
                self.assertEqual(a.output_dir(root, profile), root/'dist'/('pa06-local-'+profile))
            self.assertFalse((root/'dist').exists())

    def test_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            target = root/'dist/pa06-local-opus64'; target.mkdir(parents=True)
            (target/'index.html').write_bytes(b'existing')
            with self.assertRaises(ValueError):
                a.output_dir(root, 'opus64')
            self.assertEqual((target/'index.html').read_bytes(), b'existing')

    def test_unknown_profile(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):
                a.output_dir(Path(tmp), '../public')

    def test_symlink_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp); (root/'other').mkdir(); (root/'dist').symlink_to(root/'other', target_is_directory=True)
            with self.assertRaises(ValueError):
                a.output_dir(root, 'opus64')


if __name__ == '__main__':
    unittest.main(verbosity=2)

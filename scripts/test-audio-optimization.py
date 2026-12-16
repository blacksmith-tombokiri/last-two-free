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
    def test_peak_safe(self):
        a.validate_peak(0.78, -2.1, -5.01)
        a.validate_peak(0.89, -1.0, -5.0)

    def test_peak_unsafe(self):
        for peak, tp, gain in [(1.01, -2, -5), (0.9, -0.9, -5), (0.7, -2, 0), (float('nan'), -2, -5), (0.7, None, -5), (0.7, -2, float('inf'))]:
            with self.subTest(peak=peak, tp=tp, gain=gain), self.assertRaises(ValueError):
                a.validate_peak(peak, tp, gain)

    def test_old_or_unsafe_report_rejected(self):
        row = {'derived_decode': {'peak': 0.78}, 'derived_true_peak_dbtp': -2.1, 'rms_delta_db': -5.0}
        report = {'bgm_gain_db': -5.0, 'true_peak_limit_dbtp': -1.0, 'tracks': [row]}
        a.validate_peak_report(report)
        for wrong in ({'tracks': [row]}, {**report, 'tracks': [{**row, 'derived_true_peak_dbtp': -0.5}]}):
            with self.assertRaises(ValueError):
                a.validate_peak_report(wrong)

    def test_mix_bound_reversible(self):
        row = {'derived_decode': {'peak': 0.78}, 'derived_true_peak_dbtp': -2.1, 'rms_delta_db': -5.0}
        self.assertEqual(a.mix_bound_marker([row]*5), b'const LT_AUDIO_BGM_BOUND=0.81;')
        loud = {**row, 'derived_true_peak_dbtp': -1.0}
        self.assertEqual(a.mix_bound_marker([loud]*5), b'const LT_AUDIO_BGM_BOUND=0.92;')
        old = b'x' + a.RAW_MIX_BOUND + b'y'
        marker = a.mix_bound_marker([row]*5)
        new = a.replace_mix_bound(old, a.RAW_MIX_BOUND, marker)
        self.assertEqual(a.replace_mix_bound(new, marker, a.RAW_MIX_BOUND), old)
        for data in (b'none', old+old, old+marker):
            with self.assertRaises(ValueError):
                a.replace_mix_bound(data, a.RAW_MIX_BOUND, marker)
        with self.assertRaises(ValueError):
            a.mix_bound_marker([row]*4)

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

#!/usr/bin/env python3
"""PA-05 source-only tests. Approval success is tested with synthetic records, not audio."""
import importlib.util
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('public_build', ROOT / 'scripts/build-public.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)


class PublicBuildTests(unittest.TestCase):
    def setUp(self):
        self.data = b"ltGatedGame ltAgreeCheck ltTermsLicenses ltReportLink const version='1.0', key='last-two.terms.accepted'; const rightsEmail='contact@example.invalid';" + '<p>規約バージョン：1.0</p>'.encode()
        self.inv = {f'src/assets/sound/{i}.ogg': {'bytes': i + 1, 'sha256': 'a' * 64} for i in range(12)}
        self.config = {'status': b.APPROVED, 'scope': 'game-artifact-only', 'candidate_profile': 'opus64', 'approval': {'owner': 'fixture owner', 'evidence': 'fixture approval', 'terms_version': '1.0', 'private_contact': 'contact@example.invalid', 'artifact_sha256': b.digest(self.data), 'checks': {k: 'fixture review' for k in b.CHECKS}}}
        self.policy = {'publication': b.APPROVED}
        self.audit = {'status': b.APPROVED, 'tracks': [{'path': p, **r, 'storage': 'private', 'raw_publication': 'hold', 'artifact_publication': True, 'release_status': 'approved_for_game_artifact', 'approval_evidence': 'fixture review'} for p, r in self.inv.items()]}

    def reasons(self):
        return b.blockers(self.config, self.policy, self.audit, self.inv)

    def test_synthetic_approved(self):
        self.assertEqual(self.reasons(), [])
        b.verify_public(self.data, self.config['approval'])

    def test_invalid_profile(self):
        self.config['candidate_profile'] = '../public'
        self.assertTrue(self.reasons())

    def test_policy_blocked(self):
        self.config['status'] = 'BLOCKED'
        self.assertTrue(self.reasons())

    def test_audio_blocked(self):
        self.audit['tracks'][0]['artifact_publication'] = False
        self.assertTrue(self.reasons())

    def test_inventory_mismatch(self):
        self.audit['tracks'][0]['sha256'] = 'b' * 64
        self.assertTrue(self.reasons())

    def test_missing_track(self):
        self.audit['tracks'].pop()
        self.assertTrue(self.reasons())

    def test_missing_review(self):
        self.config['approval']['checks']['pa08_artifact_review'] = None
        self.assertTrue(self.reasons())

    def test_no_contact(self):
        for value in (None, ''):
            with self.subTest(value=value):
                self.config['approval']['private_contact'] = value
                data = self.data.replace(b'contact@example.invalid', b'')
                self.config['approval']['artifact_sha256'] = b.digest(data)
                self.assertEqual(self.reasons(), [])
                b.verify_public(data, self.config['approval'])
        del self.config['approval']['private_contact']
        self.assertEqual(self.reasons(), [])
        b.verify_public(data, self.config['approval'])

    def test_invalid_contact(self):
        for value in ('pending', 'bad address', 123):
            with self.subTest(value=value):
                self.config['approval']['private_contact'] = value
                self.assertIn('Invalid optional private contact', self.reasons())
                with self.assertRaises(ValueError):
                    b.verify_public(self.data, self.config['approval'])

    def test_contact_mismatch(self):
        for value in (None, 'other@example.invalid'):
            with self.subTest(value=value):
                self.config['approval']['private_contact'] = value
                self.assertEqual(self.reasons(), [])
                with self.assertRaises(ValueError):
                    b.verify_public(self.data, self.config['approval'])

    def test_contact_marker_missing_or_duplicate(self):
        for data in (self.data.replace(b"const rightsEmail='contact@example.invalid';", b'contact@example.invalid'),
                     self.data + b" const rightsEmail='contact@example.invalid';"):
            with self.subTest(data=data):
                self.config['approval']['artifact_sha256'] = b.digest(data)
                with self.assertRaises(ValueError):
                    b.verify_public(data, self.config['approval'])

    def test_no_contact_does_not_bypass_audio_hold(self):
        self.config['approval']['private_contact'] = None
        self.audit['tracks'][0]['artifact_publication'] = False
        self.assertTrue(self.reasons())

    def test_draft_terms(self):
        self.config['approval']['terms_version'] = 'PA-04-draft-1'
        self.assertTrue(self.reasons())

    def test_terms_version_mismatch(self):
        for data in (
            self.data.replace(b"const version='1.0'", b"const version='1.1'"),
            self.data.replace(b"const version='1.0', key='last-two.terms.accepted';", b''),
            self.data + b"const version='1.0', key='last-two.terms.accepted';",
            self.data.replace('規約バージョン：1.0'.encode(), '規約バージョン：1.1'.encode()),
            self.data + '<p>規約バージョン：1.0</p>'.encode(),
        ):
            with self.subTest(data=data):
                self.config['approval']['artifact_sha256'] = b.digest(data)
                with self.assertRaisesRegex(ValueError, 'Terms version does not match'):
                    b.verify_public(data, self.config['approval'])

    def test_privacy_notice_for_terms_1_1(self):
        data = self.data.replace(b"const version='1.0'", b"const version='1.1'").replace('規約バージョン：1.0'.encode(), '規約バージョン：1.1'.encode())
        approval = self.config['approval']
        approval['terms_version'] = '1.1'
        approval['artifact_sha256'] = b.digest(data)
        with self.assertRaisesRegex(ValueError, 'privacy/consent'):
            b.verify_public(data, approval)
        data += b' id="analyticsPrivacyNotice" id="ltPrivacyNotice" id="analyticsAllow" id="analyticsDeny" https://posthog.com/privacy'
        approval['artifact_sha256'] = b.digest(data)
        b.verify_public(data, approval)
        data += b' id="analyticsPrivacyNotice"'
        approval['artifact_sha256'] = b.digest(data)
        with self.assertRaisesRegex(ValueError, 'privacy/consent'):
            b.verify_public(data, approval)

    def test_invalid_formal_version(self):
        for version in ('draft', '1', 'TERMS-1', '1.0-invalid'):
            with self.subTest(version=version):
                self.config['approval']['terms_version'] = version
                with self.assertRaisesRegex(ValueError, 'Invalid formal terms version'):
                    b.verify_public(self.data, self.config['approval'])

    def test_changed_artifact(self):
        with self.assertRaises(ValueError):
            b.verify_public(self.data + b'changed', self.config['approval'])

    def test_preview_marker(self):
        data = self.data + b' PA-04-draft-1'
        self.config['approval']['artifact_sha256'] = b.digest(data)
        with self.assertRaises(ValueError):
            b.verify_public(data, self.config['approval'])

    def test_missing_notice(self):
        data = self.data.replace(b'ltTermsLicenses', b'')
        self.config['approval']['artifact_sha256'] = b.digest(data)
        with self.assertRaises(ValueError):
            b.verify_public(data, self.config['approval'])

    def test_output_isolation_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            p = b.write_artifact(root, 'candidate', self.data)
            self.assertEqual(p.read_bytes(), self.data)
            self.assertEqual(list(p.parent.iterdir()), [p])
            self.assertFalse((root / 'dist/pa05-public').exists())
            with self.assertRaises(ValueError):
                b.write_artifact(root, 'candidate', b'changed')
            self.assertEqual(p.read_bytes(), self.data)
            q = b.write_artifact(root, 'public', self.data)
            self.assertEqual(list(q.parent.iterdir()), [q])

    def test_current_gate(self):
        config, reasons = b.gate(ROOT)
        self.assertEqual(config['status'], 'BLOCKED')
        self.assertTrue(reasons)
        before = (ROOT / 'dist/pa05-public').exists()
        r = subprocess.run([sys.executable, str(ROOT / 'scripts/build-public.py'), 'public'], capture_output=True, text=True)
        self.assertEqual(r.returncode, 2, r.stderr)
        self.assertIn('BLOCKED:', r.stderr)
        self.assertEqual((ROOT / 'dist/pa05-public').exists(), before)


if __name__ == '__main__':
    unittest.main(verbosity=2)

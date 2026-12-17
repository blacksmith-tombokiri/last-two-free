#!/usr/bin/env python3
"""PA-05: isolated local candidate and fail-closed public artifact builder."""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
APPROVED = 'APPROVED_FOR_GAME_ARTIFACT_ONLY'
CONTACT_RE = re.compile(r'[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')
CHECKS = {'asset_rights', 'audio_rights', 'terms_and_reporting', 'browser_regression', 'pa08_artifact_review'}


def read_json(root, name):
    return json.loads((root / name).read_text(encoding='utf-8'))


def evidence(value):
    return isinstance(value, str) and bool(value.strip()) and value.strip().lower() not in {'pending', 'none', 'blocked', 'draft', 'todo'}


def blockers(config, policy, audit, inventory):
    result = []
    approval = config.get('approval') or {}
    if config.get('status') != APPROVED or config.get('scope') != 'game-artifact-only':
        result.append('Public build policy not approved')
    if config.get('candidate_profile') not in ('opus64', 'opus80', 'compat80'):
        result.append('Invalid optimized candidate profile')
    if policy.get('publication') != APPROVED:
        result.append('Asset publication not approved')
    if audit.get('status') != APPROVED:
        result.append('Audio publication not approved')
    tracks = audit.get('tracks', [])
    expected = {p for p in inventory if p.startswith('src/assets/sound/')}
    if len(expected) != 12 or len(tracks) != 12 or {t.get('path') for t in tracks} != expected:
        result.append('Audio inventory coverage mismatch')
    else:
        for t in tracks:
            ref = inventory[t['path']]
            if (t.get('sha256') != ref['sha256'] or t.get('bytes') != ref['bytes'] or
                t.get('storage') != 'private' or t.get('raw_publication') != 'hold' or
                t.get('artifact_publication') is not True or
                t.get('release_status') != 'approved_for_game_artifact' or not evidence(t.get('approval_evidence'))):
                result.append('Audio not cleared: ' + t['path'])
    for key in ('owner', 'evidence', 'terms_version'):
        if not evidence(approval.get(key)):
            result.append('Missing approval: ' + key)
    contact = approval.get('private_contact')
    if contact is not None and contact != '' and (not isinstance(contact, str) or not CONTACT_RE.fullmatch(contact)):
        result.append('Invalid optional private contact')
    if 'draft' in str(approval.get('terms_version', '')).lower():
        result.append('Draft terms cannot be released')
    if not re.fullmatch(r'[0-9a-f]{64}', str(approval.get('artifact_sha256'))):
        result.append('Missing approved artifact SHA256')
    checks = approval.get('checks') or {}
    if set(checks) != CHECKS or not all(evidence(checks.get(k)) for k in CHECKS):
        result.append('Release review evidence incomplete')
    return result


def gate(root):
    config = read_json(root, 'public-build-policy.json')
    return config, blockers(config, read_json(root, 'asset-policy.json'), read_json(root, 'audio-clearance.json'), read_json(root, 'asset-inventory.json')['files'])


def load_manager(root):
    spec = importlib.util.spec_from_file_location('lt_assets', root / 'scripts/manage-assets.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def copy_source(root, tmp, rel, manager):
    pp = PurePosixPath(rel)
    if pp.is_absolute() or '..' in pp.parts or str(pp) != rel or '\\' in rel:
        raise ValueError('Unsafe source path: ' + rel)
    src = manager.safe(root, rel)
    if not src.is_file():
        raise ValueError('Missing source: ' + rel)
    dst = tmp / rel
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dst)


def render(root):
    manager = load_manager(root)
    entries = manager.load(root)
    manager.check_directory(root, entries, 'public')
    manager.check_directory(root, entries, 'private')
    m = read_json(root, 'build-manifest.json')
    source = [m['template'], m['css'], *m.get('css_parts', []), *m['script_parts'],
              'src/ui/terms-preview.js', 'src/vendor/LICENSE-NOTICES.txt']
    if any(not p.startswith('src/') or p.startswith('src/assets/') for p in source):
        raise ValueError('Invalid source manifest')
    with tempfile.TemporaryDirectory(prefix='last-two-pa05-') as work:
        tmp = Path(work)
        for rel in dict.fromkeys([*source, 'build-manifest.json', 'scripts/build-offline.py', 'scripts/build-terms-preview.py']):
            copy_source(root, tmp, rel, manager)
        for rel, (storage, expected) in entries.items():
            src = manager.safe(root, manager.ROOTS[storage] + '/' + rel)
            data = src.read_bytes()
            manager.verify_bytes(data, expected, rel)
            dst = tmp / 'src/assets' / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(data)
        # Reuse existing deterministic builder and consent wrapper unchanged.
        subprocess.run([sys.executable, str(tmp / 'scripts/build-terms-preview.py')], cwd=tmp, check=True, stdout=subprocess.DEVNULL)
        return (tmp / 'dist/LAST-TWO-PA04-LOCAL-ONLY.html').read_bytes()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def verify_public(data, approval):
    if digest(data) != approval['artifact_sha256']:
        raise ValueError('Artifact differs from approved candidate')
    for marker in ('PA-04-draft', '公開前確認版', '出典確認中', '非公開連絡先と対応体制は公開前に確定'):
        if marker.encode() in data:
            raise ValueError('Unresolved preview marker: ' + marker)
    for marker in ('ltGatedGame', 'ltAgreeCheck', 'ltTermsLicenses', 'ltReportLink'):
        if marker.encode() not in data:
            raise ValueError('Missing required release content: ' + marker)
    # Match both the saved consent version and the version shown in the dialog.
    version = approval['terms_version']
    if not isinstance(version, str) or not re.fullmatch(r'[0-9]+(?:\.[0-9]+)+', version):
        raise ValueError('Invalid formal terms version')
    configured_version = re.findall(rb"const version='([^']*)', key='last-two\.terms\.accepted'", data)
    shown_version = re.findall('規約バージョン：'.encode('utf-8') + rb'([^<]+)</p>', data)
    if configured_version != [version.encode('ascii')] or shown_version != [version.encode('ascii')]:
        raise ValueError('Terms version does not match approved configuration')
    # Formal 1.1 includes the shared privacy notice and independently selectable consent.
    if version == '1.1':
        for marker in (b'id="analyticsPrivacyNotice"', b'id="ltPrivacyNotice"', b'id="analyticsAllow"', b'id="analyticsDeny"', b'https://posthog.com/privacy'):
            if data.count(marker) != 1:
                raise ValueError('Missing or duplicate 1.1 privacy/consent content: ' + marker.decode())
    # Bind the actual configured UI address to the approved optional contact.
    contact = approval.get('private_contact')
    if contact is not None and contact != '' and (not isinstance(contact, str) or not CONTACT_RE.fullmatch(contact)):
        raise ValueError('Invalid optional private contact')
    configured = re.findall(rb"const rightsEmail='([^']*)';", data)
    if configured != [(contact or '').encode('ascii')]:
        raise ValueError('Optional private contact does not match approved configuration')


def write_artifact(root, kind, data):
    dist = root / 'dist'
    if dist.is_symlink():
        raise ValueError('Symlink output root')
    out = dist / ('pa05-local-candidate' if kind == 'candidate' else 'pa05-public')
    if out.exists() or out.is_symlink():
        raise ValueError('Output already exists; archive it before rebuilding: ' + str(out))
    dist.mkdir(exist_ok=True)
    temp = Path(tempfile.mkdtemp(prefix='.pa05-', dir=dist))
    try:
        (temp / 'index.html').write_bytes(data)
        temp.rename(out)
    finally:
        if temp.exists():
            shutil.rmtree(temp)
    return out / 'index.html'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=('check', 'candidate', 'public'))
    mode = parser.parse_args().mode
    config, reasons = gate(ROOT)
    if mode != 'candidate' and reasons:
        for reason in reasons:
            print('BLOCKED:', reason, file=sys.stderr)
        return 2
    if mode == 'check':
        print('Approval records PASS; artifact verification still required')
        return 0
    if mode == 'public':
        spec = importlib.util.spec_from_file_location('pa08_release', ROOT / 'scripts/validate-release.py')
        validator = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(validator)
        data, _ = validator.validate_candidate(ROOT, config['candidate_profile'])
        verify_public(data, config['approval'])
    else:
        data = render(ROOT)
    path = write_artifact(ROOT, mode, data)
    print('LOCAL ONLY' if mode == 'candidate' else 'APPROVED ARTIFACT; NOT DEPLOYED', path, len(data), 'bytes SHA256=' + digest(data))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        print('Build FAILED:', exc, file=sys.stderr)
        sys.exit(1)

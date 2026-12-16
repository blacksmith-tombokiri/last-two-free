#!/usr/bin/env python3
"""PA-06 local candidate only. Transcode BGM; preserve all SE and original assets."""
import argparse
import array
import base64
import hashlib
import importlib.util
import json
import math
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PROFILES = ('opus64', 'opus80', 'compat80')
BGM_GAIN_DB = -5.0
TRUE_PEAK_LIMIT_DBTP = -1.0
BGM = {'opening.ogg', 'katana.mp3', 'musmus-051.ogg', 'routine.mp3', 'final.mp3'}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_json(root, name):
    return json.loads((root / name).read_text(encoding='utf-8'))


def probe(path):
    return json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_streams', '-show_format', '-of', 'json', str(path)]))


def tags(info):
    return {k.upper(): v for obj in (info['format'], info['streams'][0]) for k, v in obj.get('tags', {}).items()}


def loop_tags(info, rate):
    t = tags(info)
    old = int(info['streams'][0]['sample_rate'])
    values = {k: round(int(t[k]) * rate / old) for k in ('LOOPSTART', 'LOOPEND', 'LOOPLENGTH') if k in t}
    if 'LOOPSTART' in values and 'LOOPEND' in values and 'LOOPLENGTH' in values:
        values['LOOPLENGTH'] = values['LOOPEND'] - values['LOOPSTART']
    return values


def encode(src, out, profile):
    if profile not in PROFILES:
        raise ValueError('Unknown profile')
    info = probe(src)
    rate = 48000 if profile.startswith('opus') else 44100
    args = ['-c:a', 'libopus', '-b:a', profile[4:]+'k', '-vbr', 'constrained', '-application', 'audio', '-compression_level', '10'] if profile.startswith('opus') else (['-c:a', 'libmp3lame', '-b:a', '80k'] if src.suffix == '.mp3' else ['-c:a', 'libvorbis', '-q:a', '1'])
    metadata = []
    loops = loop_tags(info, rate)
    # Preserve source credit/license tags and rescale sample-based loop metadata.
    for k, v in tags(info).items():
        if k not in ('ENCODER', 'ENCODED_BY', 'LOOPSTART', 'LOOPEND', 'LOOPLENGTH'):
            metadata += ['-metadata', f'{k}={v}']
    for k, v in loops.items():
        metadata += ['-metadata', f'{k}={v}']
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(src), '-map', '0:a:0', '-map_metadata', '-1', '-vn', '-af', f'volume={BGM_GAIN_DB}dB', '-ac', '2', '-ar', str(rate), *args, *metadata, '-fflags', '+bitexact', '-flags:a', '+bitexact', str(out)], check=True)
    result = probe(out)
    t = tags(result)
    if any(t.get(k) != str(v) for k, v in loops.items()):
        raise ValueError('Loop tags changed: ' + src.name)
    for k in ('TITLE', 'ARTIST', 'COPYRIGHT', 'LICENSE', 'CONTACT', 'COMMENT'):
        if k in tags(info) and t.get(k) != tags(info)[k]:
            raise ValueError('Credit tag changed: ' + k)
    return result, loops


def decoded_stats(path):
    raw = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-af', 'asetpts=N/SR/TB', '-ac', '2', '-ar', '48000', '-f', 'f32le', '-'])
    a = array.array('f'); a.frombytes(raw)
    if sys.byteorder != 'little':
        a.byteswap()
    if not a or len(a) % 2:
        raise ValueError('Empty or invalid decode')
    rms = math.sqrt(math.fsum(x*x for x in a)/len(a))
    return {'frames_at_48k': len(a)//2, 'rms_dbfs': 20*math.log10(max(rms, 1e-20)), 'peak': max(map(abs, a))}


def true_peak_dbtp(path):
    result = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-i', str(path), '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], check=True, capture_output=True, text=True)
    matches = re.findall(r'True peak:\s*Peak:\s*([-+]?\d+(?:\.\d+)?) dBFS', result.stderr)
    if not matches:
        raise ValueError('Missing finite true peak measurement')
    return float(matches[-1])


def validate_peak(peak, true_peak, gain):
    if not all(isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) for x in (peak, true_peak, gain)):
        raise ValueError('Missing or invalid audio peak evidence')
    if not 0 < peak <= 1.0 or true_peak > TRUE_PEAK_LIMIT_DBTP or abs(gain - BGM_GAIN_DB) > 0.75:
        raise ValueError('Audio peak/gain safety guard failed')


def validate_peak_report(report):
    if report.get('bgm_gain_db') != BGM_GAIN_DB or report.get('true_peak_limit_dbtp') != TRUE_PEAK_LIMIT_DBTP:
        raise ValueError('PA-08.6 audio safety evidence missing; regenerate candidate')
    for track in report['tracks']:
        validate_peak(track.get('derived_decode', {}).get('peak'), track.get('derived_true_peak_dbtp'), track.get('rms_delta_db'))


RAW_MIX_BOUND = b'const LT_AUDIO_BGM_BOUND=1.40;'


def mix_bound_marker(tracks):
    # 0.02 linear headroom on rounded measured true peak; also cover sample peak.
    if len(tracks) != 5:
        raise ValueError('Incomplete BGM mix evidence')
    for t in tracks:
        validate_peak(t['derived_decode']['peak'], t['derived_true_peak_dbtp'], t['rms_delta_db'])
    peak = max(max(t['derived_decode']['peak'], 10 ** (t['derived_true_peak_dbtp']/20)) for t in tracks)
    bound = max(0.81, math.ceil((peak + 0.02)*100)/100)
    return f'const LT_AUDIO_BGM_BOUND={bound:.2f};'.encode('ascii')


def replace_mix_bound(data, old, new):
    if data.count(old) != 1 or (old != new and new in data):
        raise ValueError('Missing or duplicate audio mix bound')
    return data.replace(old, new, 1)


def replace_payload(html, old, new, old_prefix, new_prefix):
    a = old_prefix.encode() + base64.b64encode(old)
    b = new_prefix.encode() + base64.b64encode(new)
    if html.count(a) != 1:
        raise ValueError('Original audio payload missing or duplicated')
    return html.replace(a, b, 1)


def output_dir(root, profile):
    if profile not in PROFILES:
        raise ValueError('Unknown profile')
    dist = root / 'dist'
    if dist.is_symlink():
        raise ValueError('Symlink output root')
    out = dist / ('pa06-local-' + profile)
    if out.exists() or out.is_symlink():
        raise ValueError('Output already exists: ' + str(out))
    return out


def build(root, profile):
    out = output_dir(root, profile)
    spec = importlib.util.spec_from_file_location('pa05', root/'scripts/build-public.py')
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    html = module.render(root)
    original_html = sha(html); old_size = len(html)
    manifest = read_json(root, 'build-manifest.json')
    inv = read_json(root, 'asset-inventory.json')['files']
    entries = [a for a in manifest['assets'].values() if Path(a['path']).name in BGM and a['path'].startswith('src/assets/sound/rotation/')]
    if len(entries) != 5 or {Path(a['path']).name for a in entries} != BGM:
        raise ValueError('BGM manifest mismatch')
    original_audio = sum(e['bytes'] for p, e in inv.items() if p.startswith('src/assets/sound/'))
    rows = []
    with tempfile.TemporaryDirectory(prefix='lt-pa06-private-') as tmp:
        for a in entries:
            rel = a['path']; src = root/'assets/private'/rel.removeprefix('src/assets/')
            original = src.read_bytes(); e = inv[rel]
            if sha(original) != e['sha256'] or len(original) != e['bytes']:
                raise ValueError('Original changed: ' + rel)
            suffix = '.ogg' if profile.startswith('opus') else src.suffix
            dst = Path(tmp)/(src.stem + suffix)
            # Encode the exact bytes that were verified, not a mutable source path.
            source_copy = Path(tmp)/('original-' + src.name); source_copy.write_bytes(original)
            info, loops = encode(source_copy, dst, profile)
            derived = dst.read_bytes(); before = decoded_stats(source_copy); after = decoded_stats(dst)
            delta = after['frames_at_48k'] - before['frames_at_48k']
            gain = after['rms_dbfs'] - before['rms_dbfs']
            true_peak = true_peak_dbtp(dst)
            validate_peak(after['peak'], true_peak, gain)
            if len(derived) >= len(original) or abs(delta) > 480:
                raise ValueError('Audio size/timing/level guard failed: ' + rel)
            prefix = 'data:audio/ogg;base64,' if suffix == '.ogg' else 'data:audio/mpeg;base64,'
            html = replace_payload(html, original, derived, a['prefix'], prefix)
            rows.append({'path': rel, 'original_sha256': sha(original), 'derived_sha256': sha(derived), 'original_bytes': len(original), 'derived_bytes': len(derived), 'codec': info['streams'][0]['codec_name'], 'sample_rate': int(info['streams'][0]['sample_rate']), 'channels': info['streams'][0]['channels'], 'loop_tags': loops, 'original_decode': before, 'derived_decode': after, 'duration_delta_ms': delta/48, 'rms_delta_db': gain, 'derived_true_peak_dbtp': true_peak})
    html = replace_mix_bound(html, RAW_MIX_BOUND, mix_bound_marker(rows))
    # Verify original SE payloads were not changed.
    for a in manifest['assets'].values():
        rel = a['path']
        if rel.startswith('src/assets/sound/') and Path(rel).name not in BGM:
            raw = (root/'assets/private'/rel.removeprefix('src/assets/')).read_bytes()
            if sha(raw) != inv[rel]['sha256'] or html.count(a['prefix'].encode()+base64.b64encode(raw)) != 1:
                raise ValueError('SE changed: ' + rel)
    report = {'status': 'LOCAL_ONLY_BLOCKED', 'profile': profile, 'bgm_gain_db': BGM_GAIN_DB, 'true_peak_limit_dbtp': TRUE_PEAK_LIMIT_DBTP, 'ffmpeg': subprocess.check_output(['ffmpeg','-version'], text=True).splitlines()[0], 'original_html_sha256': original_html, 'html_sha256': sha(html), 'original_html_bytes': old_size, 'html_bytes': len(html), 'original_audio_bytes': original_audio, 'audio_bytes': original_audio-sum(x['original_bytes']-x['derived_bytes'] for x in rows), 'unchanged_se': 7, 'tracks': rows}
    out.parent.mkdir(exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix='.pa06-', dir=out.parent))
    try:
        (stage/'index.html').write_bytes(html)
        (stage/'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
        stage.rename(out)
    finally:
        if stage.exists():
            shutil.rmtree(stage)
    print('LOCAL ONLY; publication BLOCKED:', out, len(html), 'bytes SHA256='+report['html_sha256'])
    return report


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--profile', choices=PROFILES, default='opus64')
    a = p.parse_args()
    build(ROOT, a.profile)


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as exc:
        sys.exit('PA-06 FAILED: ' + str(exc))

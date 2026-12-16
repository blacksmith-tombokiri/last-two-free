#!/usr/bin/env python3
"""PA-07 local-only visual optimization; keep all original assets unchanged."""
import argparse
import base64
import hashlib
import html
import importlib.util
import io
import json
from pathlib import Path
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
FONT_NAMES = {'biz-udpgothic-regular.woff2', 'biz-udpgothic-bold.woff2'}
RANGES = ((0x20,0x7e),(0xa0,0x24f),(0x2000,0x206f),(0x3000,0x30ff),(0x31f0,0x31ff),(0xff00,0xffef))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def load(root, name):
    spec = importlib.util.spec_from_file_location('lt_visual_'+name.replace('-','_'), root/'scripts'/f'{name}.py')
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod


def collect_chars(text):
    text = html.unescape(text)
    chars = set(map(ord, text))
    for a,b in RANGES:
        chars.update(range(a,b+1))
    for token in re.findall(r'\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})',text):
        c = int(token[0] or token[1],16)
        if c <= 0x10ffff:
            chars.add(c)
    return {c for c in chars if not 0xd800 <= c <= 0xdfff}


def source_chars(root, manifest):
    paths = [manifest['template'], manifest['css'], *manifest.get('css_parts', []), *manifest['script_parts'], 'src/ui/terms-preview.js', 'src/vendor/LICENSE-NOTICES.txt', 'assets/public/fonts/LICENSE.txt']
    return collect_chars('\n'.join((root/p).read_text(encoding='utf-8') for p in paths) + '\n書体：BIZ UDPゴシック由来の軽量書体。未収録文字は端末の書体で表示します。')


def font_subset(data, chars, weight):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    original = TTFont(io.BytesIO(data))
    f = TTFont(io.BytesIO(data))
    cmap = original.getBestCmap()
    wanted = set(cmap) & chars
    options = subset.Options(); options.name_IDs = ['*']; options.name_legacy = True; options.name_languages = ['*']; options.layout_features = ['*']
    sub = subset.Subsetter(options=options); sub.populate(unicodes=wanted); sub.subset(f)
    # Derived family uses a distinct internal name; retain copyright and OFL names/URLs.
    family = 'LAST-TWO UI Subset'
    names = {1:family, 2:weight, 3:family+' '+weight+' PA07', 4:family+' '+weight, 6:'LASTTWO-UI-Subset-'+weight,16:family,17:weight,21:family,22:weight}
    for record in f['name'].names:
        if record.nameID in names:
            record.string = names[record.nameID]
    f.recalcTimestamp = False
    out = io.BytesIO(); f.save(out); derived = out.getvalue()
    check = TTFont(io.BytesIO(derived)); new = check.getBestCmap()
    if not wanted <= new.keys() or len(derived) >= len(data):
        raise ValueError('Font coverage or size check failed')
    for i in (0,13,14):
        if original['name'].getDebugName(i) != check['name'].getDebugName(i):
            raise ValueError('Font copyright/license changed')
    old_gs, new_gs = original.getGlyphSet(), check.getGlyphSet()
    for cp in wanted:
        old, after = old_gs[cmap[cp]], new_gs[new[cp]]
        p, q = DecomposingRecordingPen(old_gs), DecomposingRecordingPen(new_gs)
        old.draw(p); after.draw(q)
        if p.value != q.value or old.width != after.width or original['hmtx'][cmap[cp]] != check['hmtx'][new[cp]]:
            raise ValueError('Glyph outline or advance changed: U+%04X' % cp)
    return derived, {'original_cmap':len(cmap),'derived_cmap':len(new),'verified_glyphs':len(wanted),'missing_requested':len(chars-set(cmap))}


def compact_svg(data):
    # Reject text layouts / xml:space rather than assume whitespace is insignificant.
    import xml.etree.ElementTree as ET
    if re.search(rb'<!DOCTYPE|<!ENTITY', data, re.I):
        raise ValueError('SVG DTD/entities prohibited')
    root = ET.fromstring(data)
    if any(n.tag.rsplit('}',1)[-1] in ('text','tspan','textPath','foreignObject','script','style') or '{http://www.w3.org/XML/1998/namespace}space' in n.attrib for n in root.iter()):
        raise ValueError('SVG whitespace-sensitive content')
    # Only whitespace between markup; retain attributes, paths, comments, metadata and nonblank text.
    result = re.sub(rb'>[ \t\r\n]+<', b'><', data)
    def structure(n):
        return (n.tag, n.attrib, n.text if (n.text or '').strip() else None, n.tail if (n.tail or '').strip() else None, tuple(map(structure,n)))
    if structure(root) != structure(ET.fromstring(result)):
        raise ValueError('SVG structure changed')
    return result


def verified_candidate(root, profile, pa05, inventory, manifest):
    directory = root/'dist'/('pa06-local-'+profile)
    data = (directory/'index.html').read_bytes(); report = read_json(directory/'report.json')
    if report.get('status')!='LOCAL_ONLY_BLOCKED' or report.get('profile')!=profile or sha(data)!=report.get('html_sha256') or len(data)!=report.get('html_bytes'):
        raise ValueError('PA-06 candidate/report mismatch')
    audio = load(root,'optimize-audio')
    audio.validate_peak_report(report)
    entries = {a['path']:a for a in manifest['assets'].values() if a['path'].startswith('src/assets/sound/rotation/') and Path(a['path']).name in audio.BGM}
    tracks = report['tracks']
    if len(tracks)!=5 or {t['path'] for t in tracks}!=set(entries):
        raise ValueError('PA-06 BGM coverage mismatch')
    found = {}
    for match in re.finditer(rb'data:audio/(?:ogg|mpeg);base64,[A-Za-z0-9+/]+={0,2}', data):
        payload = match.group(); raw = base64.b64decode(payload.split(b',',1)[1],validate=True)
        found.setdefault(sha(raw),[]).append(payload)
    restored = data
    for t in tracks:
        p=t['path']; e=inventory[p]; raw=(root/'assets/private'/p.removeprefix('src/assets/')).read_bytes()
        hits=found.get(t['derived_sha256'],[])
        if t['original_sha256']!=e['sha256'] or sha(raw)!=e['sha256'] or len(hits)!=1 or len(base64.b64decode(hits[0].split(b',',1)[1]))!=t['derived_bytes']:
            raise ValueError('PA-06 audio evidence mismatch: '+p)
        restored=restored.replace(hits[0],entries[p]['prefix'].encode()+base64.b64encode(raw),1)
    restored=audio.replace_mix_bound(restored,audio.mix_bound_marker(tracks),audio.RAW_MIX_BOUND)
    baseline=pa05.render(root)
    if restored!=baseline or sha(baseline)!=report['original_html_sha256']:
        raise ValueError('PA-06 candidate differs beyond approved BGM replacements')
    return data, report


def output_dir(root, profile):
    if profile not in ('opus64','opus80','compat80'):
        raise ValueError('Invalid profile')
    dist=root/'dist'; out=dist/('pa07-local-'+profile)
    if dist.is_symlink() or out.exists() or out.is_symlink():
        raise ValueError('Unsafe or existing output: '+str(out))
    return out


def build(root, profile):
    out=output_dir(root,profile)
    pa05=load(root,'build-public'); audio=load(root,'optimize-audio')
    m=read_json(root/'build-manifest.json'); inv=read_json(root/'asset-inventory.json')['files']
    data, prior=verified_candidate(root,profile,pa05,inv,m); original=data
    chars=source_chars(root,m); rows=[]; replaced=[]
    for a in m['assets'].values():
        p=a['path']; name=Path(p).name
        if name not in FONT_NAMES and not (p.startswith('src/assets/tiles/') and p.endswith('.svg')):
            continue
        old=(root/'assets/public'/p.removeprefix('src/assets/')).read_bytes()
        if sha(old)!=inv[p]['sha256'] or len(old)!=inv[p]['bytes']:
            raise ValueError('Original changed: '+p)
        if name in FONT_NAMES:
            new, extra=font_subset(old,chars,'Bold' if 'bold' in name else 'Regular')
        else:
            new, extra=compact_svg(old),{}
        if len(new)>=len(old):
            raise ValueError('Not reduced: '+p)
        data=audio.replace_payload(data,old,new,a['prefix'],a['prefix'])
        rows.append({'path':p,'original_bytes':len(old),'derived_bytes':len(new),'original_sha256':sha(old),'derived_sha256':sha(new),**extra})
        replaced.append((old,new,a['prefix']))
    if len(rows)!=42:
        raise ValueError('Visual asset coverage mismatch')
    # Add an honest notice without changing gameplay or the font fallback stack.
    old_notice='書体：BIZ UDPゴシック（SIL OFL 1.1）。'.encode()
    new_notice='書体：BIZ UDPゴシック由来の軽量書体（SIL OFL 1.1）。未収録文字は端末の書体で表示します。'.encode()
    if data.count(old_notice)!=1:
        raise ValueError('Font credit anchor missing')
    data=data.replace(old_notice,new_notice,1)
    restored=data.replace(new_notice,old_notice,1)
    for old,new,prefix in replaced:
        restored=audio.replace_payload(restored,new,old,prefix,prefix)
    if restored!=original:
        raise ValueError('Unexpected change outside visual assets and credit')
    from fontTools import __version__ as ft_version
    report={'status':'LOCAL_ONLY_BLOCKED','profile':profile,'fonttools':ft_version,'source_html_sha256':sha(original),'html_sha256':sha(data),'source_html_bytes':len(original),'html_bytes':len(data),'audio_unchanged':True,'background_unchanged':True,'assets':rows}
    out.parent.mkdir(exist_ok=True)
    stage=Path(tempfile.mkdtemp(prefix='.pa07-',dir=out.parent))
    try:
        (stage/'index.html').write_bytes(data)
        (stage/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        stage.rename(out)
    finally:
        if stage.exists():shutil.rmtree(stage)
    print('LOCAL ONLY; publication BLOCKED:',out,len(data),'bytes SHA256='+report['html_sha256'])
    return report


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--profile',choices=('opus64','opus80','compat80'),default='opus64');a=p.parse_args()
    build(ROOT,a.profile)

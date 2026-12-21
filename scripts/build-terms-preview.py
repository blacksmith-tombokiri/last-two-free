#!/usr/bin/env python3
"""Local-only PA-04 candidate; does not authorize release or modify legacy build."""
import importlib.util
from html import escape
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('legacy', ROOT/'scripts/build-offline.py')
legacy=importlib.util.module_from_spec(spec);spec.loader.exec_module(legacy)
_,html=legacy.build(public=True)
# Correct stale legacy credit text only in the terms-gated candidate; offline baseline stays unchanged.
old_credit='牌音：みんなの創作支援サイトＴスタ（tnosite.com）／和了音：提供音源（出典確認中）'.encode()
new_credit='基本効果音（和了音を含む）：みんなの創作支援サイトＴスタ（tnosite.com）。素材の詳細は利用規約・クレジットを参照。'.encode()
old_bgm='ボイス・BGMは未実装です。'.encode()
if html.count(old_credit)!=2 or html.count(old_bgm)!=1:raise SystemExit('Unexpected legacy credit anchors')
html=html.replace(old_credit,new_credit).replace(old_bgm,'ROTATION MATCHのBGM・演出音の出典は利用規約・クレジットを参照。'.encode(),1)
start=html.index(b'<footer>');end=html.index(b'</footer>',start)
html=html[:start]+'<footer>LAST-TWO FREE<br>© 2026 blacksmith-tombokiri. All Rights Reserved.<br>'.encode()+html[end:]
# Replace only the original gameplay script opening. License comments and CSP stay intact.
old=b'<script>'; new=b'<script type="text/plain" id="ltGatedGame">'
if html.count(old)!=1 or html.count(b'</body></html>')!=1:raise SystemExit('Unexpected legacy template')
js=(ROOT/'src/ui/terms-preview.js').read_bytes()
if b'</script' in js.lower():raise SystemExit('Unsafe preview script')
licenses='\n\n'.join((ROOT/p).read_text(encoding='utf-8') for p in ('src/assets/fonts/LICENSE.txt','src/vendor/LICENSE-NOTICES.txt'))
notice=('<pre hidden id="ltTermsLicenses">'+escape(licenses)+'</pre>').encode('utf-8')
html=html.replace(old,new,1).replace(b'</body></html>',notice+b'<script>'+js+b'</script></body></html>',1)
out=ROOT/'dist/LAST-TWO-PA04-LOCAL-ONLY.html';out.parent.mkdir(exist_ok=True);out.write_bytes(html)
print('LOCAL ONLY:',out,len(html),'bytes; publication BLOCKED')

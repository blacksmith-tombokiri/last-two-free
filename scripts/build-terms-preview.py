#!/usr/bin/env python3
"""Local-only PA-04 candidate; does not authorize release or modify legacy build."""
import importlib.util
from html import escape
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('legacy', ROOT/'scripts/build-offline.py')
legacy=importlib.util.module_from_spec(spec);spec.loader.exec_module(legacy)
_,html=legacy.build()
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

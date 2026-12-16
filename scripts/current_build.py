from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
def current_html():
    target=ROOT/json.loads((ROOT/'build-manifest.json').read_text(encoding='utf-8'))['output']
    if not target.is_file():raise SystemExit(f'Current build missing: {target}. Run python scripts/build-offline.py first.')
    return target

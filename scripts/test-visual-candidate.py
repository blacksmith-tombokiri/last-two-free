#!/usr/bin/env python3
"""Optional PA-07 actual-candidate browser verification, never publishes."""
import base64, hashlib, json, os, re, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
profile=sys.argv[1] if len(sys.argv)>1 else 'opus64'
if profile not in ('opus64','opus80','compat80'):raise SystemExit('Invalid profile')
dir=ROOT/'dist'/('pa07-local-'+profile)
raw=(dir/'index.html').read_bytes(); report=json.loads((dir/'report.json').read_text())
assert hashlib.sha256(raw).hexdigest()==report['html_sha256']
html=raw.decode()
def payload(data, prefix):return prefix+base64.b64encode(data).decode('ascii')
with sync_playwright() as w:
    opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    browser=w.chromium.launch(**opts)
    page=browser.new_page(viewport={'width':1280,'height':900});page.set_default_timeout(20000)
    pairs=[]
    for a in report['assets']:
        if '/tiles/' not in a['path']:continue
        original=(ROOT/'assets/public'/a['path'].removeprefix('src/assets/')).read_bytes()
        candidates=[]
        for m in re.finditer(r'data:image/svg\+xml;base64,[A-Za-z0-9+/]+={0,2}', html):
            uri=m.group(); data=base64.b64decode(uri.split(',',1)[1]);
            if hashlib.sha256(data).hexdigest()==a['derived_sha256']:candidates.append(uri)
        assert len(candidates)==1,a['path']
        pairs.append([a['path'],payload(original,'data:image/svg+xml;base64,'),candidates[0]])
    assert len(pairs)==40
    result=page.evaluate('''async pairs=>{const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src});const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});let n=0;for(const [name,old,newer] of pairs){const [a,b]=await Promise.all([load(old),load(newer)]);for(const [w,h] of [[60,80],[300,400]]){canvas.width=w;canvas.height=h;ctx.clearRect(0,0,w,h);ctx.drawImage(a,0,0,w,h);const x=ctx.getImageData(0,0,w,h).data;ctx.clearRect(0,0,w,h);ctx.drawImage(b,0,0,w,h);const y=ctx.getImageData(0,0,w,h).data;for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error(name+' '+w+'x'+h+' pixel mismatch');n++}}return n}''',pairs)
    assert result==80
    print('SVG: 40 images / 80 raster comparisons pixel identical')
    page.evaluate("Object.defineProperty(window,'localStorage',{value:{map:{},getItem(k){return this.map[k]??null},setItem(k,v){this.map[k]=String(v)},removeItem(k){delete this.map[k]}}})")
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(html,wait_until='domcontentloaded',timeout=30000);page.wait_for_selector('#ltTerms[open]')
    assert not page.evaluate('document.documentElement.dataset.ltTermsStarted')
    faces=page.evaluate('''async()=>{await document.fonts.load('400 20px "LT BIZ UDPGothic"','東南西北白發中対局開始');await document.fonts.load('700 20px "LT BIZ UDPGothic"','東南西北白發中対局開始');return [...document.fonts].filter(f=>f.family.includes('LT BIZ UDPGothic')).map(f=>({weight:f.weight,status:f.status}))}''')
    assert len(faces)==2 and all(f['status']=='loaded' for f in faces),faces
    page.check('#ltAgreeCheck');page.click('#ltAgree');page.wait_for_selector('html[data-lt-terms-started="1"]');assert page.evaluate('typeof api')=='function'
    assert not errors,errors
    page.click('.header-actions [data-lt-terms]');assert page.locator('#ltTerms').evaluate('(d)=>d.open')
    assert '未収録文字は端末の書体で表示します。' in page.locator('#ltTerms').text_content()
    assert 'SIL OPEN FONT LICENSE' in page.locator('#ltLicenseText').text_content()
    page.click('#ltTermsClose');assert not errors,errors
    print('Font regular/bold load, terms gate, game startup, reopening, fallback notice and OFL PASS')
    browser.close()

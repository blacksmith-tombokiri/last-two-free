#!/usr/bin/env python3
"""PA-08.4 local candidate: real Chromium playback/loop checks and viewport smoke."""
import argparse
import hashlib
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--profile', choices=('opus64', 'opus80', 'compat80'), default='opus64')
    args = p.parse_args()
    path = ROOT/'dist'/('pa07-local-'+args.profile)
    raw = (path/'index.html').read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    assert sha == json.loads((path/'report.json').read_text())['html_sha256']
    results = {}; errors = []
    with sync_playwright() as w:
        opts = {'args':['--no-sandbox','--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_PATH'): opts['executable_path'] = os.environ['CHROMIUM_PATH']
        browser = w.chromium.launch(**opts)
        def open_page(viewport, storage=None):
            page = browser.new_page(viewport=viewport, offline=True)
            page.set_default_timeout(10000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            # Instrument actual media elements for near-end seek; no changes to the candidate.
            page.evaluate('''saved=>{Object.defineProperty(window,'localStorage',{value:{map:saved||{},getItem(k){return this.map[k]??null},setItem(k,v){this.map[k]=String(v)},removeItem(k){delete this.map[k]}}});window.ltTestMedia=[];window.Audio=new Proxy(Audio,{construct(t,a){const m=Reflect.construct(t,a);window.ltTestMedia.push(m);return m}})}''', storage)
            page.set_content(raw.decode(), wait_until='domcontentloaded', timeout=30000)
            return page
        page = open_page({'width':1280,'height':900})
        page.wait_for_selector('#ltTerms[open]')
        assert page.locator('#ltReportLink').is_visible() and page.locator('#ltPrivateReportBox').is_hidden()
        assert not page.evaluate('document.documentElement.dataset.ltTermsStarted')
        page.keyboard.press('Escape'); page.click('#ltDecline')
        assert page.locator('#ltTerms').evaluate('(d)=>d.open') and not page.evaluate('document.documentElement.dataset.ltTermsStarted')
        page.check('#ltAgreeCheck'); page.click('#ltAgree')
        page.wait_for_selector('html[data-lt-terms-started="1"]')
        assert page.evaluate('typeof api')=='function'
        results['audio'] = page.evaluate('''async()=>{const sleep=ms=>new Promise(r=>setTimeout(r,ms));const wait=async(f,msg)=>{for(let i=0;i<200;i++){if(f())return;await sleep(25)}throw Error(msg)};const rows=[];LTRotationBGM.configure(true,40);for(const key of ['opening','katana','musmus','routine','final']){LTRotationBGM.select(key);await wait(()=>{const s=LTRotationBGM.status;return s.loaded===key&&!s.paused&&s.currentTime>0&&s.duration>0},key+' playback');const m=window.ltTestMedia.find(x=>x.loop&&x.src.startsWith('data:audio/')&&x.duration===LTRotationBGM.status.duration);if(!m)throw Error('media missing');const dur=m.duration;m.currentTime=dur-0.25;await wait(()=>!m.seeking&&m.currentTime>dur-0.4,key+' seek');await wait(()=>m.currentTime<2&&!m.paused,key+' loop');rows.push({key,duration:dur,loop:true,volume:m.volume})}LTRotationBGM.configure(false,40);if(LTRotationBGM.status.loaded!==null)throw Error('mute');LTSE.configure(true,60);for(const key of ['draw','discard','riichi','call','win','rmDrumroll','rmCymbal']){const s=await LTSE.play(key,{gesture:true,exclusive:true,loop:key==='rmDrumroll'});if(!s.ok)throw Error(key+':'+JSON.stringify(s));rows.push(s)}LTSE.stopAll();return rows}''')
        saved = page.evaluate('localStorage.map')
        page.close()
        restarted = open_page({'width':1280,'height':900}, saved)
        assert restarted.evaluate('document.documentElement.dataset.ltTermsStarted')=='1'
        assert not restarted.locator('#ltTerms').evaluate('(d)=>d.open')
        restarted.close(); results['mock_restart'] = True
        for width,height in [(390,844),(360,800),(844,390)]:
            page = open_page({'width':width,'height':height})
            page.wait_for_selector('#ltTerms[open]')
            rect = page.locator('#ltTerms').bounding_box()
            assert rect and rect['x']>=-1 and rect['x']+rect['width']<=width+1 and rect['y']>=-1 and rect['y']+rect['height']<=height+1, (width,height,rect)
            page.check('#ltAgreeCheck');page.click('#ltAgree');page.wait_for_selector('html[data-lt-terms-started="1"]')
            assert page.evaluate('typeof api')=='function'
            results[f'viewport_{width}x{height}'] = {'dialog_inside_viewport':True,'startup':True}
            page.close()
        assert not errors, errors
        browser.close()
    print(json.dumps({'sha256':sha,'browser':'Chromium','storage':'mock','results':results,'page_errors':errors},ensure_ascii=False,indent=2))

if __name__ == '__main__': main()

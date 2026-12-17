#!/usr/bin/env python3
"""In-memory Chromium tests; real file/origin persistence is a separate test."""
import os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
subprocess.run([sys.executable,str(ROOT/'scripts/build-terms-preview.py')],check=True)
html=(ROOT/'dist/LAST-TWO-PA04-LOCAL-ONLY.html').read_text(encoding='utf-8')
js=(ROOT/'src/ui/terms-preview.js').read_text(encoding='utf-8')
fixture='<header><div class="header-actions"></div></header><footer></footer><main></main><dialog id="optionsDialog"></dialog><script type="text/plain" id="ltGatedGame">window.gameStarted=true;</script><pre hidden id="ltTermsLicenses">MIT License / SIL OPEN FONT LICENSE</pre><script>'+js+'</script>'
with sync_playwright() as w:
    opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
    b=w.chromium.launch(**opts)
    page=b.new_page();page.set_default_timeout(12000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.evaluate("Object.defineProperty(window,'localStorage',{value:{map:{},getItem(k){return this.map[k]??null},setItem(k,v){this.map[k]=String(v)},removeItem(k){delete this.map[k]}}})")
    page.set_content(html,wait_until='domcontentloaded',timeout=30000)
    page.wait_for_selector('#ltTerms[open]');assert '規約バージョン：1.1' in page.locator('#ltTerms').text_content();assert page.locator('#ltTerms h3').filter(has_text='第5条').count()==1;assert page.locator('#ltTerms li').count()==5;assert 'PostHog, Inc.' in page.locator('#ltPrivacyNotice').text_content();assert '公開前確認版' not in html;assert page.locator('#ltPrivateReportBox').is_hidden();assert page.locator('#ltPrivateReportPending').count()==0;assert page.locator('#ltPrivateReportLink').get_attribute('href') is None;assert '出典確認中' not in html and 'ボイス・BGMは未実装' not in html;assert page.locator('#ltAgree').is_disabled();assert not page.evaluate('document.documentElement.dataset.ltTermsStarted')
    page.keyboard.press('Escape');assert page.locator('#ltTerms').evaluate('(d)=>d.open')
    page.click('#ltDecline');assert not page.evaluate('document.documentElement.dataset.ltTermsStarted')
    page.check('#ltAgreeCheck');page.click('#ltAgree');page.wait_for_selector('html[data-lt-terms-started="1"]');assert page.evaluate('typeof api')=='function'
    page.click('.header-actions [data-lt-terms]');assert page.locator('#ltTerms').evaluate('(d)=>d.open')
    assert 'MIT License' in page.locator('#ltLicenseText').text_content() and 'SIL OPEN FONT LICENSE' in page.locator('#ltLicenseText').text_content()
    assert page.locator('#ltReportLink').get_attribute('href').startswith('https://github.com/blacksmith-tombokiri/last-two-free/issues/new')
    page.click('#ltTermsClose');assert page.evaluate("localStorage.getItem('last-two.terms.accepted')")=='1.1';assert not errors,errors
    print('Full HTML: gate, decline, Escape, startup, reopening, notices, report, saved version PASS');page.close()
    for mode,stored,expected in [('same','1.1',True),('prior-formal','1.0',False),('old','PA-04-draft-1',False),('previous','PA-08.5-draft-2',False),('blocked',None,False)]:
        p=b.new_page();p.set_default_timeout(6000)
        if mode=='blocked':p.evaluate("Object.defineProperty(window,'localStorage',{get(){throw Error('blocked')}})")
        else:p.evaluate('(v)=>Object.defineProperty(window,"localStorage",{value:{getItem(){return v},setItem(){}}})',stored)
        p.set_content(fixture);assert bool(p.evaluate('window.gameStarted'))==expected
        if not expected:
            assert p.locator('#ltTerms').evaluate('(d)=>d.open');p.check('#ltAgreeCheck');p.click('#ltAgree');assert p.evaluate('window.gameStarted')
            if mode=='blocked':assert '今回の起動中のみ' in p.locator('#ltTermsStatus').text_content()
        print(mode,'PASS');p.close()
    # Synthetic address only: validate generated link without sending or opening mail.
    p=b.new_page();p.evaluate("Object.defineProperty(window,'localStorage',{value:{getItem(){return null},setItem(){}}})")
    p.set_content(fixture.replace("const rightsEmail='';", "const rightsEmail='rights@example.invalid';"));assert p.locator('#ltPrivateReportBox').is_visible();assert p.locator('#ltPrivateReportPending').count()==0;assert p.locator('#ltPrivateReportLink').get_attribute('href').startswith('mailto:rights@example.invalid?subject=');print('Configured contact fixture PASS (not sent)');p.close()
    b.close()

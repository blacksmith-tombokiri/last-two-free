#!/usr/bin/env python3
"""Asset-free Chromium consent/terms fixture. All network requests intercepted."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
read = lambda p: (ROOT / p).read_text(encoding='utf-8')
template = read('src/index.template.html')
section = re.search(r'<section class="option-section" aria-labelledby="analyticsConsentTitle">.*?</section>', template, re.S).group()
game = "const $=id=>document.getElementById(id);let selectedMenu='options',analyticsExcludedLaunch=false;\n"
game += '\n'.join(read('src/analytics/' + p + '.js') for p in ('core','events','consent','boot'))
game += '\nwindow.fixtureStarted=true;'
terms = read('src/ui/terms-preview.js')
html = '<meta charset="utf-8"><header><div class="header-actions"></div></header>' + section + '<footer></footer><script type="text/plain" id="ltGatedGame">' + game + '</script><pre hidden id="ltTermsLicenses">Synthetic license notice</pre><script>' + terms + '</script>'
url = 'https://blacksmith-tombokiri.github.io/last-two-free/'
terms_key = 'last-two.terms.accepted'
consent_key = 'last-two.analytics.consent.v1'
identity_key = 'last-two.analytics.distinct.v1'
old_consent = 'preview-v1:on:a1234567-1234-4123-8123-123456789abc'

with sync_playwright() as p:
    opts = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):
        opts['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = p.chromium.launch(**opts)
    context = browser.new_context(service_workers='block')
    external, errors = [], []
    def route(r):
        if r.request.url == url and r.request.resource_type == 'document':
            r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html, headers={'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'"})
        elif r.request.url == 'https://blacksmith-tombokiri.github.io/favicon.ico':
            r.fulfill(status=204, body='')
        else:
            external.append(r.request.url)
            r.abort()
    context.route('**/*', route)
    context.on('page', lambda page: page.on('pageerror', lambda e: errors.append(str(e))))
    context.add_init_script(f"""if(location.href==={url!r}&&!localStorage.getItem({terms_key!r})){{localStorage.setItem({terms_key!r},'1.0');localStorage.setItem({consent_key!r},{old_consent!r})}}""")
    a = context.new_page()
    a.goto(url)
    assert a.locator('#ltTerms').is_visible()
    assert '規約バージョン：1.1' in a.locator('#ltTerms').text_content()
    assert 'PostHog, Inc.' in a.locator('#ltPrivacyNotice').text_content()
    assert a.locator('#ltPrivacyNotice').text_content() == a.locator('#analyticsPrivacyNotice').text_content()
    assert a.evaluate('!window.fixtureStarted')
    a.locator('#ltDecline').click()
    assert a.evaluate('!window.fixtureStarted')
    a.locator('#ltAgreeCheck').check()
    a.locator('#ltAgree').click()
    a.wait_for_function('window.fixtureStarted===true')
    assert a.evaluate(f'localStorage.getItem({terms_key!r})') == '1.1'
    assert a.evaluate(f'localStorage.getItem({consent_key!r})') == old_consent
    assert 'OFF（未選択）' in a.locator('#analyticsConsentStatus').text_content()
    a.locator('#analyticsAllow').click()
    assert a.evaluate(f'localStorage.getItem({consent_key!r})').startswith('preview-1-1:on:')
    assert a.evaluate(f'localStorage.getItem({identity_key!r})') is None
    a.reload()
    a.wait_for_function('window.fixtureStarted===true')
    assert 'ON（許可済み）' in a.locator('#analyticsConsentStatus').text_content()
    a.locator('.header-actions [data-lt-terms]').click()
    assert a.locator('#ltPrivacyNotice').is_visible()
    a.locator('#ltTermsClose').click()
    b = context.new_page()
    b.goto(url)
    b.wait_for_function('window.fixtureStarted===true')
    assert 'ON（許可済み）' in b.locator('#analyticsConsentStatus').text_content()
    b.locator('#analyticsDeny').click()
    a.wait_for_function("document.getElementById('analyticsConsentStatus').textContent.includes('OFF（拒否済み）')")
    assert a.evaluate(f'localStorage.getItem({identity_key!r})') is None
    assert a.evaluate('window.fixtureStarted===true') and b.evaluate('window.fixtureStarted===true')
    assert a.evaluate(f'localStorage.getItem({terms_key!r})') == '1.1'
    assert not errors, errors
    assert not external, external
    browser.close()
print('PASS: old terms reacceptance, shared notice, independent consent, preview revision, reload, cross-tab withdrawal, no outgoing requests')

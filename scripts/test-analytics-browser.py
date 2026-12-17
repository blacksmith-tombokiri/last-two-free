#!/usr/bin/env python3
"""Native browser fetch against intercepted PostHog URL; no actual external requests."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
read=lambda p:(ROOT/p).read_text(encoding='utf-8')
origin='https://blacksmith-tombokiri.github.io'
url=origin+'/last-two-free/'
endpoint='https://us.i.posthog.com/i/v0/e/'
src='\n'.join(read('src/analytics/'+p+'.js') for p in ('core','events','consent'))
# Explicitly construct a test-only active facade. Production instance stays disabled.
js=src+"""
window.results=[];
const qa=LTAnalyticsConsent.create({enabled:true,revision:'browser-fixture',projectToken:'phc_synthetic_only',appVersion:'0.10.11',termsAccepted:()=>true,
 createTransport:opts=>{const t=LTAnalyticsCore.create(opts);return {revoke:t.revoke,capture:(...a)=>{const p=t.capture(...a);p.then(v=>results.push(v));return p}}}});
document.getElementById('allow').onclick=()=>qa.choose(true);
document.getElementById('deny').onclick=()=>qa.choose(false);
document.getElementById('help').onclick=()=>qa.hooks.menu('help');
window.addEventListener('storage',()=>qa.sync());
qa.sync();window.ready=true;
"""
html='<meta charset="utf-8"><button id="allow">Allow</button><button id="deny">Deny</button><button id="help">Help</button><script>'+js+'</script>'
with sync_playwright() as p:
 opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 browser=p.chromium.launch(**opts)
 context=browser.new_context(service_workers='block');context.set_default_timeout(10000)
 posts=[]; external=[];cors={'allow':True};errors=[]
 context.on('page',lambda page:page.on('pageerror',lambda e:errors.append(str(e))))
 def route(r):
  req=r.request
  if req.url==url and req.resource_type=='document':
   r.fulfill(status=200,content_type='text/html; charset=utf-8',body=html,headers={'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; connect-src https://us.i.posthog.com"})
  elif req.url==endpoint:
   headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'} if cors['allow'] else {'Access-Control-Allow-Origin':'https://invalid.example','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'content-type'}
   if req.method=='OPTIONS':r.fulfill(status=204,headers=headers,body='')
   elif req.method=='POST':
    posts.append({'body':req.post_data_json,'headers':req.headers})
    r.fulfill(status=200,content_type='application/json',headers=headers,body='{"status":1}')
   else:external.append(req.method+' '+req.url);r.abort()
  elif req.url==origin+'/favicon.ico':r.fulfill(status=204,body='')
  else:external.append(req.url);r.abort()
 context.route('**/*',route)
 a=context.new_page();a.goto(url);a.wait_for_function('()=>window.ready===true')
 a.click('#help');assert len(posts)==0;assert a.evaluate("localStorage.getItem('last-two.analytics.distinct.v1')") is None
 a.click('#allow');a.wait_for_function('()=>window.results.length===1');assert a.evaluate('results[0]') is True
 assert posts[0]['body']['event']=='app_open';first=posts[0]['body']['distinct_id']
 assert posts[0]['body']['properties']['$geoip_disable'] is True
 assert posts[0]['body']['properties']['$process_person_profile'] is False
 assert 'cookie' not in posts[0]['headers'] and 'referer' not in posts[0]['headers']
 a.click('#help');a.wait_for_function('()=>results.length===3');assert a.evaluate('results.every(Boolean)')
 b=context.new_page();b.goto(url);b.wait_for_function('()=>results.length===1')
 assert posts[-1]['body']['distinct_id']==first
 b.click('#deny');a.wait_for_function("()=>qa.status().state==='off'")
 n=len(posts);a.click('#help');b.click('#help');assert len(posts)==n
 assert a.evaluate("localStorage.getItem('last-two.analytics.distinct.v1')") is None
 a.click('#allow');a.wait_for_function('()=>results.length===4');assert posts[-1]['body']['distinct_id']!=first
 cors['allow']=False
 a.click('#help');a.wait_for_function('()=>results.length===6')
 assert a.evaluate('results.slice(-2).every(v=>v===false)'),a.evaluate('results')
 a.click('#deny');n=len(posts);a.click('#help');assert len(posts)==n
 assert not external,external
 assert not errors,errors
 browser.close()
print('PASS: native fetch, CORS allow/deny, no cookie/referrer, consent, cross-tab withdrawal, re-opt-in, no actual network')

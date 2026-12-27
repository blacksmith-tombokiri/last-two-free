#!/usr/bin/env python3
"""PA-09.7.2: real Chromium DOM/download/storage checks, no network delivery.
Default is a source fixture without binary assets. --html accepts a local full build.
"""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('--html', type=Path)
args = parser.parse_args()
manifest = json.loads((ROOT / 'build-manifest.json').read_text())
read = lambda p: (ROOT / p).read_text(encoding='utf-8')
if args.html:
    html = args.html.read_text(encoding='utf-8')
else:
    js = ''.join(read(p) for p in manifest['script_parts'])
    css = ''.join(read(p) for p in [manifest['css'], *manifest.get('css_parts', [])])
    # Empty data URIs exercise the UI and real game engine without distributing
    # private binary assets. This is deliberately not an audio or visual test.
    for token, asset in manifest['assets'].items():
        js = js.replace(token, asset['prefix'])
        css = css.replace(token, asset['prefix'])
    html = read(manifest['template']).replace('__LT_VERSION__', manifest['source_version']).replace('__LT_JS__', js).replace('__LT_CSS__', css)
url = 'https://last-two-regression.invalid/'
checks = []
def passed(label):
    checks.append(label)
    print('PASS:', label, flush=True)

with sync_playwright() as pw:
    opts = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_PATH'):
        opts['executable_path'] = os.environ['CHROMIUM_PATH']
    browser = pw.chromium.launch(**opts)
    print('Chromium', browser.version, 'local full build' if args.html else 'asset-free source fixture', flush=True)
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, accept_downloads=True, service_workers='block')
    context.set_default_timeout(25000)
    errors, blocked = [], []
    def route(r):
        if r.request.url == url and r.request.resource_type == 'document':
            r.fulfill(status=200, content_type='text/html; charset=utf-8', body=html)
        elif r.request.url == url + 'favicon.ico':
            r.fulfill(status=204, body='')
        else:
            blocked.append(r.request.url)
            r.abort()
    context.route('**/*', route)
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    def ev(code, arg=None):
        return page.evaluate(code, arg)
    def menu(key):
        page.locator('[data-menu="' + key + '"]').click()
    def button(parent, name):
        return page.locator(parent).get_by_role('button', name=name, exact=True)
    def download(locator):
        with page.expect_download() as dl:
            locator.click()
        return dl.value.suggested_filename, json.loads(Path(dl.value.path()).read_text(encoding='utf-8'))
    def upload(selector, data):
        if selector == '#optionsFile':
            ev("()=>{$('optionsBackupStatus').textContent=''}")
        page.locator(selector).set_input_files({'name':'fixture.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
    def wait(code, timeout=25000):
        page.wait_for_function(code, timeout=timeout)
    def mute():
        ev("()=>{setMotion('0');setSE('0','0');rmSetBgm(false,0)}")
    if not args.html:
        import runpy
        edition = runpy.run_path(str(ROOT/'scripts/build-offline.py'))['edition']
        public = edition(read(manifest['template']),manifest).replace('__LT_JS__',js).replace('__LT_CSS__',css)
        public = public.replace('<script>', '<script type="text/plain" id="ltGatedGame">',1)
        public = public.replace('</body>', '<pre hidden id="ltTermsLicenses"></pre><script>'+read('src/ui/terms-preview.js')+'</script></body>')
        dev_html,html = html,public
        preview = context.new_page()
        preview.on('pageerror', lambda e: errors.append(str(e)))
        preview.goto(url)
        assert preview.title().endswith('Ver.'+manifest['public_version'])
        assert '© 2026 blacksmith-tombokiri.' in preview.locator('#ltTerms').inner_text()
        preview.check('#ltAgreeCheck')
        preview.click('#ltAgree')
        preview.click('[data-menu="options"]')
        assert preview.locator('#productVersion').is_visible()
        assert not preview.locator('#menuDev').count()
        assert preview.evaluate("()=>{selectMenu('dev');return $('menuDeveloper').hidden && $('devExports').disabled}")
        assert not preview.locator('#libstatus').is_visible()
        preview.click('footer [data-lt-terms]')
        assert preview.locator('#ltTerms').is_visible()
        preview.close()
        html = dev_html
        passed('public version, credits, developer controls disabled')
    page.goto(url)
    if args.html and page.locator('#ltAgreeCheck').is_visible():
        page.check('#ltAgreeCheck')
        page.click('#ltAgree')
    mute()
    assert ev("()=>!$('devExports').checked&&!$('cpuLogEnabled').checked&&$('saveError').hidden")
    menu('help')
    help_text = page.locator('#menuHelp').inner_text()
    assert '横向きの河' not in help_text and '（RM）' not in help_text
    assert page.locator('#menuHelp .training-help section').count() == 6
    assert help_text.index('6つの戦略テーマに沿った') < help_text.index('PROTECT') < help_text.index('RELATION') < help_text.index('保存と読み込み')
    assert all(x in page.locator('#menuHelp').inner_text() for x in ('牌譜を保存','セーブデータを保存','バックアップを作成'))
    passed('UI boot, HELP and development defaults')

    menu('options')
    matrix = ev("""()=>{let total=0;for(const version of [1,2,3]){const keys=Object.keys(optionDefaults).filter(k=>version===3||(!['se','seVolume'].includes(k)&&(version===2||k!=='motion')));function walk(i,o){if(i===keys.length){total++;const v=parseOptionsBackup(JSON.stringify({format:'LAST-TWO-options',version,options:o}));if(JSON.stringify(v)!==JSON.stringify({...optionDefaults,...o}))throw Error('legacy option mismatch');return;}for(const v of optionAllowed[keys[i]])walk(i+1,{...o,[keys[i]]:v});}walk(0,{});}return total;}""")
    assert matrix == 39072, matrix
    for version in (1,2,3):
        opts = {'discard':'two','speed':'40','standings':'0','conditions':'0','reveal':'0','discards':'0'}
        if version >= 2: opts['motion']='0'
        if version >= 3: opts.update(se='0',seVolume='17')
        upload('#optionsFile', {'format':'LAST-TWO-options','version':version,'options':opts})
        wait("()=>$('optionsBackupStatus').textContent.includes('読み込みました')")
        assert all(ev('optionSnapshot()')[k] == v for k,v in opts.items())
    mute()
    passed('legacy options v1-v3, 39,072 combinations and file imports')

    menu('free')
    ev("()=>launchMatch('new')")
    wait('()=>!busy&&!!game')
    ev("()=>{paused=true;clearTimeout(timer);render()}")
    assert ev("()=>!game.thoughtLog&&$('devRail').hidden")
    def check_rivers():
        ev("""()=>{
          const board = document.querySelector('#table').getBoundingClientRect();
          if(Math.abs(board.width-board.height)>1) throw Error('not square '+board.width+'x'+board.height);
          for(const rack of document.querySelectorAll('#table .seat:not(.self) .seat-rack')){
            const hand=rack.querySelector('.cpu-hand'), calls=rack.querySelector('.melds');
            const oldHand=[...hand.childNodes], oldCalls=[...calls.childNodes];
            try {
              hand.replaceChildren(tile('m1')); calls.replaceChildren();
              const size=hand.firstChild.offsetWidth;
              appendMelds(calls,['z555-','p333=','p444+']);
              if(!size || hand.firstChild.offsetWidth!==size || calls.querySelector('.tile').offsetWidth!==size)
                throw Error('three calls resized CPU tiles');
            } finally { hand.replaceChildren(...oldHand); calls.replaceChildren(...oldCalls); }
          }
          const rivers = [...document.querySelectorAll('#table .seat .river')];
          if(rivers.length!==4) throw Error('expected four rivers');
          const box = node => node.getBoundingClientRect();
          const obstacles = [...document.querySelectorAll('#table .seat-rack .tile, #table .center')].map(box);
          for(const river of rivers){
            const original = [...river.children];
            river.replaceChildren();
            try {
              for(let n=1;n<=18;n++) appendRiverTile(river,tile(n===9?'m1*':'m1'));
              const first = river.querySelector('.tile');
              const initial = box(first);
              if(!initial.width) throw Error('hidden river');
              for(let n=19;n<=24;n++){
                const next = tile('p2');
                appendRiverTile(river,next);
                for(const node of [first,next]){
                  const r = box(node);
                  if(Math.abs(initial.width-r.width)>.1 || Math.abs(initial.height-r.height)>.1)
                    throw Error('river resized '+river.parentNode.id+' '+n);
                  if(obstacles.some(o=>Math.min(o.right,r.right)-Math.max(o.left,r.left)>1 &&
                        Math.min(o.bottom,r.bottom)-Math.max(o.top,r.top)>1))
                    throw Error('river overlap '+river.parentNode.id+' '+n);
                }
              }
            } finally { river.replaceChildren(...original); }
          }
        }""")
    check_rivers()
    ordinary = ev("""()=>{let n=0;while(!state.final){if(++n>10000)throw Error('step limit');state=game.advance(state.serial,verificationChoice(state.choices));}render();return game.record();}""")
    button('#progressDock','REPLAY／牌譜再生・保存').click()
    wait("()=>!!viewing&&!$('replayView').hidden")
    check_rivers()
    passed("four full-size river rows on all seats in play and replay")
    name, normal = download(page.locator('#sharePaipu'))
    assert name == 'LAST-TWO-paipu.json' and normal['log'] == ordinary['log']
    assert normal['ltReview']['position'] is None and 'ltReplay' not in normal
    page.locator('#replayExit').click()
    page.locator('#new').click()
    menu('replay')
    upload('#paipuInput', ordinary)
    wait('()=>!!viewing&&!busy')
    assert page.locator('#rmReplaySeries').is_hidden()
    page.locator('#replayExit').click()
    menu('replay')
    upload('#paipuInput', normal)
    wait('()=>!!viewing&&!busy')
    assert ev("()=>+$('replayIndex').value===0")
    page.locator('#replayExit').click()
    passed('ordinary game, single download, legacy raw record and new record import')

    menu('rotation')
    # Deterministic start plan, actual RM engine and storage path.
    ev("()=>RMUI.start(LTRotationScenario.generate({format:'STANDARD',rule:'network',origin:25000,seat:1,qijia:2,random:makeSeedRng(991)}))")
    wait('()=>!busy&&RMUI.active')
    ev("()=>{paused=true;clearTimeout(timer);render()}")
    initial = ev("()=>game.initialSignature")
    ev("()=>{state=RMUI.advance(state.serial,verificationChoice(state.choices));render()}")
    if page.locator("#pc86").is_visible():
        button("#pc86 nav","総合").click()
    name, intermediate = download(button('#rmLive','セーブデータを保存'))
    assert name == 'ROTATION-MATCH-save.json' and intermediate['completedCount']==0
    page.reload()
    menu('rotation')
    page.locator('#rmPersistence button.primary').click()
    wait('()=>!busy&&RMUI.active')
    ev("()=>{paused=true;clearTimeout(timer);render()}")
    assert ev('game.initialSignature') == initial
    passed('RM mid-match native storage reload at match start')

    bundles = []
    for n in range(1,5):
        ev("""n=>{if(game.ltRotation.number!==n)throw Error('match number');if(game.cpuPolicy!==(n===4?'rotation-v3.5':'condition-v16'))throw Error('CPU policy');let steps=0;while(!state.final){if(++steps>10000)throw Error('step limit');state=RMUI.advance(state.serial,verificationChoice(state.choices));}render();}""", n)
        wait('()=>!busy&&!!state?.final')
        name, bundle = download(button('#progressDock',f'牌譜を保存（全{n}戦）'))
        assert name == f'LAST-TWO-ROTATION-MATCH-{n}-paipu.json'
        assert len(bundle['matches']) == n
        assert bundle['standings'] == ev('RMUI.session.standings')
        assert all('ltRMReplay' not in x['record'] and 'ltReplay' not in x['record'] for x in bundle['matches'])
        assert not page.locator('#progressDock button').filter(has_text='再現JSON').count()
        bundles.append(bundle)
        if n < 4:
            ev("()=>RMUI.next()")
            wait(f'()=>!busy&&game?.ltRotation?.number==={n+1}')
            ev("()=>{paused=true;clearTimeout(timer);render()}")
    passed('RM four games, four cumulative downloads, production CPU and no debug export')
    assert page.locator('#progressDock > *').count() == 7
    assert '自動保存済み' not in page.locator('#rmFinalDialog').inner_text()
    assert '旧版の牌譜' not in page.locator('#setup').text_content()
    standings = ev('RMUI.session.standings')
    saved_state = ev('RMUI.session.snapshot()')
    old_rm_replay = ev('LTRotationReplay.exportMatch(RMUI.session,2)')
    page.locator('#rmReplayMatch').select_option('2')
    button('#progressDock','REPLAY / 選択した対局').click()
    assert page.locator('#rmSeriesMatch').input_value() == '2'
    page.locator('#reviewSaveOptions summary').click()
    page.locator('#shareComment').fill('第2戦の検討')
    page.locator('#replayNext').click()
    page.locator('#sharePosition').check()
    page.locator('#rmSeriesMatch').select_option('4')
    page.locator('#rmSeriesMatch').select_option('2')
    assert page.locator('#shareComment').input_value() == '第2戦の検討'
    assert page.locator('#replayIndex').input_value() == '1'
    _, annotated = download(page.locator('#sharePaipu'))
    assert len(annotated['matches']) == 4 and annotated['selectedMatch'] == 2
    page.locator('#replayExit').click()
    assert page.locator('#rmFinalDialog').is_visible()
    assert ev('RMUI.session.standings') == standings
    assert ev('RMUI.session.snapshot()') == saved_state
    passed('RM replay switching, notes and position, return to unmodified results')

    button('#progressDock','CAREER STATISTICS / 累積戦績').click()
    _, backup = download(button('#rmCareerDialog','バックアップを作成'))
    assert backup['format']=='LAST-TWO-backup' and len(backup['career']['entries']) == 1
    button('#rmCareerDialog','閉じる').click()
    button('#progressDock','MAIN MENU').click()
    menu('replay')
    for bundle in bundles:
        upload('#paipuInput', bundle)
        wait('()=>!busy&&!!viewing')
        assert page.locator('#rmSeriesMatch option').count() == len(bundle['matches'])
        page.locator('#replayExit').click()
        menu('replay')
    upload('#paipuInput', annotated)
    wait('()=>!busy&&!!viewing')
    assert page.locator('#rmSeriesMatch').input_value() == '2'
    assert page.locator('#shareComment').input_value() == '第2戦の検討'
    page.locator('#replayExit').click()
    menu('replay')
    upload('#paipuInput', old_rm_replay['record'])
    wait('()=>!busy&&!!viewing')
    assert page.locator('#rmReplaySeries').is_hidden()
    page.locator('#replayExit').click()
    menu('replay')
    bad = json.loads(json.dumps(bundles[3]))
    bad['matches'][2]['cumulative10ByPlayer']['YOU'] += 1
    upload('#paipuInput', bad)
    wait("()=>!busy&&!!$('replayStatus').textContent")
    assert ev('()=>!viewing')
    passed('RM imports 1-4 games, legacy single record, invalid cumulative total rejected')

    menu('options')
    _, options_backup = download(page.locator('#exportOptions'))
    assert options_backup == backup
    # Restore after clearing the test career in native storage, retaining a
    # device-local unrelated identity and an existing interrupted save.
    ev("""()=>{localStorage.removeItem(LTRotationCareerStore.key);localStorage.setItem('test-unrelated','keep');setCpuSpeed('450');rmSetBgm(true,22);rmSetCommentaryPrefs({name:'LOCAL',frequency:'FULL'});}""")
    stored_save = ev('localStorage.getItem(LTRotationSave.key)')
    upload('#optionsFile', backup)
    wait("()=>$('optionsBackupStatus').textContent.includes('1件追加')")
    assert ev('backupSettings()') == {k:backup[k] for k in ('options','bgm','rotation')}
    assert ev('rmCommentaryPrefs.name') == 'LOCAL'
    assert ev('localStorage.getItem(LTRotationSave.key)') == stored_save
    assert ev("localStorage.getItem('test-unrelated')")=='keep'
    upload('#optionsFile', backup)
    wait("()=>$('optionsBackupStatus').textContent.includes('0件追加')")
    upload('#optionsFile', backup['career'])
    wait("()=>$('optionsBackupStatus').textContent.includes('0件追加')")
    page.reload()
    menu('options')
    assert ev('backupSettings()') == {k:backup[k] for k in ('options','bgm','rotation')}
    assert ev('rmCareerStore.read().data') == backup['career']
    passed('backup shared by both screens, restore, dedup, legacy career, native reload')

    if page.locator('#menuDev').count():
        menu('dev')
        upload('#rmReplayImport', old_rm_replay)
        wait('()=>!busy&&!!viewing',120000)
        assert ev('viewing.log') == old_rm_replay['record']['log']
        page.locator('#replayExit').click()
    menu('rotation')
    upload('#rmSaveImport', saved_state)
    wait('()=>!busy&&RMUI.active&&RMUI.session.completedCount===4',120000)
    assert ev('RMUI.session.standings') == standings
    passed('legacy RM reproduction and full session save import')
    assert not errors, errors
    assert not blocked, blocked
    browser.close()
print(json.dumps({'pass':True,'checks':checks,'legacy_option_combinations':matrix},ensure_ascii=False))

"""PA-10 local browser regression. Supply a built HTML, never a production URL."""
import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

parser = argparse.ArgumentParser()
parser.add_argument('html', type=Path)
parser.add_argument('--intro', choices=['play', 'skip', 'off'], default='play')
args = parser.parse_args()
url = args.html.resolve(strict=True).as_uri()

# Accelerate only the lead-in. Exercise the real third result button and fourth hand.
advance = """async () => {
    paused = true;
    clearTimeout(timer);
    for (let i = 0; i < 900 && !state.final; i++) {
        const cs = state.choices;
        const pick = cs.find(c => c.kind === 'win')
            || cs.find(c => c.kind === 'discard' && c.tile.endsWith('_'))
            || cs.find(c => c.kind === 'discard') || cs.at(-1);
        state = await api('/api/step', {serial:state.serial, index:pick?.index ?? null});
    }
    if (!state.final) throw Error('match did not finish');
    render();
    return RMUI.session.completedCount;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    page = browser.new_page(viewport={'width':844, 'height':390},
                            has_touch=True, is_mobile=True, reduced_motion='no-preference')
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.goto(url)
    if page.locator('#ltAgreeCheck').is_visible():
        page.check('#ltAgreeCheck')
        page.click('#ltAgree')
    expect(page.locator('#lt83home')).to_be_visible()
    page.wait_for_selector('#lt82bg', state='attached')
    page.evaluate("""async () => {
        selectMenu('rotation');
        $('optMotion').checked = false;
        $('rmGenerate').click();
        await RMUI.start(RMUI.preview, 'new');
    }""")
    for n in range(1, 4):
        assert page.evaluate(advance) == n
        if n < 3:
            page.evaluate('RMUI.next()')
    page.evaluate("on => $('optMotion').checked = on", args.intro != 'off')
    page.locator('#result84 .foot84 button', has_text='最終戦へ').first.tap()
    intro = page.locator('.rm-final-intro')
    if args.intro != 'off':
        expect(intro).to_be_visible()
        expect(page.locator('#result84')).to_be_hidden()
        if args.intro == 'skip':
            intro.locator('button').tap()
    expect(intro).to_have_count(0)
    for _ in range(250):
        if page.evaluate("!busy && state.choices.some(c => c.kind === 'discard')"):
            break
        # Decline optional calls before our first draw.
        page.evaluate("""() => {
            const pass = state.choices.find(c => c.kind === 'pass');
            if (!busy && pass) step(pass.index);
        }""")
        page.wait_for_timeout(100)
    assert page.evaluate('game.ltRotation.number === 4 && !paused && !busy')
    expect(page.locator('#result84')).to_be_hidden()
    expect(page.locator('#hand canvas').first).to_be_visible()
    tile = page.locator('#hand button:enabled').first
    serial = page.evaluate('state.serial')
    tile.tap()
    assert page.evaluate('selectedDiscard !== null && state.serial') == serial
    tile.tap()
    page.wait_for_function('old => state.serial > old', arg=serial)
    for w, h, panel in [(1280,720,'#pc86'), (844,390,'#lt82info')]:
        page.set_viewport_size({'width':w, 'height':h})
        expect(page.locator(panel)).to_be_visible()
    assert not errors, errors
    print('PASS', args.intro, browser.version)
    browser.close()

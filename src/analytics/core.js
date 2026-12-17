// PA-09.6.2: standalone, inert until explicitly instantiated and allowed.
// No game state, DOM listeners, SDK, or storage/network access at load time.
const LTAnalyticsCore = (() => {
  'use strict';
  const ENDPOINT = 'https://us.i.posthog.com/i/v0/e/';
  const ID_KEY = 'last-two.analytics.distinct.v1';
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const TOKEN = /^phc_[A-Za-z0-9_-]{8,128}$/;
  const VERSION = /^\d{1,3}\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?$/;
  const oneOf = (...values) => value => values.includes(value);
  const integer = (min, max) => value => Number.isSafeInteger(value) && value >= min && value <= max;
  const validators = Object.freeze({
    game_mode: oneOf('free','normal','miracle','training','rotation'),
    menu: oneOf('free','random','training','rotation','share','replay','options','help'),
    match_format: oneOf('STANDARD','LONG'),
    rule_type: oneOf('m-league','network'),
    starting_points: oneOf(25000,30000),
    uma: oneOf('5-15','10-20'),
    duration_sec: value => integer(0,86400)(value) && value % 5 === 0,
    hands_played: integer(0,512),
    matches_completed: integer(0,4),
    finish_rank: integer(1,4),
    viewport_category: oneOf('compact','medium','wide'),
    entry_source: oneOf('note','search','direct','other','unknown'),
    training_theme: oneOf('PROTECT','BALANCE','ADAPT','ROUTE','DIVIDE','RELATION'),
    training_tier: oneOf('M','H','B'),
    share_action: oneOf('copy','import','export'),
    setting: oneOf('discard','speed','standings','conditions','reveal','discards','motion','se','seVolume','bgm','bgmVolume','commentary'),
    activity_id: value => typeof value === 'string' && UUID.test(value)
  });
  // [required fields, optional fields]. All properties are closed scalar sets.
  const rules = ['rule_type','starting_points','uma'];
  const progress = ['duration_sec','hands_played','finish_rank','activity_id'];
  const rm = ['match_format',...rules,'matches_completed','duration_sec','activity_id'];
  const schema = Object.freeze({
    app_open: [[],['viewport_category','entry_source']],
    menu_select: [['menu'],[]],
    game_start: [['game_mode'],[...rules,'activity_id']],
    game_complete: [['game_mode'],[...rules,...progress]],
    game_abandon: [['game_mode'],['duration_sec','hands_played','activity_id']],
    rotation_start: [['match_format'],[...rules,'activity_id']],
    rotation_complete: [['match_format'],[...rm.filter(k=>k!=='match_format'),'finish_rank']],
    rotation_resume: [['match_format'],[...rules,'matches_completed','activity_id']],
    training_start: [['training_theme'],['training_tier',...rules,'activity_id']],
    training_complete: [['training_theme'],['training_tier',...progress]],
    replay_open: [[],['game_mode']],
    share_use: [['share_action'],['game_mode']],
    career_view: [[],[]],
    help_view: [[],[]],
    settings_change: [['setting'],[]]
  });
  const events = Object.freeze(Object.keys(schema));
  function sanitize(event, props) {
    if (typeof event !== 'string' || !Object.hasOwn(schema,event) || !props ||
        typeof props !== 'object' || Array.isArray(props)) return null;
    // Reject non-plain instances, symbols, getters and unknown keys; do not
    // coerce or serialize arbitrary caller values.
    const proto = Object.getPrototypeOf(props);
    if (proto !== Object.prototype && proto !== null) return null;
    const [required, optional] = schema[event], accepted = [...required,...optional];
    const result = Object.create(null);
    for (const key of Reflect.ownKeys(props)) {
      if (typeof key !== 'string' || !accepted.includes(key)) return null;
      const desc = Object.getOwnPropertyDescriptor(props,key);
      if (!desc || !Object.hasOwn(desc,'value') || !validators[key](desc.value)) return null;
      result[key] = desc.value;
    }
    if (required.some(key => !Object.hasOwn(result,key))) return null;
    if (result.rule_type === 'm-league' && (result.starting_points === 30000 || Object.hasOwn(result,'uma'))) return null;
    return result;
  }
  function productionLocation(location) {
    return location?.origin === 'https://blacksmith-tombokiri.github.io' &&
      ['/last-two-free/','/last-two-free/index.html'].includes(location.pathname);
  }
  // Dependency overrides allow synthetic tests without touching real services.
  // Opt-in UI owns consent persistence; this module never grants consent.
  function create({
    enabled = false, projectToken = '', appVersion = '',
    hasConsent = () => false,
    getLocation = () => globalThis.location,
    getStorage = () => globalThis.localStorage,
    isOnline = () => globalThis.navigator?.onLine !== false,
    randomId = () => globalThis.crypto.randomUUID(),
    fetcher = (...args) => globalThis.fetch(...args),
    timeoutMs = 3000
  } = {}) {
    let stopped = false;
    const pending = new Set();
    const deadline = integer(1,30000)(timeoutMs) ? timeoutMs : 3000;
    function allowed() {
      return !stopped && enabled === true && typeof projectToken === 'string' &&
        TOKEN.test(projectToken) && typeof appVersion === 'string' && VERSION.test(appVersion) &&
        productionLocation(getLocation()) && hasConsent() === true && isOnline() === true;
    }
    function identity() {
      const storage = getStorage();
      const old = storage.getItem(ID_KEY);
      if (old !== null) return typeof old === 'string' && UUID.test(old) ? old : null;
      const id = randomId();
      if (typeof id !== 'string' || !UUID.test(id)) return null;
      storage.setItem(ID_KEY,id);
      return storage.getItem(ID_KEY) === id ? id : null;
    }
    async function capture(event, props = {}) {
      let controller, timer;
      try {
        if (!allowed() || pending.size >= 4) return false;
        const properties = sanitize(event,props);
        if (!properties) return false;
        const distinctId = identity();
        if (!distinctId || !allowed()) return false;
        controller = new AbortController();
        pending.add(controller);
        const body = JSON.stringify({
          api_key: projectToken, event, distinct_id: distinctId,
          properties: {...properties, app_version:appVersion,
            analytics_schema:1, '$geoip_disable':true, '$process_person_profile':false}
        });
        const request = new Promise(resolve => {
          controller.signal.addEventListener('abort',()=>resolve(false),{once:true});
          timer = setTimeout(()=>controller.abort(),deadline);
          // No retry, buffered telemetry, cookie credentials, referrer or redirect.
          if (!allowed()) { controller.abort(); return; }
          Promise.resolve().then(() => {
            if (controller.signal.aborted || !allowed()) return null;
            return fetcher(ENDPOINT,{
              method:'POST', mode:'cors', credentials:'omit', redirect:'error',
              referrerPolicy:'no-referrer', cache:'no-store',
              headers:{'Content-Type':'application/json'}, body, signal:controller.signal
            });
          }).then(response=>resolve(response?.ok===true && !controller.signal.aborted)).catch(()=>resolve(false));
        });
        return await request;
      } catch (_) {
        return false;
      } finally {
        if (timer !== undefined) clearTimeout(timer);
        if (controller) pending.delete(controller);
      }
    }
    // On consent withdrawal: call after persisting denial, abort outstanding
    // requests, drop this instance permanently, and remove only our own ID.
    // Already received events cannot be recalled by a browser abort.
    function revoke({removeIdentity=true} = {}) {
      stopped = true;
      for (const controller of pending) controller.abort();
      if (!removeIdentity) return true; // Manager owns shared ID cleanup across tabs.
      try {
        if (!productionLocation(getLocation())) return false;
        const storage = getStorage();
        storage.removeItem(ID_KEY);
        return storage.getItem(ID_KEY) === null;
      } catch (_) { return false; }
    }
    return Object.freeze({capture,revoke});
  }
  return Object.freeze({create,events});
})();

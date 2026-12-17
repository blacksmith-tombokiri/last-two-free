# PA-09.6.2 ANALYTICS CORE — Ver.1.0
2026-12-17 / source-only. Approved goal: keep LAST-TWO FREE enjoyable as a free game while learning what to improve and prioritize for future development. Product analytics only, no ads or feature restrictions for refusal.

## Scope and boundaries
- `src/analytics/core.js` is a standalone classic script namespace `LTAnalyticsCore`. No SDK, external script, DOM listeners, or automatic collection. No game imports, init, side effects or network/storage access at script load.
- Factory `create({enabled, projectToken, appVersion, hasConsent, ...})` defaults to disabled, no token, no consent. `capture(event, properties)` resolves boolean; callers must not await it in gameplay. False means ignored/failed; true is HTTP acceptance only, NOT proof of ingestion. No real token committed, no production instance. No manifest/CSP/template/terms/game/save/replay/career/public build gate change. Next phase integrates calls without enabling network until consent and terms are reviewed.
- Only exact HTTPS origin/path (https://blacksmith-tombokiri.github.io/last-two-free/ or explicit index.html), valid project token format, enabled===true, live hasConsent()===true and online state permit capture. Shared origin is not an isolation/security boundary; this is a safeguard against accidental telemetry including other Pages apps, local/offline files and development pages. Caller must also suppress debug/test simulations.
- No user ID before consent; cryptographically random UUIDv4 distinct ID under last-two.analytics.distinct.v1, reused across sessions when storage works. Deny on blocked/malformed storage or identity rather than fingerprinting or ephemeral fallback. ID is pseudonymous, not guaranteed anonymous. No raw saves/hand/seed/paipu/player names, free-text, raw URLs/referrers or property objects.
- Recheck consent on each capture and just before request. On withdrawal, PA-09.6.4 must persist denial first, call revoke() on every active instance (including cross-tab notification), abort in-flight requests best-effort and remove only the analytics ID. Create a new instance on re-opt-in; if deletion fails, keep disabled until handled. Already delivered events cannot be recalled by abort. No restoration of consent via normal game settings backup. Consent storage unavailable must fail closed.
- Request uses HTTPS US capture endpoint, POST JSON only, no referrer, cookies, redirect, retry or event queue. Four concurrently outstanding requests maximum, drop excess, default timeout 3s and abort. No flush on pagehide; intentional loss is preferable to background sending. The server necessarily receives connections including source IP and browser transport headers; $geoip_disable disables requested GeoIP enrichment, not network-level IP handling. $process_person_profile=false and no identify or person properties. Provider-side settings, actual retention and ingestion need review. Pseudonymous device/browser IDs are not unique people.
- PostHog legacy capture is documented and supported, chosen for a small browser HTTP adapter. New capture v1 exists; review availability/CORS/migration in PA-09.6.6; no automatic fallback. Docs: https://posthog.com/docs/api/capture-v1 ; https://posthog.com/tutorials/api-capture-events ; https://posthog.com/docs/product-analytics/capture-events .

## Event schema (15 events)
See core schema for precise required/optional allowlists. All properties are primitives from fixed enums or bounded integers; unknown/invalid fields reject the whole event rather than leaking arbitrary objects.
| Event | Required properties | Optional |
|---|---|---|
| app_open | none | viewport_category, entry_source |
| menu_select | menu | none |
| game_start | game_mode | rule_type, starting_points, uma, activity_id |
| game_complete | game_mode | rule fields, duration_sec, hands_played, finish_rank, activity_id |
| game_abandon | game_mode | duration_sec, hands_played, activity_id |
| rotation_start | match_format | rule fields, activity_id |
| rotation_complete | match_format | rule fields, matches_completed, duration_sec, finish_rank, activity_id |
| rotation_resume | match_format | rule fields, matches_completed, activity_id |
| training_start | training_theme | training_tier, rule fields, activity_id |
| training_complete | training_theme | training_tier, duration_sec, hands_played, finish_rank, activity_id |
| replay_open | none | game_mode |
| share_use | share_action (copy/import/export; export added PA-09.6.3) | game_mode |
| career_view | none | none |
| help_view | none | none |
| settings_change | setting | none |

Common fixed app_version and analytics_schema=1; capture adapter supplies provider flags. game_mode=free/normal/miracle/training/rotation; menu random is separate from normal/miracle. RM format STANDARD/LONG; rule m-league/network; origin 25000/30000 and only network uma 5-15/10-20. Duration is rounded to 5-second increments by caller (0–86400), counts/rank bounded. Training theme/tier match existing actual values. Optional activity_id is a fresh analytics-only UUIDv4, never a game seed/save/record ID; integration can use it to correlate lifecycle events without transmitting game data. No automated URL reading; entry_source is coarse if explicitly classified by caller. settings_change accepts settings names, not values. No developer menu event. No raw scores or titles.

## Later integration and KPI caveats
- PA-09.6.3: use explicit successful action/lifecycle hooks (not render or MutationObserver), dedupe logical transitions, distinguish RM and individual game scope, document TRAINING overlap; never use start-minus-complete as exact abandonment count. Define RM stage progress, resumed activity correlation and elapsed active time separately; no pre-consent retrospective events. Aggregate explicit abandons and unmatched starts separately. Define activation, mode preference, finish rate, D7/D30 and feature usage on consenting pseudonymous browsers only. Same-browser opt-out/re-opt-in creates a new ID and limits longitudinal metrics.
- PA-09.6.4: separate optional default-OFF consent UI and storage, cross-tab withdrawal, no game feature restriction. PA-09.6.5: Terms 1.1 and privacy disclosure including US processing and provider policies. Keep CSP connect-src 'none' until reviewed activation; then narrowly permit selected endpoint only. PA-09.6.6: inspect actual browser network/CORS, ingestion and no traffic before/after consent, offline/control cases, actual game regression; use explicitly segregated test data/project, never pollute production silently. PA-09.6.7 dashboards and billing limits. No public game deployment without exact new approved artifact.

## Verification
`node --test scripts/test-analytics-core.cjs`: 26/26 local synthetic tests, no external calls. Covers load inertness, 13 fail-closed guards, all 15 payload schemas, rejected inputs (including getters/seed/URLs), persistence/re-opt-in, consent race, abort/timeouts/network/HTTP failure, concurrent limit, storage denial and origin/path isolation. Source CI executes the same suite. No actual service ingestion, CSP modification, gameplay hook or asset-bearing browser test in this stage.

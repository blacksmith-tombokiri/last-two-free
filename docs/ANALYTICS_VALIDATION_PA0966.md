# PA-09.6.6 ANALYTICS VALIDATION
2026-12-18. Source and QA only. PR #23 cumulative; production game and analytics remain OFF.

## Live project read-only inspection
- PostHog US project last-two-free, ID 824775, organization last-two; timezone Asia/Tokyo. Project/organization retention overrides unset, actual default/plan retention 12 months; scheduled deletion governed by provider. At inspection ingested_event=false; only one non-demo project, plan limit 1. No separate staging project is available on this plan.
- Session replay, exception autocapture, surveys and heatmaps not enabled. Project returned anonymize_ips=false; the API describes true as dropping raw IP on ingestion. Console logging and performance capture settings true (no SDK in game). Proposed changes subject to operator confirmation; do not claim changed until readback.
- Actual preflight to https://us.i.posthog.com/i/v0/e/ from specified app Origin returned HTTP 200, allow-origin exact app origin, methods include POST, headers include content-type. No event payload sent by preflight. This checks HTTP CORS preflight, not actual browser ingestion.
- Keep existing Terms 1.1 candidate, privacy notice review, contact process, actual asset-bearing regression and final publication distinct. Production CSP connect-src 'none', no token or active config committed.

## Test isolation
- scripts/validate-analytics-live.cjs defaults to dry-run; CI never sends. Explicit --send plus LT_QA_SEND=approved and a project token supplied in the process environment only are necessary for live manual QA. Never log or commit token. Use existing project only with operator approval.
- Uses actual core, event facade and consent manager with synthetic game objects, fake terms acceptance/storage and explicit QA revision. The transport wrapper prefixes every transmitted event name with qa_pa0966__ and adds qa_run_id. Production names and schema are verified before wrapping. No real player data; distinct IDs are generated in memory. No actual public app deployment. QA names are outside the 15 production names, so every dashboard must explicitly include only the 15 production names (and may additionally exclude QA prefix). All-events views and billing can include QA; do not interpret them as real usage. Do not use other projects or upgrade plans to test.
- Live runner expects response status=1, HTTP success and correct CORS header, no retry. Actual ingestion must independently match run ID, 15 types, 18 events and absence of raw IP/GeoIP/enriched identifiers. HTTP acceptance alone is not proof of ingestion. If interrupted, search that run ID before considering a new run.
- Dry-run: 18 captures, 15 types, two synthetic browser IDs, no sends before consent or after withdrawal; same ID on second tab; new ID on re-opt-in. Browser fixture exercises native fetch, CORS success and denial, cross-tab revoke, no cookie or referrer, and blocks all actual network.

## Pending
Actual POST/ingestion and project privacy-setting changes require the operator's response on the single-project QA approach and settings. Browser fixtures and CI do not use project token. No actual user traffic or deployment. Source status must be updated with actual QA evidence before marking full live validation complete.

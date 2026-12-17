# PA-09.5 PRODUCTION ENVIRONMENT
2026-12-17 / independent branch initialized, Pages activated and live fixture v1 storage smoke verified. Exact served bytes and update/rollback checks pending.

## Current status
- Repository blacksmith-tombokiri/last-two-free, public; default main. Original main 63dba1bfcff601753f86708223004cf05af6fdd3. Source CI is independent.
- User authorized one-time GitHub Actions bootstrap instead of local Git installation. Workflow commit f129f984cd9869bfefd2b4849788aa2c9d8b2b97 on pa-09-5-production-environment; Actions run 50028276851 completed successfully. Workflow removed in 8ba6178a3619584f607d3ae7e4ab88a745d641f7. No ongoing deployment automation or main change.
- The workflow used only contents:write, no checkout or external action, created a fresh two-file tree and root commit (parents empty), then created gh-pages with atomic create-ref, refusing an existing branch. Remote files verified against the generated fixture.
- public-build-policy.json remains BLOCKED. No game, audio, private archive, candidate or credentials uploaded.

## Actual current Pages fixture
| Ref | Commit | HTML SHA256 |
|---|---|---|
| gh-pages / fixture v1 | d5bae219aa70ffbf1f59d4fd3c6a8e635a8118f8 | 7257d6d705ad7d5032e07b1741385e5419ff59931a4bb532064bcab559efab0e |

Exactly index.html (999 bytes, UTF-8) and empty .nojekyll. No game/audio/external requests. noindex is advisory, not access control. Synthetic localStorage key last-two.pa095.fixture.v1, value PA095-OK; clear only that key. Prior local fixture bundle has a different root and is superseded for remote operations; do not push its commits to this branch.

## Operator activation
Settings > Pages > Build and deployment > Deploy from a branch > gh-pages > /(root) > Save; confirm Enforce HTTPS where available. Never select main. Confirm the Pages workflow and stable HTTPS URL https://blacksmith-tombokiri.github.io/last-two-free/ serves exact fixture v1 decoded HTML hash above. If Pages does not deploy, inspect build status and author/trigger requirements before making further changes; GITHUB_TOKEN pushes do not automatically trigger Pages builds. 2026-12-17: operator saved Pages settings; observed live status, branch gh-pages, /(root), default domain, Enforce HTTPS checked. Pages run 50028652501 build/deploy/report jobs all succeeded. Opened fixed HTTPS URL in Chrome; fixture v1 displayed with game unpublished. Save -> PA095-OK; reload -> PA095-OK; separate new tab -> PA095-OK; clear fixture key -> Not saved; reload -> Not saved. No game data changed. Browser restart and exact served decoded-body SHA256 not verified; web retrieval unavailable.

On v1 click save and verify PA095-OK; reload/reopen and verify persistence. For subsequent v2 and rollback fixture tests, create new commits with the actual current remote fixture as parent, verify two-file tree/hash, and advance with no force. Verify served hash, displayed version and preserved fixture value after each change; clear only fixture key after testing. Initial game release must use verified current fixture head/hash as parent/previous SHA in pages-release.py with exact artifact approval and real-game regression. Fixture is not game approval.

## Next
PA-09.6 PostHog only, Terms 1.1 and consent review. PA-09.7 regenerate full optimized candidate, run real-game validations, obtain exact release approval before push.

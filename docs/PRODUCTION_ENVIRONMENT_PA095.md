# PA-09.5 PRODUCTION ENVIRONMENT
2026-12-17 / independent branch initialized, Pages activated, fixture update/rollback and restored live-byte check verified. Intermediate v2 live body hash and full browser restart not verified.

## Current status
- Repository blacksmith-tombokiri/last-two-free, public; default main. Original main 63dba1bfcff601753f86708223004cf05af6fdd3. Source CI is independent.
- User authorized one-time GitHub Actions bootstrap instead of local Git installation. Workflow commit f129f984cd9869bfefd2b4849788aa2c9d8b2b97 on pa-09-5-production-environment; Actions run 50028276851 completed successfully. Workflow removed in 8ba6178a3619584f607d3ae7e4ab88a745d641f7. No ongoing deployment automation or main change.
- The workflow used only contents:write, no checkout or external action, created a fresh two-file tree and root commit (parents empty), then created gh-pages with atomic create-ref, refusing an existing branch. Remote files verified against the generated fixture.
- public-build-policy.json remains BLOCKED. No game, audio, private archive, candidate or credentials uploaded.

## Actual current Pages fixture
| Ref | Commit | HTML SHA256 |
|---|---|---|
| initial fixture v1 | d5bae219aa70ffbf1f59d4fd3c6a8e635a8118f8 | 7257d6d705ad7d5032e07b1741385e5419ff59931a4bb532064bcab559efab0e |
| fixture v2 | d05ba1e8a276579afe5ff4aa3a663ff0ddd98679 | 6150d804a8198eb614b1fb5f5bd265174f8b723634cc54d29fba95e5e76b94e6 |
| gh-pages / restored v1 | d005e95c662d5118625e971ee8a3127fad5d01e2 | 7257d6d705ad7d5032e07b1741385e5419ff59931a4bb532064bcab559efab0e |

Exactly index.html (999 bytes, UTF-8) and empty .nojekyll. No game/audio/external requests. noindex is advisory, not access control. Synthetic localStorage key last-two.pa095.fixture.v1, value PA095-OK; clear only that key. Prior local fixture bundle has a different root and is superseded for remote operations; do not push its commits to this branch.

## Operator activation
Settings > Pages > Build and deployment > Deploy from a branch > gh-pages > /(root) > Save; confirm Enforce HTTPS where available. Never select main. Confirm the Pages workflow and stable HTTPS URL https://blacksmith-tombokiri.github.io/last-two-free/ serves exact fixture v1 decoded HTML hash above. If Pages does not deploy, inspect build status and author/trigger requirements before making further changes; GITHUB_TOKEN pushes do not automatically trigger Pages builds. 2026-12-17: operator saved Pages settings; observed live status, branch gh-pages, /(root), default domain, Enforce HTTPS checked. Pages run 50028652501 build/deploy/report jobs all succeeded. Opened fixed HTTPS URL in Chrome; fixture v1 displayed with game unpublished. Save -> PA095-OK; reload -> PA095-OK; separate new tab -> PA095-OK; clear fixture key -> Not saved; reload -> Not saved. No game data changed. At initial activation, browser restart and exact served decoded-body SHA256 had not yet been verified; the restored v1 live hash was verified subsequently (see below).

For future fixture tests, save PA095-OK, reload/reopen and verify persistence. Create each update or rollback commit with the actual current remote fixture as parent, verify two-file tree/hash, and advance with no force. Verify served hash, displayed version and preserved fixture value after each change; clear only fixture key after testing. Initial game release must use verified current fixture head/hash as parent/previous SHA in pages-release.py with exact artifact approval and real-game regression. Fixture is not game approval.

## Live update and rollback — 2026-12-17
- Saved synthetic PA095-OK in live v1. Created v2 from current gh-pages head; only changed displayed fixture version. Verified remote HTML SHA256 and empty .nojekyll. Advanced ref without force, expected head checked. Chrome reload showed fixture v2 and PA095-OK on unchanged HTTPS URL.
- Created restoration commit with v2 as parent, using original v1 blob. Advanced ref with no force and expected-head check. GitHub comparison v2 -> restoration: 1 ahead, 0 behind, one changed file. Initial v1 -> restoration: 2 ahead, 0 behind, no changed files. Restored remote HTML blob and bytes identical to initial.
- Chrome reload and separate new tab both showed fixture v1 and PA095-OK. Cleared only fixture key, reload showed Not saved. Actual game data not used. Full browser restart not tested.
- One-time read-only Actions workflow commit f31ae6f3ca309f981490ca8777f15f53e603e971, run 50030924336 succeeded: HTTP 200, exact HTTPS URL, identity response, 999 bytes and original SHA256. Removed workflow in 148a501fc4c24942ebc195a023040295c6fb16a6. No persistent workflow, no game deployment. Intermediate v2 was confirmed visually and by Git blob/hash, but its live HTTP response bytes were not captured before restoring; do not claim exact served v2 hash.
- Initial real-game deployment must now use restoration commit d005e95c662d5118625e971ee8a3127fad5d01e2 and original SHA256 as explicit parent/previous hash, after rechecking head and all approval gates. The fixture operations did not modify main; this document is for source-side integration only.

## Next
PA-09.6 PostHog only, Terms 1.1 and consent review. PA-09.7 regenerate full optimized candidate, run real-game validations, obtain exact release approval before push.

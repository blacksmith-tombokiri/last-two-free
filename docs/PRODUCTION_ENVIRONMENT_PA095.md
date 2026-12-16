# PA-09.5 PRODUCTION ENVIRONMENT
2026-12-16 / preparation only. Operator selected existing public repository and fixed URL. No actual Pages configuration or deployment in this task.
 
## Status audit
- Repository blacksmith-tombokiri/last-two-free, visibility public, admin/push permissions confirmed by connector, default main. main 63dba1bfcff601753f86708223004cf05af6fdd3, push CI 49806110358 success. gh-pages branch search empty.
- public-build-policy.json BLOCKED. No game, audio, private archive, release candidate or credentials uploaded.
- Available GitHub connector cannot create a parentless commit (parent_sha required) or configure Pages. Do not create gh-pages from main. Use operator-authenticated Git push with independent history instead.

## Synthetic fixture handoff
Local standalone Git bundle last-two-pages-fixtures.bundle (provided separately to operator), no dependencies on development history. Each commit has exactly index.html and empty .nojekyll, HTML 1520 bytes. No game/audio/external requests; noindex is advisory, not access control. Only key last-two.pa095.fixture.v1 used, fixed value PA095-OK; delete only that key. 
| Ref | Commit | HTML SHA256 |
|---|---|---|
| fixture-v1 | 1bed33027bebb4437046a4ba50f12d0178b5f76b | 153aaa5a400ae9b9b71c98410c12755d1d5ddabc77117a5888aa4d8952240cf9 |
| fixture-v2 | 49a0f1dae7caf9cf5118e3eb05f500f5bf7c83ec | 652931c42056a2494b0583fb4ee2fec135dbf3991acbddfac858faeccaef438e |
| fixture-rollback | ddfa77a07f1556bd939980aa3f1a1855954c526e | 153aaa5a400ae9b9b71c98410c12755d1d5ddabc77117a5888aa4d8952240cf9 |

Bundle verified locally, root has one commit, local bare Git remote accepted v1 -> v2 -> rollback in order without force; exact trees and HTML hashes verified at each step. Browser localhost access blocked by environment (ERR_BLOCKED_BY_ADMINISTRATOR); native persistence not tested. No remote push performed.

## Operator activation
In a separate directory (not development checkout), clone the bundle after download:
```sh
git clone --branch fixture-v1 last-two-pages-fixtures.bundle last-two-pages-test
cd last-two-pages-test
git remote add production https://github.com/blacksmith-tombokiri/last-two-free.git
git ls-remote --heads production refs/heads/gh-pages
```
Proceed only if ls-remote succeeds and returns no branch. With explicit operator authorization, push just fixture-v1:
```sh
git push production refs/heads/fixture-v1:refs/heads/gh-pages
```
Settings > Pages > Build and deployment > Deploy from a branch > gh-pages > /(root) > Save; confirm Enforce HTTPS where available. https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site . Never select main. Check Pages workflow success; confirm fixed HTTPS URL serves v1 and exact decoded HTML SHA256. If GitHub does not publish due to author verification, use an operator-authored fixture commit on top of the same branch, without modifying HTML, and record new head before preparing subsequent commits. Do not force push. Do not move to next step until current version verified.

On v1 click save and verify OK. Then push refs/remotes/origin/fixture-v2:refs/heads/gh-pages and verify new page version, hash and existing test value after reload. Then push refs/remotes/origin/fixture-rollback:refs/heads/gh-pages and verify original page hash and test value. These refs exist after normal bundle clone; inspect before use. If remote head differs from planned parent, stop and review. Clear fixture key only after test. Test actual browser persistence across restart as well; no real game saves tested. Actual setup, HTTPS, live hash, update/rollback and persistence remain pending. Initial game release must use current fixture head and hash as explicit parent/previous SHA in pages-release.py, with full approval and real-game regression; fixture is not game approval. No PostHog traffic or settings yet.

## Next
PA-09.6 PostHog only, Terms 1.1 and consent review. PA-09.7 re-generate full optimized candidate, run real-game validations, obtain exact release approval before push. 

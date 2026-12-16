# PA-09 PUBLIC RELEASE INFRASTRUCTURE
2026-12-16 / local preparation only. Public gate remains BLOCKED. No deployment.

## Maintainability audit
- build-manifest.json assembles 90 ordered classic JS parts and 2 CSS files; never edit generated HTML. FEATURE_INDEX and AGENTS.md are the entry points. jsfrag files are not independent modules.
- 56 originals classified separately from source; 12 audio originals private/hold. Current build uses 55 embedded references plus license text. CI source checks are separate from actual browser regression. No raw asset supply to public CI.
- build-public.py validates the current source restoration and exact approved artifact SHA256. Approval is per artifact, not permanent permission for all revisions. New hashes require new approval. Do not directly patch an approved HTML file.
- Existing output names are fixed and refuse overwrite; prior release-candidate archival and deployment/rollback procedures were missing. PA-09 provides a local one-command candidate builder and archive; existing gate and gameplay unchanged.
- Save formats LAST-TWO-RM-save and LAST-TWO-RM-career v1; keys last-two.rm.save.v1 and last-two.rm.career.v1. Optimistic conflict and readback checks exist. CPU/replay compatibility and schema migration must be tested before updates and rollback. 8 MiB/2 MiB app limits do not guarantee actual browser quota.

## Local release candidate manager
Prerequisites: current source checkout, verified assets/public and assets/private, Python, FFmpeg/ffprobe with relevant codecs, fontTools and Brotli. Browser tests use tests/requirements.txt. Measured baseline Python 3.13.5, FFmpeg 7.1.5, fontTools 4.63.0, Brotli 1.2.0. Other environments may generate different bytes; compare hash, do not assume byte reproducibility.
```sh
python scripts/prepare-release.py prepare rc-0-10-12
python scripts/prepare-release.py verify rc-0-10-12
```
Existing PA-06/07 candidate can be archived with prepare <id> --reuse-existing after validating against current inputs. Fresh prepare copies only allowlisted build source and verified assets into a temporary private directory, runs existing audio/visual builders, runs restoration audit, compares original inputs again, and preserves both stage outputs and reports. Candidate ID is separate from product version. Change source_version in build-manifest.json when releasing a new product version; also review output filename and any intentional compatibility constants, and update CHANGELOG and tests. Do not update baseline_sha256 simply to conceal an unexpected change.

Archive is dist/release-candidates/<id>/:
- index.html (final candidate)
- audio-stage.html (intermediate, never deploy)
- audio-report.json and visual-report.json
- candidate.json (product version, profile, input hashes, validation, file hashes; local status only)
All under ignored dist. Do not upload archive, intermediate, reports, raw assets, or Git history as public website. Keep an independent private backup off the development machine. verify detects inconsistent or accidentally changed bytes; not a signature or authorization, and does not replace restoration validation. A separately trusted approved SHA256 is mandatory for release.

## Release and update runbook
1. Create feature branch from main. Edit only relevant source. Run source CI and relevant browser regression. Merge reviewed PR. No automatic production deployment on main push.
2. On a clean checkout at intended release commit, prepare fresh uniquely named candidate. Record actual commit SHA and candidate SHA256 in review evidence. The manager records build-input hashes, not an independently authenticated Git commit. Run regression against this exact index.html, including save/export/import and older save data.
3. Review provider conditions, credits, consent, browser and archive validation, and authorize exact artifact under existing public-build-policy and asset-policy. This task makes no such approval. If bytes change, require new artifact review.
4. In a disposable checkout at matching release source, restore archive stage files to dist/pa06-local-<profile>/index.html and report.json (audio-stage.html and audio-report.json) and dist/pa07-local-<profile>/index.html and report.json (index.html and visual-report.json). No overwrite; verify archive before copying. Run scripts/validate-release.py --profile opus64 and scripts/build-public.py check; only after explicit approval run scripts/build-public.py public. It writes dist/pa05-public/index.html, never deploys. Existing fixed paths and actual public-success path require further release-stage testing.
5. Hosting decision separate. Prefer artifact-only static host, stable HTTPS origin and URL, deploy only approved dist/pa05-public/index.html. If GitHub Pages is selected, plan/repository visibility must allow the desired setup; do not make the development repo public to enable Pages. Official docs: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site and https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site. Keep raw assets out of deployment and CI. No Pages settings changed here.
6. Use a separate origin for restricted staging, not a public preview containing unapproved audio. Production URL should stay fixed across updates: localStorage is origin-scoped, so changing scheme/host/port loses access to prior data; staging origin should not share production localStorage. No service-worker change in this phase. Verify cache/update behavior on the selected host, reload/new session, and deployed exact bytes. Do not force reload during a game. Check actual issue-report accessibility; private repo Issues may be unavailable to ordinary players. Email remains optional; establish a viable report path before public use.
7. Record deployment time, version, commit, approved hash, previous approved hash, public URL, test results. Tag release source after approval. Preserve at least last known good approved bundle privately; avoid publishing historical artifacts merely because archived. Rollback means redeploying exactly the still-authorized previous bytes at same production URL, then rechecking hash, browser and save compatibility; do not delete/overwrite user data. For rights withdrawal, remove affected artifact instead of restoring a disallowed older one. Actual host rollback/smoke test not yet performed.

## PA-09 local validation
- Source base: main 0aecb0046983827597950c1451ac5a02af1e87a2; PR #15 open at audit. No merge in this task. Tested using PA-08.11 reconstructed build tree, not a complete latest checkout. Existing PA-08.11 six changed build inputs had Git blob matches.
- Existing candidate re-archive + isolated fresh rebuild: both final HTML 8,505,150 bytes, SHA256 81dca1d46faa7103ff7b6d2b506b3dfca47a7a265a24c08dabbc1bb755c138db. All four archived payloads and 161 input fingerprints identical. Restored both intermediate stages in disposable directory and passed existing validate_candidate audit; after a one-line source modification stale candidate rejected. No game source changed for PA-09.
- New eight source-only fixture tests pass (roundtrip, no overwrite, second version, modified HTML, extra file, invalid ID, report mismatch cleanup, symlink output). CI runs test-prepare-release.py. Fresh build tested with opus64 only. No browser persistence, other product browsers, audio listening, hosting/real rollback or public gate approval claimed.
- No public release, no deployment, no private assets or generated HTML committed. PR #15 (candidate evidence) remains separate; merge/review both before final approval.

## PA-09.3 配信先採用決定
GitHub + GitHub Pages + PostHogのみを採用。詳細と可視性確認、配信・復帰・分析導入順序は docs/GITHUB_PAGES_HOSTING_PA093.md。運営者決定により既存last-two-free（Public）を維持し、mainとgh-pagesで開発・配信を分離。FREE URLは /last-two-free/。PROは将来ZIP販売。ソース非公開化・repo改名・新規配信用repo案は撤回。公開ゲートと運営者の最終承認を維持。

## PA-09.4 更新・復帰実装
`docs/PAGES_UPDATE_ROLLBACK_PA094.md`。配信対象は既存repoのgh-pages。`scripts/pages-release.py` は公開承認済み成果物のみをローカル配信用コミットにする。初回独立履歴、更新・復帰は現headを親にして非force push。実Pages設定と配信は別。公開BLOCKED。

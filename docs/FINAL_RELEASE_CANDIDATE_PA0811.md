# PA-08.11 FINAL RELEASE CANDIDATE
2026-12-16 / Ver.0.10.11 / Terms 1.0 / opus64
Status: VERIFIED_LOCAL_CANDIDATE_NOT_APPROVED

## Source and artifact
- Main: 0aecb0046983827597950c1451ac5a02af1e87a2; source CI 49768959208 passed.
- User-supplied source ZIP base 961a85fdc27c98994261259e42acb1a7110841ce. Compared with main: 20 changed files. Reconstructed six changed build inputs and verified each Git blob against main: optimize-audio.py a9de42089348226190686ff8dc47339649661f2a; optimize-visual.py 5de297f450b08df3caabfcafbdfcf6f5ac783a3b; sound.js acb19f14d7fbbc9611d4cfc412edc32836aa5833; rotation-bgm.js 3953dcb4cbb1824daee37fc2ae00b259fb5beb29; terms-preview.js 136d6b2e5427c4e601c792456919afcfac49fbcd; build-public.py 0c4b4b3fbd63a5adde102f4a7f0c6e71963f9c78. Other changes are docs/tests/CI/approval ledger, not build inputs. Local source ZIP is not a complete new checkout; latest approval state separately verified via GitHub.
- Original assets 56/56 size and SHA256 matched inventory 8dc20b4349e62a2cfdcb0b78cc92826ec890d644. Derived BGM5 + visual42; restoration audit PASS.
- Baseline 22,851,894 bytes; PA-06 13,659,083 bytes; PA-07 RC 8,505,150 bytes (62.8% reduction).
- RC SHA256: 81dca1d46faa7103ff7b6d2b506b3dfca47a7a265a24c08dabbc1bb755c138db
- Artifact content verification passed with synthetic approval input for exact version 1.0, empty private email and hash. This is not actual release approval.

## Verification
Chromium 144.0.7559.96, FFmpeg 7.1.5, fontTools 4.63.0.
- Actual RC smoke: consent gate/decline/Escape/start/reopen/save 1.0; desktop layout 1024/1280/1920 widths; all 5 BGM loops; 35 BGM/SE playback pairs; 7 volume setting sequences; normal game + RM four games, replay and mock save restoration. 5 games, 674 progression steps.
- Terms fixture: current 1.0, older PA-04, previous PA-08.5, blocked storage, new visitor: 5/5 pass.
- RM unit 15,712 assertions, conditions 5,484 assertions, career unit 21 checks. RM representative integration 6 sets/24 games (STANDARD/LONG × network 25k/30k/M-league; tie/sticks fixtures), 49 hands, 5,169 steps. Total unit/conditions/integration/career-unit assertions 63,338.
- Separate career actual RC UI test: 4 matches/464 steps, compact record, filters, deduplication, backup JSON, reset, explicit restore, duplicate import, resume without duplicates. 12 cases passed. All three browser suites zero page errors. Total 33 games, 6,307 progression steps.
- BGM true peaks -2.1/-4.2/-2.4/-4.2/-2.5 dBTP; duration differences all 0 ms; RMS gain near -5dB. Mix bound 0.81, SE unchanged 7.
- Source CI covers source unit tests and CPU fixed fixtures; the above actual RC tests are local, not CI.

## Remaining conditions
- Product Chrome/Edge, Firefox and Safari not tested; Chromium is only a proxy for Blink. Android/iPhone excluded.
- Native local HTTP persistence blocked by administrator; mock storage only. Actual output/listening/transient peaks not measured. Not exhaustive endurance/all rule combinations.
- Operator approved 12/12 embedded audio; 12/12 raw held; official binary identity 0/12 verified. Legal specialist review skipped at operator instruction. Provider terms and operational violation response remain applicable.
- asset-policy and public-build-policy remain BLOCKED; no approved artifact hash or final publication authorization recorded. No deployment. HTML/audio/fonts not added to Git or shared. Final public release separately authorized.

# PA-09.7 FINAL RELEASE APPROVAL — partial review
2026-12-18 / Ver.0.10.11 / Terms 1.1 / opus64
Status: VERIFIED_LOCAL_CANDIDATE_NOT_APPROVED; actual-candidate browser regression pending.

## Operator decisions
- Terms Ver.1.1 candidate approved as formal release terms; this does not grant optional telemetry consent.
- Initial game release with analytics disabled; separate reviewed activation only. No actual event sent in this review. No private contact currently configured.
- Exact game artifact approval and publication authorization remain separate and have not been obtained. All publication gates remain BLOCKED.

## Candidate
- Source main 3b472e019377093503e130fefc64aa1386a30601, source CI #196 successful. Reconstructed from source ZIP base 961a85fdc27c98994261259e42acb1a7110841ce plus 60 changed/added main files; fetched at exact main SHA and checked Git blob hashes.
- 56/56 original assets checked against inventory SHA256 and size; 44 public candidates / 12 private. Audio audit 12/12 operator-approved embedded use, 12/12 raw held; official binary identity 0/12 verified. Prior legal specialist review waived by operator; no legal compliance certification.
- 22,885,740 bytes baseline -> 13,692,929 bytes audio -> 8,558,848 bytes final candidate (~62.6% reduction).
- SHA256: 455ee8ff05cdd5894e5c1c77aacaf6617d44336c8ce3ba683183fe7eced8ecd2
- FFmpeg 7.1.6, fontTools 4.57.0/Brotli 1.1.0. 5 BGM derivatives + 42 visual derivatives; exact original game source restoration PASS. All 7 SE unchanged, background unchanged. True peaks -2.1/-4.2/-2.4/-4.2/-2.5 dBTP.
- Exact content verifier PASS with synthetic approval input only (Terms 1.1, no private contact and exact candidate SHA). No approval gate altered. CSP connect-src 'none', default analytics enabled=false, preview-1-1, empty project token.
- Source-only retests: analytics 62/62, brand 2/2, public build 21/21, release restoration 9/9, Pages 10/10. Synthetic analytics dry run 18 events/15 types; ingestion not attempted. Audio mix 30,603 setting pairs passed.
- Candidate retained privately by operator in ChatGPT Library, not in Git or public Pages.

## Outstanding before final approval
- Exact candidate Chromium browser regression (including native/local storage, mandatory terms/optional consent separation, gameplay/replay, RM and career persistence, visual and audio playback). Chromium launcher was present but browser executable absent in current build environment. No actual-candidate browser pass claimed.
- Product Chrome/Edge/Firefox/Safari and mobile compatibility not revalidated. Prior PA-08.11 actual candidate tests were on a different artifact and cannot substitute for this pass.
- Review remaining rights limitations and reporting process. For later analytics activation, finalize private inquiry/contact, notice and applicable obligations, confirm PostHog settings, update consent revision and obtain fresh optional consent.
- Before any initial real-game Pages deployment, recheck fixture rollback parent/previous hash per PA-09.5, approve exact candidate, record all gates and verify live response bytes. No deployment or telemetry activation performed.

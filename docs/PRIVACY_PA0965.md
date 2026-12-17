# PA-09.6.5 TERMS & PRIVACY
2026-12-18 / source-only Ver.1.1 candidate; operator review pending. Prior approved Ver.1.0 remains historical approval. Actual analytics disabled. No release approval or publication.

## Implementation
- Terms 1.1: article 3 replaces blanket no-transmission statement with distinction between local game data and separately opted-in usage events. Other articles and material credits retained. Important version update forces new mandatory Terms consent. Terms consent never opts into analytics.
- One privacy notice in src/index.template.html, reused in src/ui/terms-preview.js at initial/reopened Terms dialog and in OPTIONS ahead of optional consent. Covers purpose, event/data categories, random browser/activity IDs, server/network metadata, PostHog US recipient, retention plan, safeguards, withdrawal and deletion limits, foreign system and provider links, private inquiry limitation.
- Preview revision preview-1-1 invalidates prior preview-v1 grants. Every preview-* revision cannot transmit even if enabled flag is set accidentally. Real activation requires a separate reviewed consent revision, explicit enable/config and current Terms 1.1 consent in localStorage, checked again before each capture. Current transport remains disabled, token absent, CSP connect-src 'none'. No migration of preview grants. Public policy remains BLOCKED. Public artifact validation for approved 1.1 requires notice and independent controls, as well as existing SHA/version and approval checks.

## Before actual activation (PA-09.6.6 / final review)
- Confirm actual US PostHog project and contract/DPA, applicable privacy requirements and classification, plan/retention, disable IP storage, GeoIP enrichment and person profiles, confirm no session recordings/AI features or extra event properties; inspect received data. Free-plan one-year standard event retention is documented, not yet confirmed for the project. No guarantee of complete anonymity. IP/HTTP headers necessarily reach recipient. No exact retention promise until checked.
- Preserve earlier decision not to publish a personal email. Confirm a private contact/process for data questions and applicable rights requests (operator approval needed); do not ask users to post IDs/PII in public issues. Do not promise deletion automatically upon withdrawal, or claim a working contact before verification. Revise notice with confirmed details and obtain fresh optional consent before enabling. Terms/privacy approval and final artifact approval remain distinct.
- Applicability of APPI foreign-transfer requirements (including legal classification of data and recipient relationship) and telecommunications external-transmission rules depends on actual operation. This draft is not a legal compliance certification. For youth unable to understand consent, ensure appropriate guardian involvement if required.

## Sources reviewed 2026-12-18
- https://www.ppc.go.jp/all_faq_index/faq2-q5-8/ and https://www.ppc.go.jp/personalinfo/legal/guidelines_offshore/ (foreign-transfer disclosure and consent)
- https://www.ppc.go.jp/all_faq_index/faq1-q8-3/ (personal-related information applicability)
- https://www.ppc.go.jp/enforcement/infoprovision/laws/CCPA/ (US federal/state framework)
- https://laws.e-gov.go.jp/law/360M50001000025/20250701_507M60000008065 (外部送信の情報・送信先・目的)
- https://posthog.com/privacy ; https://posthog.com/dpa ; https://posthog.com/subprocessors (provider documents; applicability to actual contract not verified)
- https://posthog.com/docs/privacy/data-storage (IP discard and transformation settings)
- https://posthog.com/product-analytics/pricing (free-plan vs paid retention)

## Validation
Source-only Node synthetic and release gate tests; fixture Chromium tests use synthetic HTML, storage and interception, no actual game assets or network analytics. Existing full-material browser test updated for 1.1 but must be run with rebuilt authorized local asset overlay at future release validation.

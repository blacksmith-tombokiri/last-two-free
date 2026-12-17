# PA-09.6.7 ANALYTICS DASHBOARD
2026-12-18 JST. PostHog US project last-two-free (824775). Dashboard 2523493, LAST-TWO FREE Product Analytics, private (is_shared=false), pinned. https://us.posthog.com/project/824775/dashboard/2523493

## Purpose
Keep FREE enjoyable and learn which features and modes to improve next. No production activation, new events, tracking or plan changes. Original starter dashboard retained unchanged. The dedicated dashboard must be used for product decisions; default dashboard may include QA/provider events. Metrics are local working definitions, not approved Data Catalog metrics (catalog empty on inspection).

## Saved tiles
| Insight | Short ID | Tile ID |
|---|---|---|
| 起動ブラウザ数（日別） | 2lrxxQTl | 17755647 |
| 起動 → 対局開始 → 完了 | EhJgFkca | 17755646 |
| 対局モード別の開始件数 | f8MugBb2 | 17755648 |
| 対局開始・完了・明示中断 | TN2ckgfE | 17755649 |
| 対局単位の24時間完了率 | 8gdgvyrL | 17755673 |
| 再訪（D1〜D30） | 1ReH2Wjg | 17755650 |
| 訓練テーマ別の開始・完了 | Q5RMuTj1 | 17755651 |
| RM形式別の開始・再開・完了 | YewER5OX | 17755653 |
| メニュー選択 | Qnr4ScJX | 17755652 |
| 補助機能の利用件数 | Nboa5kT3 | 17755654 |

Default rolling 30 days (project timezone Asia/Tokyo). Ten tiles; native trends (7), funnel (1), retention (1), and activity-matched table (1). Exact event names only: app_open, menu_select, game_start, game_complete, game_abandon, rotation_start, rotation_complete, rotation_resume, training_start, training_complete, replay_open, share_use, career_view, help_view, settings_change. No all-events queries, automatic SDK events, raw location, or QA prefix. No production data as of setup; zero/empty is expected, not a user behavior conclusion.

## Interpretation
- Daily launch IDs: exact distinct_id count on app_open; not actual people or all play days. Opt-out/re-opt-in, storage deletion and multiple browsers may split IDs. Standard funnel ordered app_open -> game_start -> game_complete within 24h; evaluates PostHog actor conversion, not the same individual game. Standard day retention app_open -> app_open (first-time cohort in selected range), D1-D30 noncumulative; verify personless actor semantics and meaningful data after public launch. Younger cohorts do not yet have full D30 exposure.
- Game mode starts and start/complete/explicit-abandon counts use only general game events. Training and RM overlap with individual games; do not sum these families. RM set resume is separate from new starts. Page closure/unmatched starts are not explicit abandonment; no inferred quit.
- Activity outcome table: rolling 30 days hard-coded, starts more than 24h old; group by distinct_id and activity_id, classify complete within 24h, else explicit abandon within 24h, else unconfirmed. Excludes absent activity IDs and unobserved starts; consent changes/network loss prevent inference of actual quit. Denominator is observed mature starts, not all games. Fixed SQL date window does not follow dashboard date overrides. Completion percent undefined when no starts, not 0%. Query:
```sql
SELECT mode AS game_mode, count() AS starts, countIf(completed > 0 AND complete_at >= start_at AND complete_at <= start_at + INTERVAL 24 HOUR) AS completes, countIf(abandoned > 0 AND abandon_at >= start_at AND abandon_at <= start_at + INTERVAL 24 HOUR AND NOT (completed > 0 AND complete_at >= start_at AND complete_at <= start_at + INTERVAL 24 HOUR)) AS explicit_abandons, starts - completes - explicit_abandons AS unconfirmed, round(100.0 * completes / nullIf(starts, 0), 1) AS completion_percent
FROM (
 SELECT distinct_id, properties.activity_id AS activity, argMinIf(properties.game_mode, timestamp, event = 'game_start') AS mode, countIf(event = 'game_start') AS started, minIf(timestamp, event = 'game_start') AS start_at, countIf(event = 'game_complete') AS completed, minIf(timestamp, event = 'game_complete') AS complete_at, countIf(event = 'game_abandon') AS abandoned, minIf(timestamp, event = 'game_abandon') AS abandon_at
 FROM events
 WHERE timestamp >= now() - INTERVAL 30 DAY AND timestamp <= now() AND event IN ('game_start','game_complete','game_abandon') AND isNotNull(properties.activity_id) AND properties.activity_id != ''
 GROUP BY distinct_id, activity
 HAVING started > 0 AND start_at <= now() - INTERVAL 24 HOUR
)
GROUP BY mode ORDER BY starts DESC LIMIT 20
```
- Training theme, RM format, menu, replay/share/career/help/settings usage prioritize UX improvements; counts are actions, not unique people. Entry source unavailable in actual app wiring; no referrer/country tracking, paid upsell metrics, or consent-rate estimates.
- Operating review: after launch verify real browser opt-in and data; weekly compare mode demand, first-play progression, 24h outcomes, D7/D30 as cohorts mature, and feature usage. Small samples descriptive only; investigate unknown outcomes before design changes.

## Validation
All 10 saved tiles read back and executed without reported errors; exact 15-event union and independent QA-exclusion confirmed, no production events shown. Created 12-column non-overlapping layout, private/pinned status confirmed via API; visual browser rendering not independently inspected. Custom 24h outcome SQL validated on read-only production empty result, then on prior isolated QA run with maturity cutoff removed: normal 1 start / 0 completion / 1 explicit abandon; training 1 start / 1 completion / 0 explicit abandon. No additional sends, no QA changes or dashboard pollution. Funnel and retention have no production cohort yet; revalidate with real consenting events after activation.

## Billing and release boundary
Read-only billing overview: free plan, product analytics allocation and usage limit 1,000,000 events/month, reported usage 0 (billing counter may lag QA ingestion), 1 project, retention 12 months. No subscription, spend cap, billing or project changes. Monitor usage from Billing, including QA. No automated outbound subscriptions/alerts. No token, source runtime, CSP, public-build gate, main or gh-pages changes. PA-09.6.7 dashboard construction complete; cumulative PR #23 review/merge and PA-09.7 release approval remain separate. Actual production analytics activation still requires separate operator approval, legal/notice, re-consent and full real-game regression.

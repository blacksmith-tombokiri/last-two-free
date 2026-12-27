# 機能索引（Ver.0.10.11）

PA-10.11 — PC・スマホ共通卓

- `src/ui/table-25d.js` で既存の牌面と卓布を読み、表示用DOMから描画。手牌の入力は元のボタンに返す。打牌・副露は `src/ui/live-flow.js`、再生は `src/replay/viewer.js`。
- 幅1000px以下または高さ550px以下では `src/ui/compact-{menu,setup,options,results}.js`、それ以外は `src/ui/desktop-panel.js`。対応するCSSは `src/styles/`。入力の初期値は画面幅と独立し、保存設定を優先。
- 最終戦開始時は `src/ui/config-options.js` の releaseMatch で旧結果を閉じる。通常・スキップ・演出なしの確認は素材付きローカルHTMLに対して `python scripts/test-responsive-table.py HTML_PATH --intro play` を実行し、play を skip / off に替えて繰り返す。Playwright Chromiumを使用。

PA-09.8.2 — 公開版は build-manifest.json の public_version / public_date を表示。開発用メニューはオフライン開発ビルド限定。規約・フッターの著作権表示と素材表記を整理。

PA-09.8.1 — 正方形の卓とCPU手牌・副露牌のサイズ統一。

PA-09.7.5 — 対局・REPLAYの全席で河を4段目まで通常サイズに統一。

PA-09.7.4 — REPLAYの旧版案内を削除。最終結果の通常操作は3・2・2の7項目。自動保存の再試行は失敗時のみ。

PA-09.7.3 — HOW TO PLAY の段落整理・戦略6テーマの集約、ROTATION MATCH の表示名とダウンロード名の統一。JSON形式と局面コードは維持。

必要な実装と試験だけを開く。

| 機能 | 主な実装 | 検証 |
|---|---|---|
| ビルド・起動 | build-manifest.json, scripts/build-offline.py, src/index.template.html, src/ui/bootstrap.js, src/core/init.js | scripts/check-source.py, scripts/check-syntax.py |
| 麻雀ルール・精算 | src/core/rules.jsfrag, src/core/scoring.jsfrag, src/core/engine-factory.jsfrag | tests/compatibility/match.js, tests/rotation/conditions.js |
| 通常対局・トレーニング | src/modes/normal.js, src/modes/training.js, src/core/freeplay.jsfrag | scripts/test-compatibility.py |
| CPU | src/cpu/policy.jsfrag, src/cpu/rotation-policy.jsfrag, src/cpu/rotation-v2.jsfrag, src/cpu/rotation-v31.jsfrag〜rotation-v35.jsfrag | scripts/benchmark/rotation-v35-test.cjs, test-current-v35.cjs（同ディレクトリ） |
| 研究CPU | src/cpu/rotation-v36*.jsfrag, src/cpu/rotation-v37*.jsfrag | 研究用スクリプト・アーカイブ |
| RM条件生成・座席 | src/modes/rotation/scenario.js, constants.js | tests/rotation/unit.js, scripts/test-rotation.py |
| RM全4戦・総合精算 | src/modes/rotation/session.js, match-bridge.js, standings.js | tests/rotation/integration.js, scripts/test-rotation.py |
| 条件ナビ | src/modes/rotation/conditions.jsfrag, src/ui/rotation/live.js | tests/rotation/conditions.js, scripts/test-rotation-ui.py |
| RM UI | src/ui/rotation/controller.js, setup.js, live.js, results.js | scripts/test-rotation-ui.py |
| 保存・コード | src/modes/rotation/save-store.js, scenario-code.js, src/ui/rotation/persistence.js | scripts/test-rotation-persistence.py, scripts/test-rotation-persistence-long.py |
| 牌譜・RM一括保存 | src/replay/codec.js, rotation-adapter.js, viewer.js, src/ui/rotation/results.js, src/ui/config-options.js, table-review.js | scripts/test-paipu-export.cjs, scripts/test-rotation-persistence-long.py, 旧HTML明示の互換試験 |
| 戦績 | src/modes/rotation/career.js, career-store.js, src/ui/rotation/career-view.js | scripts/test-rotation-career.py |
| 実況 | src/commentary/rotation/, src/ui/rotation/commentary.js | scripts/test-rotation-commentary.py, scripts/test-rotation-commentary2.py |
| 音響 | src/effects/sound.js, rotation-bgm.js, src/ui/rotation/bgm.js | scripts/test-rotation-bgm.py |
| 裏ドラ・最終演出 | src/ui/rotation/ura-drama.js, final-presentation.js, src/styles/rotation-final.css | scripts/test-rotation-ura.py, scripts/test-rotation-final.py |
| OPTIONS・操作 | src/ui/config-options.js, live-controls.js, navigation.js, render.js | scripts/test-compatibility.py |
| 開発用保存・RM再現検証 | src/index.template.html, src/ui/render.js, src/ui/rotation/persistence.js | scripts/test-dev-tools.cjs, scripts/test-rotation-persistence.py |
| 保存・読み込みの表記とHELP | src/index.template.html, src/ui/rotation/persistence.js | scripts/test-dev-tools.cjs |
| 保存機能の統合回帰 | scripts/test-save-regression.cjs, scripts/test-save-regression-browser.py | CI・素材付きローカルHTML指定可 |
| 戦績・設定バックアップ | src/ui/navigation.js, src/ui/rotation/career-view.js, src/modes/rotation/career-store.js | scripts/test-backup.cjs, scripts/test-rotation-career.py |
| 耐久・診断 | src/diagnostics/, scripts/test-endurance.py, tests/endurance/ | scripts/test-endurance.py lifecycle/regression |

## PA-02 素材管理
`asset-policy.json` / `scripts/manage-assets.py` / `docs/ASSET_MANAGEMENT.md`。既存ビルドはローカル専用。

## PA-05 公開専用ビルド
`public-build-policy.json` / `scripts/build-public.py` / `scripts/test-public-build.py` / `docs/PUBLIC_BUILD_SYSTEM.md`。公開ゲートは保留。候補の共有不可。

## PA-06 音源軽量化
`scripts/optimize-audio.py` / `scripts/test-audio-optimization.py` / `docs/AUDIO_OPTIMIZATION.md`。ローカル候補専用。PA-08.6でBGM符号化前−5dB、トゥルーピーク基準・旧候補拒否を追加。PA-08.8で src/effects/sound.js / rotation-bgm.js に共通音量予算、scripts/test-audio-mix.cjs に設定・遷移テストを追加。

## PA-07 画像・フォント軽量化
`scripts/optimize-visual.py` / `scripts/test-visual-optimization.py` / `scripts/test-visual-candidate.py` / `docs/VISUAL_ASSET_OPTIMIZATION.md`。ローカル候補専用。

## PA-08 公開前総合監査
`scripts/validate-release.py` / `scripts/test-release-validation.py` / `docs/PUBLIC_RELEASE_VALIDATION.md`。候補の整合性確認と公開承認は別。

## PA-08.2 規約と権利報告
`src/ui/terms-preview.js` / `scripts/build-terms-preview.py` / `scripts/test-terms-preview.py` / `docs/RELEASE_TERMS_AND_REPORTING.md` / `docs/PROVIDER_REVIEW_PA082.md`。

利用規約Ver.1.0を運営者確定。規約表示・同意版の厳密照合は scripts/build-public.py、回帰試験は scripts/test-public-build.py。公開承認は別。

## PA-08.10 音源利用承認
`audio-clearance.json` / `scripts/check-audio-clearance.py` / `docs/PROVIDER_REVIEW_PA082.md`。運営者承認と公式原本照合・公開承認を区別し、原音非公開を維持。

## PA-09.4 配信更新・復帰
`scripts/pages-release.py` / `scripts/test-pages-release.py` / `docs/PAGES_UPDATE_ROLLBACK_PA094.md`。公開ゲート付きローカル配信コミット生成、実配信は別承認。

## PA-09.4.1 ブランド・メニュー
`src/styles/brand-menu.css` / `src/index.template.html` / `scripts/test-brand-menu.py` / `docs/BRAND_IDENTITY_PA0941.md`。メニュー限定CSS、正式ロゴ派生画像、ファビコン。PWA未実装。

## PA-09.6.2 利用状況計測基盤
`src/analytics/core.js` / `scripts/test-analytics-core.cjs` / `docs/ANALYTICS_CORE_PA0962.md`。独立ファクトリ、15イベント/定型値のみ、同意未取得は通信・ID生成なし。現時点ではビルド未組込、実送信なし。

## PA-09.6.3 計測イベント接続
`src/analytics/events.js` / `src/analytics/boot.js` / `scripts/test-analytics-events.cjs` / `docs/ANALYTICS_EVENTS_PA0963.md`。15イベント接続、現段階は無効。実サービス接続なし。

## PA-09.6.4 計測同意管理
`src/analytics/consent.js` / `src/analytics/boot.js` / `scripts/test-analytics-consent.cjs` / `docs/ANALYTICS_CONSENT_PA0964.md`。任意・初期OFF、OPTIONS選択、別タブ同期、撤回・再同意、準備版許可は送信不可。

## PA-09.6.5 規約・プライバシー通知
`src/ui/terms-preview.js` / `src/index.template.html` / `src/analytics/consent.js` / `docs/PRIVACY_PA0965.md`。規約1.1候補、任意同意と分離、通知共有、現行規約・同意世代確認、送信無効。

## PA-09.6.6 計測検証
`scripts/validate-analytics-live.cjs` / `scripts/test-analytics-browser.py` / `docs/ANALYTICS_VALIDATION_PA0966.md`。QA専用イベント名・実行ID、合成通信、ネイティブfetch/CORS、実送信は手動・明示承認のみ。

## PA-09.6.7 分析ダッシュボード
`docs/ANALYTICS_DASHBOARD_PA0967.md`。PostHog専用10タイル、正規15イベントのみ、QA除外。実利用未計測、本番送信無効。

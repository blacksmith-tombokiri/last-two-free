# LAST-TWO Ver.0.10.11 | GITHUB MIGRATION FOUNDATION

RM第1〜3戦 condition-v16、第4戦 rotation-v3.5（ROTATION CPU v3）。ゲーム本体・旧CPU・牌譜/セーブ形式・素材は0.10.10と同じ。今回は開発資産分離、版数、開発・試験基盤を更新。一般公開は未実施。

## 最短の開発手順
1. CORE ZIPを展開。`AGENTS.md`、`docs/FEATURE_INDEX.md`、`ROADMAP.md` を確認し、必要なソース・試験だけ読む。
2. Python 3.12+ と Node.js 22 を用意。素材なしで `python scripts/check-source.py`、`node scripts/benchmark/rotation-v35-test.cjs`、`node scripts/benchmark/rotation-v35-special-fixtures.cjs`、`node scripts/benchmark/test-current-v35.cjs` が実行可能。
3. ASSETS ZIPを同じディレクトリへ展開（`src/assets/`）。`python scripts/check-assets.py` で照合し `python scripts/build-offline.py` → `dist/LAST-TWO-v0.10.11-offline.html`。
4. `python -m pip install -r tests/requirements.txt`、`python -m playwright install chromium`。`python scripts/run-regression.py`（スモーク）、`python scripts/run-regression.py --full`（通常64対局・RM代表6シリーズ等の現行回帰）。ログは `.test-results/`。必要なら環境変数 `CHROMIUM_PATH` でChromium指定。

## PA-02 素材管理
`docs/ASSET_MANAGEMENT.md` を参照。公開候補44素材、制限付き音源12素材を分離。旧overlayから `python scripts/manage-assets.py split-legacy`、分離素材から `python scripts/manage-assets.py stage`。公開用ビルド機構はPA-05を参照（公開保留）。

## GitHub
`docs/GITHUB_SETUP.md` を参照。生成HTML・研究結果・個人セーブ・素材は通常Git管理外。ソースCIはpush/PRで自動実行。素材付き全回帰はローカルで実行するか、許諾確認後に非公開リポジトリで素材を用意して手動実行。素材の供給は未設定。Pages公開・Release配布は再配布許諾確認後の別工程。

## 研究アーカイブ
RESEARCH ZIPは旧版の除外ファイルと変更前ファイル。通常開発では展開しない。元版の再構成方法は `docs/GITHUB_SETUP.md`。旧研究ランナーや計画、結果は保管。`scripts/test-release-01010.py OLD_HTML`、`scripts/test-rotation-v*.py OLD_HTML` は旧HTMLを明示する互換性試験。`test-rotation-cpu.py` 等の旧研究試験は旧データを必要とする。

## 仕様・残課題
`docs/ARCHITECTURE.md`、`docs/FEATURE_INDEX.md`、`docs/ROTATION-MATCH-requirements-v1.0.md`、`docs/RM-ROTATION-V35.md`。RMの未完了戦は戦頭から再開。実ブラウザ永続保存、512対局・8時間耐久、全特殊精算、素材許諾は残課題。

## PA-05 公開専用ビルド
`docs/PUBLIC_BUILD_SYSTEM.md` を参照。`python scripts/build-public.py candidate` はローカル専用、`check` / `public` は現状公開保留で終了コード2。成果物の公開やPagesへのデプロイは行わない。

## PA-06 音源軽量化
`docs/AUDIO_OPTIMIZATION.md`。`python scripts/optimize-audio.py --profile opus64` はローカル候補専用。BGM5曲を変換し全SE・原本・既存ビルドを維持。公開保留。

## PA-07 画像・フォント軽量化
`docs/VISUAL_ASSET_OPTIMIZATION.md`。PA-06候補生成後 `python scripts/optimize-visual.py --profile opus64`。原本と公開ゲートを維持。未収録文字は端末書体にフォールバック。

## PA-08 公開前総合監査
`docs/PUBLIC_RELEASE_VALIDATION.md`。`python scripts/validate-release.py --profile opus64` でローカル候補の原本・派生・ゲームソース整合性を照合。公開用ビルドは承認後に選択した軽量候補を検証。現状BLOCKED。

## PA-08.2 規約候補・権利報告
`docs/RELEASE_TERMS_AND_REPORTING.md` と `docs/PROVIDER_REVIEW_PA082.md` を参照。非公開窓口メールは未設定。旧軽量化候補は規約変更後に再生成する。公開保留。

## PA-09 公開後の更新・候補管理
`docs/PUBLIC_RELEASE_INFRASTRUCTURE.md`。`python scripts/prepare-release.py prepare rc-0-10-12` で隔離ビルド・復元監査・版別保管、`python scripts/prepare-release.py verify rc-0-10-12` で保管候補の整合性確認。公開承認・デプロイは別。生成HTMLと原音はGitに登録しない。

## PA-09.3 配信方式
GitHub PagesとPostHogを採用（Supabaseなし）。詳細 `docs/GITHUB_PAGES_HOSTING_PA093.md`。既存last-two-freeを維持し、開発mainと配信gh-pages（承認済みHTMLのみ）を分離する方針。FREE URLは https://blacksmith-tombokiri.github.io/last-two-free/ 。将来PROはZIP販売。現時点でPagesは未設定、公開BLOCKED。

# ROADMAP

PA-10.11 — PA-10.10.3.1 の卓・操作・画面遷移を統合。次は実機でのタッチ、全画面、音量、連続対局の確認とリリース審査。公開バージョンと配信ブランチは今回の対象外。

PA-09.8.2 — 公開版は build-manifest.json の public_version / public_date を表示。開発用メニューはオフライン開発ビルド限定。規約・フッターの著作権表示と素材表記を整理。

PA-09.8.1 — 正方形の卓とCPU手牌・副露牌のサイズ統一。

PA-09.7.5 — 対局・REPLAYの全席で河を4段目まで通常サイズに統一。

PA-09.7.4 — REPLAYの旧版案内を削除。最終結果の通常操作は3・2・2の7項目。自動保存の再試行は失敗時のみ。

PA-09.7.3 — HOW TO PLAY の段落整理・戦略6テーマの集約、ROTATION MATCH の表示名とダウンロード名の統一。JSON形式と局面コードは維持。

| 版 | 工程 | 状態 |
|---|---|---|
| 0.10.10 | CPU正式統合・監査 | 完了 |
| 0.10.11 | GITHUB MIGRATION FOUNDATION | main登録済・source CI合格 |
| 0.10.11 / PA-02.1 | PUBLIC / PRIVATE ASSET MANAGEMENT | 分類・分離・復元・検証、公開未承認 |
| 0.10.11 / PA-03.1 | AUDIO LICENSE CLEARANCE | 規約・個別判定・公開条件整理、公開保留 |
| 0.10.11 / PA-04.1 | CREDITS & TERMS OF USE | ローカル確認版、公開保留・原本照合／問い合わせ未完了 |
| 0.10.11 / PA-05.1 | PUBLIC BUILD SYSTEM | ローカル候補生成・公開ゲート、公開保留 |
| 0.10.11 / PA-06.1 | AUDIO OPTIMIZATION | Opus64候補・40.2% HTML削減、聴感・正式採用未確定 |
| 0.10.11 / PA-07.1 | VISUAL ASSET OPTIMIZATION | 8.49MB候補・原本維持、実機・正式採用未確定 |
| 0.10.11 / PA-08.1 | PUBLIC RELEASE VALIDATION | 候補整合性・代表5対局合格、公開保留・正式条件未完了 |
| 0.10.11 / PA-08.2 | TERMS & RIGHTS REPORTING | 規約Ver.1.0本文確定・実装、メール任意、再生成・運用検証待ち |
| 0.10.11 / PA-08.3 | OPTIMIZED CANDIDATE REBUILD | 原本復元・再生成待ち |
| 0.10.11 / PA-08.4 | QUALITY VALIDATION | 旧mainのsource CI確認、新候補未検証 |
| 0.10.11 / PA-08.5 | QUALITY FIX & FINAL VALIDATION | メール任意化・回帰テスト追加、実素材検証待ち・公開保留 |
| 0.10.11 / PA-08.6 | AUDIO PEAK SAFETY | BGM −5dB・新軽量候補実測合格、聴感・合成ピーク・公開承認待ち |
| 0.10.11 / PA-08.8 | AUDIO MIX SAFETY | 共通音量予算・実HTML音量制御合格、実機・公開承認待ち |
| 0.10.11 / PA-08.10 | AUDIO LICENSE FINAL CLEARANCE | 音源12件のゲーム内利用を運営者承認、原音非公開、公式原本未照合、最終公開別 |
| 0.10.11 / PA-08.11 | FINAL RELEASE CANDIDATE | 規約1.0・8.505MB・Chromium回帰合格、実ブラウザ・公開承認待ち |
| 0.10.11 / PA-09.1-2 | RELEASE INFRASTRUCTURE | 保守性監査・候補管理main統合済み |
| 0.10.11 / PA-09.3 | GITHUB PAGES HOSTING DESIGN | GitHub Pages・PostHog採用、本番URL設定済み（合成テストのみ） |
| 0.10.11 / PA-09.4 | UPDATE & ROLLBACK | 配信用コミット生成・ローカルGit更新/復帰10試験合格、合成本番更新/復帰合格 |
| 0.10.11 / PA-09.4.1 | BRAND IDENTITY | STRATEGY GRID・メニュー刷新、ローカル検証合格、最終候補再生成待ち |
| 0.10.11 / PA-09.5 | PRODUCTION ENVIRONMENT | 独立gh-pages・HTTPS・合成v1→v2→v1・保存保持・復元配信SHA256合格、V2配信バイト/ブラウザ再起動未検証、ゲーム公開BLOCKED |
| 0.10.11 / PA-09.6 | PRODUCT ANALYTICS | PostHogのみ、15イベント設計承認・独立CORE/合成試験・15イベント接続（送信無効）、任意同意UI・撤回／別タブ同期（準備版）、規約1.1・プライバシー通知候補、IP保存・自動計測OFF確認、QA 18件/15種類HTTP200、実受信18/18・15種類・2 ID全件照合合格、専用分析ダッシュボード10タイル構築・QA除外・無料枠確認済、統合レビュー・再同意・本番実送信待ち |
| 0.10.11 / PA-09.7 | FINAL RELEASE APPROVAL | 公開BLOCKED |
| 0.10.11 / PA-09.7.2.1 | SAVE & EXPORT SIMPLIFICATION / 牌譜保存の統合 | ソース実装・機能試験5件合格、実ブラウザ最終回帰待ち |
| 0.10.11 / PA-09.7.2.2 | RM牌譜の一括保存・試合切替 | 牌譜試験計10件合格、実ブラウザ最終回帰待ち |
| 0.10.11 / PA-09.7.2.3 | 戦績・設定バックアップ統合 | ソース実装・専用試験8件合格、実ブラウザ最終回帰待ち |
| 0.10.11 / PA-09.7.2.4 | 開発者向け機能の整理 | 専用試験4件合格、実ブラウザ回帰待ち |
| 0.10.11 / PA-09.7.2.5 | 保存・読み込み表記とHELPの統一 | 実装済み、ブラウザ回帰待ち |
| 0.10.11 / PA-09.7.2.6 | 回帰試験・互換性 | ソース・旧仕様の再現試験合格、素材なしChromium回帰9項目合格（Actions #213）。素材付き最終回帰待ち |
| 0.10.12 | TEST FOUNDATION / RULE & CONDITION AUDIT | 全回帰・CI実行確認、特殊精算 |
| 0.10.13 | DATA SAFETY | 実機保存、旧牌譜、戦績大容量 |
| 0.10.14 | PRESENTATION SAFETY | 演出、UI、操作 |
| 0.10.15 | STABILITY & PERFORMANCE | 512対局・8時間耐久、性能 |
| 0.10.16 | ASSET OPTIMIZATION | 音源・フォント・画像、比較試験 |
| 0.11.0 | SYSTEM POLISH | 必須ゲート確認 |
| 0.12以降 | PLAY EXPERIENCE / DRAMATIC / REPLAYABILITY / PRODUCT PACKAGE | 計画 |
SP-10（素材利用許諾）は公開前必須。今版は容量削減のうち開発資産整理のみ。素材圧縮・Pages公開・実機検証は次工程。版番号は提案。

将来構想：LAST-TWO PRO（有料版）はZIP販売。FREEとの共通コアは方針案。PRO専用ソース・販売用ZIPは公開FREE repoに登録しない。販売チャネル・素材許諾・配布設計は別途。

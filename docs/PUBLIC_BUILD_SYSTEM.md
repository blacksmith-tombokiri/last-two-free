# PA-05.1 PUBLIC BUILD SYSTEM

現行版 v0.10.11。公開は未承認。従来ビルダーとPA-04確認版を変更せず、公開判定と成果物の隔離を追加する。素材の配布許諾、規約承認、公開作業自体を自動取得・代行するものではない。

## ビルドの種類
| コマンド | 出力 | 公開 |
|---|---|---|
| python scripts/build-offline.py | dist/LAST-TWO-v0.10.11-offline.html | 不可 |
| python scripts/build-public.py candidate | dist/pa05-local-candidate/index.html | 不可 |
| python scripts/build-public.py check | 判定結果のみ | 不可 |
| python scripts/build-public.py public | dist/pa05-public/index.html | 承認された成果物のみ。デプロイしない |

候補生成の前に `python scripts/manage-assets.py split-legacy` 等で公開候補44・非公開音源12を用意する。既存overlayを直接利用せず、分離素材のサイズ・SHA256・余分なファイル・symlinkを検査し、必要なソースだけを一時ディレクトリへ複製する。既存ビルダーとPA-04ラッパーをそこで実行し、HTMLだけを取り出す。一時ディレクトリは終了時に削除。素材の原本やZIPを成果物ディレクトリへコピーしない。ローカル候補は全音源入りであり、公開・共有しない。

## 公開ゲート
`public-build-policy.json`、`asset-policy.json`、`audio-clearance.json` がいずれも APPROVED_FOR_GAME_ARTIFACT_ONLY の状態で、全12音源に現行台帳と一致する収録承認・根拠があることを必要とする。原音の公開Git登録は引き続きhold。所有者の承認記録、正式規約版、権利者が非公開で報告できる運営用窓口（公開用の連絡先であって秘密情報ではない）、素材権利・音源権利・規約と報告・ブラウザ回帰・PA-08成果物検証の根拠、承認済みHTMLのSHA256を要求する。公開判定用レコードは証拠の存在・整合を検査するものであり、法的許諾を独立に証明しない。手動で値を埋めるだけで許諾を得たと扱わない。

正式化後のローカル候補をレビューし、そのバイト列を承認対象とする。publicモードは生成物のSHA256を再比較し、ドラフト規約・旧出典確認中の表示・未確定窓口表示が残る場合に拒否。必要な同意・通知・連絡先のマーカーも確認する。文字列検査はUIの動作試験の代替ではない。出力は新規ディレクトリ内のindex.htmlのみで、既存出力を上書きしない。過去の出力が残っている場合も再公開してよいことを意味しない。承認撤回時は公開成果物を別工程で取り下げる。

現行のPA-03検査はBLOCKEDを要求し、公開判定の変更には将来のレビュー済みPRで検査・承認状態・規約UIを更新する必要がある。現状のpublic/checkは終了コード2。公開用HTMLを生成しない。forceオプションなし。すべての素材、ゲーム、版数、従来ビルドを維持。Pages設定・CIの音源供給・デプロイはPA-09以降の承認工程で設計する。公開CIには原音を供給しない。

## 検証
`python scripts/test-public-build.py`：素材不要の13テスト（承認成功経路は合成fixture、公開保留、音源不足・ハッシュ不一致・審査不足・窓口未定・ドラフト・成果物改変・通知不足・出力隔離など）。CIで実行。ローカルでは保留台帳の必要項目を再現したfixtureで13/13合格、実素材44+12を分離元から再構築した候補22,847,130 bytes、SHA256 068bace0b65555689718ce29fb3de663ab9396e0a996f88b7026968faf619939。更新済みPA-04ローカル確認版と完全一致。従来HTML22,833,793 bytes、基準SHA256 5f7a1d1e4672b6988367f256554c0187eefe9fcc2555ecc247c02f32805e4b76 と一致。公開用実音源の承認成功経路、実ブラウザ回帰、配信、圧縮は未実施。

## PA-06
`docs/AUDIO_OPTIMIZATION.md` の軽量化候補は公開用ビルドとは別系統。公開ゲートはそのまま。正式採用時は派生ハッシュ・許諾・互換性・候補の承認をレビューした上で統合する。

## PA-07
`docs/VISUAL_ASSET_OPTIMIZATION.md` の8.49MB候補は公開用ビルダーとは別系統。原本・派生のハッシュ照合、実機互換性と公開承認の後、正式採用する。

## PA-08.1（後続変更）
publicモードは承認ゲートを通過後、`public-build-policy.json` の `candidate_profile` で選択されたPA-07候補を `scripts/validate-release.py` で復元照合し、承認済みSHA256・規約等を検証する。candidateモードは引き続き旧PA-05ローカル候補。詳細 `docs/PUBLIC_RELEASE_VALIDATION.md`。現状BLOCKED、正式public成功経路は未試験。

## PA-08.3（公開ゲート更新）
従来の専用非公開連絡先必須条件は撤回。`approval.report_url` は指定されたGitHub Issues報告URLを要求し、`approval.private_contact` はnull可。メール設定時は妥当な形式とHTML内設定の一致を検査。規約・許諾・報告対応・承認済みSHA256等の要件は維持。正式公開保留。

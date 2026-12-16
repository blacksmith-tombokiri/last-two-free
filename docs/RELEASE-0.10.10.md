# LAST-TWO Ver.0.10.10 「rotation-v3正式統合版」

## 正式仕様
- 添付の v0.10.9.8.10 rotation-v3.7 開発ZIPを基盤とする。ソース150件のうち149件はバイト一致。変更は `src/ui/render.js` のCPU表示名のみ（「ROTATION CPU v3（正式版）」）。`build-manifest.json` の公開版番号と出力名を更新した。
- 新規RMの標準は第1〜3戦 condition-v16、第4戦 rotation-v3.5。元ZIPでもこの標準設定だったため、思考処理、係数、既存のセッション初期化を変更しない。内部ID `rotation-v3.5` と再現版 `rotation-v3.5/condition-v16-p2` を維持。旧ヘルパー既定値も互換性のため変更しない。
- v3.6 balanced / v3.7 hybrid と旧CPUは研究用・過去セーブ再現用に保持。新規通常RMでは選択しない。既存の通常モード、精算、局面コード、実況、BGM、特殊演出、CAREER STATISTICS は変更しない。
- 過去のベンチマークにおいて自然RM96シリーズ/モデルの観測成績でv3.5が有力だったため採用する。統計的優位性を保証するものではない。今回は新たな性能比較ではなくリリース回帰検証。

## 今回の回帰試験
| 検証 | 結果 |
|---|---|
| 入力ZIPのCRC検査 | 合格 |
| ビルド・結合/単独JS構文 | 合格 |
| v3.5固定試験 | 153項目合格 |
| 和了見送り・暗槓固定局面 | 実点数計算の検証合格 |
| 対局エンジン・CPUソース | 旧版と完全一致 |
| 既存ベンチマークファイル | 3046件全一致 |
| 実エンジン再実行 | 4/4（開始順位1〜4、3ルール、2形式）で旧v3.5の牌譜、精算、統計、内部ログ一致 |
| 旧版の初期セーブ | 9種類のCPU識別子を旧HTMLから作成し復元成功 |
| 旧牌譜 | v3.5 / v3.6 balanced / v3.7 hybrid、各200操作、監査21件、3/3再現 |
| RM全4戦 | 正式CPUの表示・適用、最終戦カットイン・結果、再生・戦績画面復帰、CONTINUE・REMATCH合格 |
| 最終画面レイアウト | 900×600、1280×720、1920×1080、480×720 |
| 実況・解説 | 固定試験、全4戦の実況フレーム、非公開情報差し替え監査、4戦の再現、実況研究室20ケース合格 |
| BGM | メニュー継続、4曲シャッフル、全4戦、再生停止/復帰、通常対局と再戦、設定合格 |
| 通常モード起動 | FREE PLAY / NORMAL MATCH / STRATEGY TRAINING / MIRACLE CHALLENGE 合格 |
| 上記ブラウザ試験の例外 | 0件 |

## 成果物と再開
`python scripts/build-offline.py` → `dist/LAST-TWO-v0.10.10-offline.html`。
開発ZIPは元ZIPの研究用CPU・既存ベンチマーク・旧HTMLを保持。新HTML、回帰試験スクリプト、試験結果を追加。正式版以降の開発はこのZIPを使用する。

再現コマンド（展開ルート）:
```
python scripts/build-offline.py
python scripts/check-syntax.py
node scripts/benchmark/rotation-v35-test.cjs
node scripts/benchmark/rotation-v35-special-fixtures.cjs
node scripts/benchmark/release-01010-regression.cjs
python scripts/test-release-01010.py
python scripts/test-rotation-final.py
python scripts/build-commentary-lab.py
python scripts/test-rotation-commentary2.py
python scripts/test-rotation-bgm.py
```
Chromium/Playwrightが必要。旧9種類のCPUについて初期セーブ互換を確認したが、旧v1〜v3.4の実対局牌譜全件や全ルールの長時間耐久、実機の永続保存・速度は今回再検証していない。ブラウザ保存試験はモックlocalStorageを使用。裏ドラ特殊演出専用の全固定局面試験は今回未実施。過去の性能データは元ZIPに含まれるものを維持し、別成果物の後続試験データは新規に生成・補完しない。

エンジンハッシュ: `2b6bcc5af1bbacf49a1b6fd7e721315fb549c88f07dca844586b4f9e49a4953e`（元ZIP内保存済みv3.7実験ハッシュと一致）
HTML SHA-256: `ada048da9f12f2f0926d55a4aba4665a7fd9e8940ded34f75fd2081a86d84293`

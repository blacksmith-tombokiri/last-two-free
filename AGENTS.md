# LAST-TWO 開発規約
- 現行版と出力先は build-manifest.json。生成HTMLではなく src/ を編集。まず docs/FEATURE_INDEX.md から必要なファイルだけ絞る。
- RM第1〜3戦 condition-v16、第4戦 rotation-v3.5。旧CPU ID・旧ソース・セーブ/牌譜再現仕様・精算は維持。明示的な仕様変更なしに係数を変更しない。
- classic scriptの結合順（build-manifest.json）を維持し、jsfragを独立JSとして扱わない。src/vendor/の外部ライセンス表記を維持。
- 小さな機能単位のbranch/PR。対象テストとsource checksを実行し、結果・未実施・仕様判断を報告。素材付きブラウザ試験と区別。期待値を実装からコピーして自己検証しない。
- `.test-results/`、`benchmark-output/`、`dist/`、個人保存データ、研究ZIPを通常読込・コミット対象にしない。旧研究は別作業場所で必要な資料のみ取得し、過去の結果を上書きしない。
- PA-02: `asset-policy.json` と `docs/ASSET_MANAGEMENT.md` に従う。`assets/public/` は承認済み候補のみ、`assets/private/` と `src/assets/` はGit管理外。`src/assets/` はローカルoverlay。許諾確認なしに公開・pushしない。Pages、公開リポジトリ、Release、外部共有は別途承認。素材不足時は停止し代用品を製品扱いしない。
- 仕様・機能追加時は索引、CHANGELOG、ROADMAPを更新。大容量の過去ログをREADMEに埋め込まない。

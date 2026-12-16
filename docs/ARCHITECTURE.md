# Ver.0.10.11 開発資産分離

現行構造はclassic script結合を維持。COREはsrc/assets/を含まず、ASSETS overlayで元56ファイルを復元。dist・研究データはGit管理外。v3.5の実装と結合順は不変。機能別入口はFEATURE_INDEX.md。以下は既存設計履歴（旧版記載は現行仕様を上書きしない）。

# 開発構造

| 場所 | 編集対象 |
|---|---|
| src/index.template.html | DOM、ライセンス表記、メニュー骨格 |
| src/styles/game.css | CSS（素材埋め込みをトークン化） |
| src/core/ | 自作ルール、精算、対局エンジン、既存factoryローダー |
| src/cpu/policy.jsfrag | CPU思考ポリシー |
| src/modes/ | NORMAL/MIRACLE生成、6テーマTRAINING |
| src/replay/ | 局面コード、再現、牌譜UI |
| src/ui/ | 画面制御、OPTIONS、対局表示 |
| src/effects/ | モーション、SE制御（音源はassets） |
| src/diagnostics/ | 検証、耐久、比較ツール |
| src/vendor/ | 外部麻雀ライブラリ（原文維持） |
| src/assets/ | 40 SVG、JPEG、2 WOFF2、5 OGG |
| scripts/ | ビルド、構文、互換性、耐久 |
| tests/ | 既存試験ハーネスと基準結果 |

今回は既存classic scriptの共有スコープとfactory登録順を維持した可逆分離。ES Modulesへの変換、循環依存解消、UI状態管理の独立化は未実施。`build-manifest.json` の配列順序を変更しない。製品版数は build-manifest.json の source_version からHTMLの2箇所に注入する。設定・局面コード・再現・思考ログ形式の版数とは独立。耐久ログのみ0.04.6へ更新。変更は機能単位のPRで、生成HTMLの全回帰を通してから統合する。素材差し替えは元権利・ファイル形式・CSPに注意。

## 性能改善後の境界
- `src/ui/config-options.js`: releaseMatch() がメニュー遷移時にゲーム・UI状態・タイマー・古いDOMを解放。最終結果やRETRYでは保持する。
- `src/replay/viewer.js`: releaseReplay() と1局分の逐次Boardカーソル。従来の codec.js の paipuFrame は検証基準として維持。
- `src/diagnostics/endurance.js`: 新規試験のCPUを固定、正常ログを要約、旧ログは基本CPUと完全牌譜維持。

## RM P1（0.10.9.1）
- `src/modes/rotation/`: constants → scenario → standings → session → match-bridge のclassic script順。既存のNORMAL生成とFreeplay/settleを利用する。RM sessionは既存UIグローバルgameを変更しない。P1は開発者ハーネスのみ。
- `src/core/freeplay.jsfrag`: オプション `playerNames` を指定した場合だけ安定ID名へ変更する。従来の既定名とロジックは保持。旧再現codecにRM名を注入して再現する機能は未実装（P4専用adapter予定）。
- `scripts/test-rotation.py`: 単体と実Freeplayのセット試験。旧互換性テストと別にCIで実行する。

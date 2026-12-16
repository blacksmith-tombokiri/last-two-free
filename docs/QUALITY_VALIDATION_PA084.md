# PA-08.3 / PA-08.4 再生成と品質検証

2026-12-16。運営者の方針変更により専用メールを必須条件から外す。GitHub Issuesを権利侵害・規約違反・不具合の共通公開報告先とする。公開報告には個人情報、音源ファイル、非公開情報を含めない。Issues有効をAPIで確認、実際の投稿・受領・対応試験は未実施。後日共通メールを開設したときは任意の非公開窓口として追加し、受信確認・公開承認を行う。権利者への対応や報告の記録・必要な公開停止等は引き続き必要。専用メールを設けないことは音源利用許諾や正式規約・公開承認を意味しない。

## 実生成
main基準331bf0392caeaee91a2c6de8855802ce4585af40。ローカル原本56件はサイズ・SHA256再照合に合格。変更した既存ソース5件および新規品質試験スクリプトはローカル検証版とGit blob SHA一致を確認。ローカル台帳の保留状態はfixtureで再現しており、公開リポジトリの正式監査台帳そのものではない。
PA-08.3-draft-1の規約・報告リンクを反映して通常のPA-06/07手順で生成し、validate-release.pyで復元照合。公開保留の確認版のみ。
| 成果物 | bytes |
|---|---:|
| 規約付き非圧縮 | 22849219 |
| Opus64音源軽量化 | 13656400 |
| 画像・フォント軽量化 | 8499315 |
候補SHA256: 46a35d2426c5e2c76508feef5e8ce0ca17f75ec8dd571cf4622890980d54a803。
PA-06/07の派生5音源と42視覚素材を原本に戻し、PA-05再生成HTMLと完全一致。全SE・背景・ゲーム処理を維持。両フォント各1349文字の輪郭・送り幅・水平メトリクス一致。未収録文字は端末の書体へフォールバック。候補HTML・素材を公開Gitに登録しない。

## 品質試験
- 公開ゲート19/19、候補監査9/9単体試験合格。メールなしの合成承認成功経路、報告URL欠落、任意メールの設定不一致、無効メール、報告リンク欠落等を検証。実素材での正式public成功は未実施。
- Chromiumで実HTMLをメモリ読込。既存のtest-visual-candidate.pyで40牌×2サイズのRGBA比較80/80一致、両フォント読込、起動・規約再閲覧・OFL通知合格。
- test-quality-candidate.pyで5曲の実際の再生、末尾0.25秒前へのシーク、先頭へのループ遷移と再生継続、BGM停止、SE7種類のplay成功、規約拒否と起動、模擬保存からの再起動、390×844・360×800・844×390の規約ダイアログ収まり・起動を確認。pageerror 0。実機試験や聴感試験ではない。
- 新規約版のtest-terms-preview.pyも合格。現版、旧版、保存不可、未設定メール、合成メールリンク、初回同意・拒否・Escape・再閲覧・通知を確認。
- 実8.50MB候補で既存RM unit 15712 assertions、conditions 5484、通常対局1192 checks、RM全4戦6196 assertions、計28584合格。通常4局395ステップ・RM6局709ステップ。牌譜復元checkpoint合格、pageerror 0。PA-08.1と同じ代表ケースであり全回帰ではない。
- HTTPSへのテスト遷移はERR_BLOCKED_BY_ADMINISTRATOR。実origin保存とリロードは未確認。Chromium以外のブラウザはインストールされていないためSafari・Firefox・実機未検証。規約画面の画面サイズ試験をゲーム全画面のUI網羅試験とみなさない。

## 音響判定
BGM全5曲の48kHzデコード長差0ms。RMS差絶対値最大0.015dB。浮動小数点デコードピークは5曲とも1.0超（最大1.373037、原本でも一部1.0超）。現行音量100%やSE同時再生時の音割れ余地あり。40%時の各BGM単独の計算上のピーク上限は約0.549（実ミックスの計測ではない）。末尾ループの再生遷移は合格したが継ぎ目の聴感や音割れの実出力は未確認。最大音量のヘッドルーム確保と聴感比較を残件とし、今回は音量・ゲームの設定を勝手に変更しない。

## 再現コマンド
原本56件と必要な依存を非公開環境に用意し、旧候補は別名で保存してから実行する。
```sh
python scripts/optimize-audio.py --profile opus64
python scripts/optimize-visual.py --profile opus64
python scripts/validate-release.py --profile opus64
python scripts/test-public-build.py
python scripts/test-release-validation.py
python scripts/test-terms-preview.py
python scripts/test-visual-candidate.py opus64
python scripts/test-quality-candidate.py --profile opus64
```
公開判定はBLOCKEDのまま。メール未設定のみを公開拒否理由にしない。公式原本照合、利用許諾根拠、正式規約承認、報告対応体制、実機と実origin保存、聴感、正式候補の総合回帰、所有者の明示承認は別途確認する。PA-09未実施。

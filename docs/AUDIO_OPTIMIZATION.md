# PA-06.1 AUDIO OPTIMIZATION

現行 v0.10.11。公開保留を維持し、原本12音源・素材台帳・既存ビルダー・ゲームソースを変更しない。5曲のみ通常の非AIコーデック変換、全7効果音は原音のまま。

## ローカル候補
分離素材44+12を用意し、Python 3.12+、FFmpeg/ffprobe（libopus、比較用libvorbis/libmp3lame）を用いる。
```sh
python scripts/optimize-audio.py --profile opus64
python scripts/test-audio-optimization.py
```
出力: `dist/pa06-local-opus64/index.html` と `report.json`。公開不可。既存出力上書き不可。圧縮音源は一時領域で生成し、HTMLにのみ埋め込んで一時ファイルを削除する。原本と派生SHA256、FFmpeg版、コーデック、サイズ、デコード長、RMSとピーク、ループタグを報告書へ記録。公開用ビルドへの採用はPA-08で許諾・音質・互換性・承認済み成果物を検証した後の別変更とする。

opus64（Opus 64kbps constrained VBR、48kHz stereo）を第一候補。opus80（80kbps）、compat80（MP3 80kbps / Vorbis q1、44.1kHz stereo）を比較プロファイルとして提供。変換前にPA-05の隔離ビルドで全56素材の照合を行い、既存BGMデータURI5個だけを置換。MIMEも合わせる。効果音7個はSHA256と埋め込みを照合。著作権・作者・曲名・ライセンス等の既存メタデータを維持し、MusMusのサンプル単位ループタグは48kHzに換算して保持する。現行プレーヤーは従来通り全曲ループで、タグを利用する新機能は追加しない。

## 実測 2026-12-16
元音源全12件 11,368,109 bytes、Opus64候補 4,473,494 bytes（60.6%減）。全効果音 432,510 bytes は変更なし。
| BGM | 原本 bytes | Opus64 bytes |
|---|---:|---:|
| The entrance of Queen of fate | 1322582 | 676324 |
| KATANA | 3172626 | 805858 |
| 予兆 | 1479089 | 879648 |
| Routine | 2705051 | 915094 |
| 合戦の時 | 2256251 | 764060 |
PA-05確認版 22,847,130 bytes → 13,654,311 bytes（40.2%減）。元SHA256 068bace0b65555689718ce29fb3de663ab9396e0a996f88b7026968faf619939、候補SHA256 a54cc6636b1b194968ea7f9b6945d126dc21245c68a554c20b98d975dabf7f3c。
全5曲の48kHzデコードサンプル数一致、RMS差絶対値最大約0.015dB。ステレオを維持。浮動小数点デコードピーク増加あり（Routineは0.901→1.093、他も原音から増加）。大音量時のクリッピング可能性は聴感検証・採用判断の残件。RMSや長さの一致は音質同一を意味しない。不可逆圧縮。元の5曲のデータURIへ戻すとPA-05確認版と全バイト一致。全56原本のハッシュ不変。

事前の符号化比較（メタデータ保持処理前の試作）では opus64 約13.65MB、opus80 約14.98MB、compat80 約14.67MBのHTML見込み。最終スクリプトによる後二者の全工程は時間制限で未完了。Opus64実HTMLはChromiumメモリ読み込みで同意前起動禁止・同意後起動、BGM5曲の再生開始とloopフラグ、SE7種のplay成功を確認。全曲末尾からの実ループ遷移、聴感、全対局回帰、実機永続保存、Safari/Firefox等の互換性は未検証。Safari Ogg Opus対応は18.4以降の対応OSに依存（https://webkit.org/blog/16574/webkit-features-in-safari-18-4/）。旧Safariは注意。現行SEもOggを使用する。代替プロファイルは後続検証で判断。
10件のソース単体試験（データURI置換・欠落重複検知、ループタグ換算、出力隔離・既存保護など）は合格。CIで素材なしに実行する。原音・圧縮音源・HTMLはGitに登録しない。公開ゲートを開かない。提供元照会・公式原本比較・音源加工条件の最終確認は引き続き公開前必須。

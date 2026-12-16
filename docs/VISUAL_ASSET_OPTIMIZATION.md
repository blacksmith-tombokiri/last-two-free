# PA-07.1 VISUAL ASSET OPTIMIZATION

v0.10.11 / PA-07.1 ローカル候補。PA-06のOpus64候補を基準とし、ゲーム・原本56素材・台帳・旧ビルダー・公開ゲートを変更しない。PA-06 PRの後続。

## 手順
分離済み素材44+12、PA-06の候補index.htmlとreport.json、Python 3.12+、fontToolsのWOFF2対応環境（検証版4.63.0、brotli）を用意。
```sh
python -m pip install 'fonttools[woff]==4.63.0'
python scripts/optimize-audio.py --profile opus64
python scripts/optimize-visual.py --profile opus64
python scripts/test-visual-optimization.py
python scripts/test-visual-candidate.py opus64
```
最後のブラウザ試験にはtests/requirements.txtのPlaywrightとChromiumが必要。既存出力がある場合は別の場所に保管してから実行。出力はdist/pa07-local-opus64/index.html とreport.json。公開・配布用ではない。原本・派生素材・生成HTMLをGitに登録しない。

## 軽量化
PA-06候補のSHA256、BGM5曲の派生ハッシュと原本を照合。BGMを原本に戻したHTMLがPA-05再生成結果と完全一致することを確認してから処理する。
通常・太字BIZ UDPゴシックのサブセットは、manifest内のソース文字、HTMLエンティティ、JS Unicodeエスケープ、ASCII、ラテン拡張、一般句読点、かな、全角・半角文字等の基本範囲から生成する。元フォントで表示可能な対象文字の字形・送り幅・hmtxの一致を検査。OFLの権利表記を維持し、派生フォントの内部名をLAST-TWO UI Subsetへ変更。既存フォールバックスタックを維持し、クレジットにも未収録文字は端末書体で表示することを明記。fontToolsは元フォントのmetaテーブルを除去した（著作権・ライセンスのnameレコードとOFL原文は保持）。全日本語文字・ユーザー入力・将来追加されるテキストの完全な同一書体表示を保証しない。端末に日本語フォントがない場合の欠字、動的文字・連字・各OSの描画差は公開前確認対象。
SVG40枚は要素間空白のみを縮小。DTD・テキスト等の空白依存要素を拒否し、XML構造・属性・非空白テキストの同一性を検証。座標・図形・色・クレジット・背景JPEGは変更しない。
42個の派生素材を元へ戻しクレジット追記を戻すとPA-06候補と全バイト一致。音源12件の埋め込みも維持。派生と原本のSHA256はreport.jsonに記録。

## 実測
2026-12-16、PA-05候補22,847,130 bytes → PA-06 Opus64 13,654,311 bytes → PA-07 8,487,958 bytes（PA-06比37.8%減、PA-05比62.8%減）。フォント4,360,480→505,500 bytes（88.4%減）、SVG796,558→776,715 bytes（2.5%減）、背景21,797 bytes変更なし、音源4,473,494 bytes変更なし。
通常・太字とも原本cmap 11,741、派生1,339コードポイント。各1,339の輪郭・送り幅・水平メトリクスを照合済み。元フォントにない要求コードポイント381（基本範囲の未割当等を含む）は追加されない。
PA-07 SHA256 63f50462ef17869b9eab5eb89a0bf27fc40bfef30aa9c7fb85a50aa43a4b0d8b。再生成でも一致。
素材不要単体11/11合格。Chromiumメモリ上の初回試験は牌40枚×60×80/300×400の80件のRGBAピクセル完全一致、通常・太字のロード、同意ゲート、ゲーム起動、規約再閲覧、OFL通知・フォールバック案内を確認。強化したXML構造検査による再生成も同一SHA256。再度のブラウザ全試験は時間上限で未完了（先の成果物と同一バイト列）。実際のブラウザ永続保存・全対局・各OS/ブラウザの表示差・未収録文字のフォールバック実機検証・音質聴感・許諾・公開版採用は残件。公開ゲートはBLOCKEDのまま。公開用ビルダーへ正式採用するのはPA-08以降。

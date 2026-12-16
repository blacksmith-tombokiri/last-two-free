# GitHub移行手順

## COREのみ登録（推奨）
GitHubで空のPrivateリポジトリを作成。CORE ZIPの中身を作業フォルダへ展開。README作成オプションは付けない。URLは実際のリポジトリへ置換。

```sh
git init -b main
git add .
git status --short
git commit -m "Initialize LAST-TWO v0.10.11 GitHub foundation"
git remote add origin YOUR_PRIVATE_REPOSITORY_URL
git push -u origin main
```

素材、生成物、研究結果、個人セーブ、ZIPが登録されていないことを確認。既存リポジトリなら上書きせずbranchを作る。Actionsのsource checksを確認して次のPRへ。

## ローカルビルド・ブラウザ試験
ASSETS ZIPを同じルートへ展開し、inventoryを照合してビルド。素材はgitignoreで除外される。ソースCIだけではブラウザの動作を保証しない。private full regression workflowは許諾・管理方針を別途確認し、非公開リポジトリに正規素材が供給された場合のみ手動実行。素材をCIへ供給する方法は未設定。現時点ではローカルで回帰を行う。許諾未確認素材をforce-addしない。

## 開発
`git switch -c feature/short-description` → AGENTS.mdと機能索引 → 対象ソースのみ編集 → テスト → `git diff` → commit/push → Pull Request。正本はmainのソース。Pagesは許諾確認後にActionsで生成した成果物だけを公開する別工程。安定版はタグ（例 v0.10.11）で固定。公開前には第三者素材の出典・再配布・商用・加工条件を確認する。

## 旧研究の復元
RESEARCH ZIPは `original/` 以下に元ZIPの非COREファイルと変更前ファイルを保存し、`original-file-manifest.json` に全元ファイルのハッシュを記録。通常開発フォルダに展開しない。旧版再現は別作業フォルダでCOREとASSETSをコピーし `original/` の内容を上書きし、元manifestに存在しない新規ファイルを除外。元ZIP自体を保管している場合はその展開を優先。旧ベンチマークのsourceVersion等は当時のままであり、新版の計画として再利用しない。

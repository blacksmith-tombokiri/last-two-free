# PA-02 PUBLIC / PRIVATE ASSET MANAGEMENT

対象: v0.10.11 / PA-02.1。ゲーム版数・素材のバイト列・ビルドmanifestは維持。公開承認ではない。

`asset-inventory.json` は既存の56素材のハッシュ正本、`asset-policy.json` は分類・出典・条件の正本。
PA-01後のユーザー確認により配布元56/56。公開候補44（牌40、フォント関連3、背景1）、制限付き12（全音源）。背景・音源等の公式原本同一性は未確認。Tスタの個別素材名5件はユーザー申告・公式索引で確認。素材自体のGitHub公開とゲーム組み込みを区別する。

| 場所 | 管理 |
|---|---|
| `assets/public/` | 44素材の公開候補。配布前に許諾・通知保持を確認。 |
| `assets/private/` | 音源12。Git・公開ZIP・公開成果物から隔離。 |
| `src/assets/` | 両者から作るローカルのビルド用作業コピー。Git管理外。 |

牌はFluffyStuff / CC0 1.0、背面の赤→青3箇所変更を保持。背景はambientCG Fabric081A / CC0 1.0（ユーザー申告の出典）。フォントはBIZ UDPGothic / SIL OFL 1.1、既存 `fonts/LICENSE.txt` を原文のまま維持。公式ライセンス: https://creativecommons.org/publicdomain/zero/1.0/ 。
音源の出典・曲名・提供元はpolicy参照。MusMusのゲーム内クレジット、OpenTracksのゲーム埋め込み条件、Tスタ・効果音ラボの組み込みと再配布条件をPA-04/05で確認。Base64だけで抽出防止や許諾成立とはしない。

## ローカル作業
旧ASSETS ZIPがある場合は従来通りルートに展開し、次を実行する（元ファイルは削除しない）。

```sh
python scripts/manage-assets.py split-legacy
python scripts/manage-assets.py check-public
python scripts/manage-assets.py check-private
```

分離した素材から既存ビルド用overlayを作る場合:

```sh
python scripts/manage-assets.py stage
python scripts/check-assets.py
python scripts/build-offline.py --verify-baseline
```

欠落、未知ファイル、分類重複、改変、音源の公開分類、symlinkを拒否。既存の異なる素材を上書きしない。`check-tracked` はGit index内の禁止パス・音声拡張子・既知の制限付き素材の同一ハッシュを検査する。CIでも実行する。公開素材が未登録でもソースCIは動く。全44素材の存在確認は `check-public` を使用。これは任意の転載・別形式・埋め込み・過去Git履歴の完全な検出や公開権限の保証ではない。

PA-02では公開用HTML生成・Pages設定・公開Releaseを実施しない。既存 `build-offline.py` の出力は全音源を含むローカル用であり公開不可。素材の登録・配布は別途承認。PA-04/05で公開ビルドとクレジット／規約、PA-08で公開ゲートを実装する。

## PA-03
`audio-clearance.json` と `docs/AUDIO_LICENSE_CLEARANCE.md` を参照。全12音源をprivateのまま保持。`python scripts/check-audio-clearance.py` は台帳整合と公開保留を検証する。公開用成果物の許諾判定ではない。

## PA-05
`docs/PUBLIC_BUILD_SYSTEM.md` を参照。公開判定ゲートと候補生成を実装。公開承認・デプロイは未実施。従来のoverlayビルドはローカル専用のまま。

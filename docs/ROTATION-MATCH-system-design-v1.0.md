# ROTATION MATCH システム構造・詳細設計書 Ver.1.0

| 管理項目 | 内容 |
|---|---|
| 製品 | LAST-TWO / ROTATION MATCH（RM） |
| 文書 | システム構造・詳細設計書 Ver.1.0 |
| 作成日 | 2026-12-15 |
| 上位文書 | ROTATION-MATCH-requirements-v1.0.md（RM-01〜18） |
| 実装基準 | LAST-TWO-v0.10.8.4-development.zip |
| 開発予定 | Ver.0.10.9 系。統合回帰・耐久後に0.11.0 GitHub正式移行 |
| 状態 | 実装用設計案。上位要件は確定済み、追加の技術判断は本書の提案。製品変更・試験実行は未実施 |

## 1. 目的・基本方針

RMは人間1人＋CPU3人で同じ4種類の開始条件を一巡し、通常精算ポイントの4戦合計を競うオフライン競技ゲーム。STANDARD（南4局開始、初期値）／LONG（南3局開始）を用意し、連荘・飛び・延長・途中流局等は採用ルールを維持する。各戦の点数はリセット、ポイントのみ累積する。全戦の開始条件を先に公開し、第4戦でCPU・条件ナビ・演出・音楽が切り替わる。既存モードはシミュレーターとしての性格を維持する。

設計の優先順位：①ルールの正確性・情報非漏洩 ②既存機能との互換性 ③分離・保守性 ④ゲームとしての分かりやすさ ⑤性能。既存エンジンの複製、完成HTMLの直接編集、外部AI/API、オンラインランキング、他モードへの新機能の横展開は行わない。

本書では具体的なデータ契約・アルゴリズム・仮初期値を提案する。ユーザーが未指定の数値・UI・保存枠・音源構成などは「設計採用候補」として明記し、試遊・実機確認で変更可能とする。実装不能・未確認を実装済みとして扱わない。

## 2. 現行ソース監査と接続方針

実ファイル（開発ZIP、上位要件MD）を直接確認した。以下は現行の実在するファイル／シンボル。新設ファイル名・APIとは区別する。

| 現行箇所 | 確認した事実 | RMへの接続 |
|---|---|---|
| `src/modes/normal.js` | `LTRandomMatch.generate({round,seat,origin,rule,network,qijia,random})` がscenario/seat/metaを返す。honba・kyotakuも生成し得る | 1セットで1回生成、normalize後に固定 |
| `src/core/rules.jsfrag` | `normalize`, `ruleParams`, `rankedIds`, `settle`, `shouldEnd`, `paoPayment`。精算pointは小数1桁文字列 | 既存精算を唯一の正本とする |
| `src/core/engine-factory.jsfrag` | `StartGame.kaiju` は初期風位置→player_id変換。`qipai` にseed付き壁生成 | エンジンの合法進行を維持 |
| `src/core/freeplay.jsfrag` | `Freeplay(input,seat,settings)`、`advance(serial,index)`、`state()`、`record()`。既定CPU basic、許容リストv1〜v16、名前は内部ID由来 | RM用の限定的な名前・CPU戦略コンテキスト注入点を新設 |
| `src/core/strategy.jsfrag` | `context(...,series)`, `payment`, `projection`, `win`, `draw`, `baseTable`, `requirements`。series投影は既にあるが終局時のみseriesTotals/Rankを返す | 同じルール計算を利用し、非終局時の暫定精算と総合条件を別サービスで補う |
| `src/cpu/policy.jsfrag` | `ReviewedStrategyAI` が正式v16。`StrategyAI` はseries引数を持つが `c.series` により和了・聴牌宣言・打牌・リーチ・鳴き・槓・防御・horizon等の戦略が無効になる分岐がある | 第4戦用クラスを別ファイルに作る。既存分岐を一括解除しない |
| `src/core/api.js` | `/api/start`, `/api/step`, `/api/record` はローカル関数。単一gameグローバル | 1戦ずつ既存APIを使う、RM固有オプションは検証付きで渡す |
| `src/ui/config-options.js` | `generateMatch`, `launchMatch`, `releaseMatch`, `encodeScenario/decodeScenario`。`validateModeMeta` はnormal/training/miracleのみ。LT1はCRC付き16byte | RMオーケストレーターから共用起動処理を呼ぶ。LT1・旧modeを破壊しない |
| `src/ui/live-flow.js` | `step` で状態更新・公開イベント抽出・SE/モーション。内部牌譜recordsも参照している | コミット済みイベントの安全な投影をRMに渡す。生recordsを実況に渡さない |
| `src/ui/render.js` / `src/ui/navigation.js` | 共有DOM/状態・最終結果・8メニュー。OPTIONS形式1/2/3（現行9項目） | RM専用結果への分岐、独立設定、9番目メニュー |
| `src/replay/codec.js` / `viewer.js` | `REPLAY_VERSION=0.04.5`、`readPaipu`、`openPaipu(data,fromResult)`、`releaseReplay`、逐次Boardカーソル。現行復帰は `state.final` 依存 | 旧再現形式を維持し、RMコンテナと明示的な復帰先を新設 |
| `src/effects/motion.js` / `sound.js` | 既存モーション、SEの停止・epoch管理 | 既存設定・解放方針を尊重。BGM別管理 |
| `build-manifest.json`, `scripts/`, `.github/workflows/ci.yml` | classic script連結順・単一CSS・素材埋め込み。既存CIは64対局、設定39,072等の件数を固定検査 | 現行ビルド方式を維持し、RM専用試験を追加。既存試験の件数を黙って変えない |

### 2.1 構造上の注意

現行の分割はclassic script共有スコープとfactory登録順を維持した可逆分離であり、完全なES Modulesではない。今回の目的はRM追加であって既存全体の再分割ではない。新規純粋モジュールはローカルfactoryまたは明示的依存注入を持つ名前空間に閉じる。共有グローバルを増やさず、唯一のRMセッション参照をUIブリッジが管理する。既存vendorは原文維持。新規CPU登録順、ビルド依存順、CSSスコープをマニフェストで明示する。

## 3. システム構造・新設ファイル

```mermaid
flowchart TD
  UI[RM UI / メニュー・LIVE・結果] --> CTRL[RM Controller / 状態遷移]
  CTRL --> SESSION[RM Session / 4戦管理]
  SESSION --> ROT[Scenario & Rotation]
  ROT --> GEN[既存 LTRandomMatch / normalize]
  CTRL --> BRIDGE[Match Bridge / 既存API]
  BRIDGE --> GAME[既存 Freeplay / StartGame]
  GAME --> RULE[既存 rules.settle / shouldEnd]
  BRIDGE --> PUB[公開イベント・DTO変換]
  PUB --> LIVE[RM standings & conditions]
  PUB --> COM[実況・解説]
  LIVE --> UI
  COM --> UI
  GAME --> CPU[第1〜3戦 v16 / 第4戦 RM CPU]
  CPU --> LIVE
  CTRL --> STORE[RM Store / Save]
  CTRL --> CAREER[Career / 完了セット集計]
  CTRL --> REPLAY[既存 Replay adapter]
  UI --> AUDIO[RM BGM / 既存SE・Motion]
```

矢印は処理の利用関係。CPUからUIや実況への依存は禁止。standings/conditionsは純粋計算サービスで、CPUとUIに別々の許可済みDTOを受け取る。保存・画面・演出の成否によって打牌や乱数消費を変えない。

### 3.1 ファイル構成（新設案）

```text
src/
  modes/rotation/
    constants.js          # 形式・ID・版・設定初期値
    scenario.js           # 生成アダプター、回転計画、検証
    session.js            # 状態機械・確定成績・セットID
    standings.js          # 整数ポイント・総合順位・暫定精算
    conditions.js         # 共通和了/流局投影・総合条件
    controller.js         # 画面・保存・対局境界の調停
    match-bridge.js       # 既存Freeplay起動/終了/名前の変換
    public-view.js        # 明示的許可リストによる公開DTO
    save-store.js         # 戦境界・再開・検証・保存エラー
    scenario-code.js      # RM1コードの独立codec
    career.js             # 成績レコード・集計
    career-store.js       # 重複防止・保存・バックアップ
  cpu/rotation-policy.jsfrag # RM専用CPUと評価器の接続
  cpu/rotation-objective.jsfrag # 目標/候補評価。既存戦略との境界
  replay/rotation-adapter.js   # RM文脈・選択・復帰・再現データ
  ui/rotation/
    setup.js              # 形式/ルール/全戦スケジュール
    live.js               # LIVE順位・条件ナビ
    results.js            # 中間/最終結果・推移
    career-view.js        # 戦績画面
    options.js            # RM固有設定・設定JSON
  effects/rotation-bgm.js # ループ・フェード・停止
  commentary/rotation/
    engine.js             # イベント→発言、キュー、頻度
    dictionary.js         # 暫定文言。試遊後に差替え
  styles/rotation.css     # RM限定CSS、ビルドに結合
  assets/bgm/             # 権利確認済み音源（後工程）
tests/rotation/
  unit/ integration/ cpu/ privacy/ storage/ ui/ endurance/
scripts/test-rotation.py
docs/ROTATION-MATCH-requirements-v1.0.md
docs/ROTATION-MATCH-system-design-v1.0.md
```

ビルド変更：現行script_partsの相対順を維持し、factory登録はloader前、純粋RMサービスはUI起動前、DOM bindingは参照対象DOM/関数が準備された位置へ。rotation.cssをgame.cssの後に連結できる最小のビルド拡張を行う（もしくはCSS manifest配列化、旧単一指定も読めること）。素材は既存asset token方式。単一HTMLのオフライン起動を維持する。新設パスは案であり実ファイル作成済みではない。

### 3.2 共通処理変更の制約

| 変更点 | 方針 |
|---|---|
| Freeplayコンストラクタ | RM専用オプションがない場合の名前・CPU・状態署名を完全保持。RM文脈は検証したコピーのみ |
| 起動 | 通常launchMatchの挙動を変えない。共通初期化が必要なら薄い関数に抽出し旧呼出を同じ順で実行 |
| 終局 | `state.final` を冪等なフックで通知。render回数により加算しない |
| 退出 | 旧 `releaseMatch()` とRM `releaseSession()` を区別。各戦終了はRMセットを残し対局インスタンスだけ解放 |
| 牌譜 | 旧viewerのfromResult互換を残し、RMの明示復帰先を追加。非RMの復帰フロー不変 |
| 設定・版 | 製品版とRM各形式版を別管理。LT1・旧再現JSONの意味を変えない |

## 4. 初期局面・ローテーション（RM-01〜04,08）

### 4.1 データ契約（TypeScript風の疑似型、実装はJS）

```ts
type PlayerId = 'YOU'|'A'|'B'|'C';
type Seat = 0|1|2|3; // 東南西北、開始時/現在時点を明示
type EngineId = 0|1|2|3;
type Tenths = number; // safe integer、1単位=0.1pt
type Scenario = { rule:'network'|'m-league'; origin:25000|30000;
  round:3|4; scores:[number,number,number,number]; honba:number;
  kyotaku:number; qijia:EngineId; network:NetworkRule; };
type RotationPlanV1 = { version:1; format:'STANDARD'|'LONG';
  scenario:Scenario; initialSeatOfYou:Seat; direction:'east-to-south'; };
type MatchPlan = { number:1|2|3|4; playerByStartSeat:PlayerId[];
  playerByEngineId:PlayerId[]; engineIdByPlayer:Record<PlayerId,EngineId>;
  humanSeat:Seat; scenario:Scenario; cpuPolicy:'condition-v16'|'rotation-v1' };
```

4人の安定IDはセット内で不変。CPU表示名はCPU A/B/C、YOUは固定（既存viewerがplayer.indexOf('YOU')を使うため）。エンジン内部IDは各戦で担当する立場のIDであり、安定参加者IDとは異なる。ルールタイブレークのために `qijia` をプレイヤー名に合わせて変更しない。

### 4.2 生成手順

1. STANDARD→round=4、LONG→round=3。既存3体系・詳細設定を利用。設計候補：RMでは初回YOU座席とqijiaをrandomにする（局面コードでは復元）。
2. LTRandomMatch.generateを専用生成用乱数で1回呼ぶ。出力scenarioを既存normalizeへ。`miracle` は不可。生成時の本場・供託・qijiaもそのまま固定し、4戦で同じ値を使う。点数合計＋供託×1000＝原点×4を確認。
3. 開始風lに対し `engineId(l)=(qijia+round-1+l)%4`。初回のYOU座席hの次をA、次B、次Cとする（設計候補）。第m戦の `startSeat(p,m)=(initialSeat(p)+m-1)%4`。4戦の座席割当から逆引きmapを生成する。`scenario.scores` 自体を回転させない。
4. 全戦の開始点・座席・親条件・本場/供託・ルールを確認画面に表示。スタート後は不変。各戦の牌山seedは独立に生成し保存、他戦に再利用しない。独立は同一牌山の数学的排除ではない（偶然一致はあり得る）。32bit seedは同一セット内で重複時に再抽選し、既存makeSeedRngを使用。局面生成と演出・対局の乱数を分離する。

例：STANDARD、qijia=2、scores=[38000,32000,18000,12000]、h=0。初期エンジンIDは東=1、南=2、西=3、北=0。戦2はYOUが南、ID=2。南4局の親は常に開始東家である。連荘・西入等で現在風が変わってもその戦の安定参加者↔engineId対応は変えない。

| 戦 | 東家38,000 | 南家32,000 | 西家18,000 | 北家12,000 |
|---|---|---|---|---|
| 1 | YOU | A | B | C |
| 2 | C | YOU | A | B |
| 3 | B | C | YOU | A |
| 4 | A | B | C | YOU |

同点開始は既存生成器の結果を保持。開始順位は `R.settle(s,byEngineId,0).rank` を用いて採用ルール準拠で算出（仮の供託配分によって分類を変えない）。Mリーグの同順位は同順位分類を許す。全員が4つの立場と同じ初期点合計を経験する。ただし順序・牌運・対人相互作用や人間の先読みとCPU第1〜3戦の目標差は残る。

## 5. 状態機械・4戦進行（RM-10〜13）

```mermaid
stateDiagram-v2
  [*] --> SETUP
  SETUP --> PREVIEW: generate / import
  PREVIEW --> READY: start + 初回保存
  READY --> PLAYING: startMatch
  PLAYING --> COMMIT: engine.final
  COMMIT --> INTERIM: 戦1〜3確定
  COMMIT --> FINAL: 戦4確定 + career upsert
  INTERIM --> REPLAY: 今戦選択
  FINAL --> REPLAY: 任意の戦選択
  REPLAY --> INTERIM: 中間へ復帰
  REPLAY --> FINAL: 最終へ復帰
  INTERIM --> READY: next
  FINAL --> PREVIEW: rematch / new
  PLAYING --> SUSPENDED: menu / 中断
  INTERIM --> SUSPENDED: menu
  SUSPENDED --> READY: 未完了戦の再開
  SUSPENDED --> FINAL: 完了セット復元
  FINAL --> SETUP: menu
```

`PAUSED` と `OPTIONS` はPLAYINGのUIサブ状態であり、保存された進行数を変更しない。保存失敗は独立の `saveStatus` とし、COMMITを巻き戻して再精算しない。エンジン例外はINVALIDとし診断出力・境界からの再開（同seed）を可能にする。無効戦を成功扱いしない。

```ts
type MatchResult = { matchNo:number; finalScoresByPlayer:Record<PlayerId,number>;
  matchRanksByPlayer:Record<PlayerId,number>; points10ByPlayer:Record<PlayerId,Tenths>;
  record:Paipu; replayMeta?:RMReplayMeta; }; // 完了後不変
type RMSession = { version:1; sessionId:string; plan:RotationPlanV1;
  matchSeeds:[number,number,number,number]; cpuVersions:string[];
  results:MatchResult[]; createdAt:string; completedAt?:string; source:'new'|'rematch'|'code' };
```

resultsは確定済み戦1..nの連続配列。`completedCount=results.length`、`nextMatch=completedCount+1`（4なら完了）、累積・順位はresultsから導出。外部から受けた累積値を正本にしない。sessionIdはcryptoで生成しREMATCHでも新規。日時は表示・記録用で勝敗に影響させない。

### 5.1 Controller契約

| 操作 | 前提／結果 |
|---|---|
| `prepare(format, ruleConfig)` / `previewFromCode(code)` | 新規計画を返す。保存済みセットは無断で上書きしない |
| `start(plan)` | sessionと全seed作成。初回保存試行→戦1を起動 |
| `startNext()` | readyかinterim、results<4。matchNoとsession generationで二重起動拒否 |
| `onCommittedStep(publicDTO,eventBatch)` | 確定済み公開状態だけからLIVE・ナビ・実況更新 |
| `commitMatch(sessionId,matchNo,finalRecord)` | 現在の戦と一致、最終精算・牌譜を検証。既存結果なら同内容のみ冪等成功、不一致はエラー |
| `openReplay(matchNo)` / `closeReplay()` | 完了戦限定。復帰先は `{sessionId,screen,matchNo}`。結果を変更しない |
| `resume()` | 保存検証・未完了戦を同seedで開始。または完了結果へ |
| `rematch()` / `newMatch()` | 条件維持／新規生成、いずれも新sessionId、新seed、累積0 |
| `leave()` / `discardSave()` | 前者は保存維持・参照解放。後者は明示確認後のみ削除 |

終局フックは`step`で結果がコミットされた後に一度だけ呼ぶ。final検出を`render()`に依存させない。結果取り込み→通常精算照合→マッチ結果を固定→保存→最終戦のみcareer更新→画面描画。各戦の`game`/`state`/思考ログ等は完了結果を独立コピーした後に解放。結果画面はセッションデータだけで描画し、`releaseMatch()`によるDOM消去を前提に再描画。旧game参照を復帰用に温存しない。遅延コールバックはsessionId+matchNo+generationで破棄。

## 6. スコア・LIVE順位・総合条件（RM-06,07,09）

### 6.1 精算の正本

各戦終局の `record().point` / `state.final.point` はengineId順の0.1pt単位の値。既存R.settleによる終局処理がすでに供託を配分しているため、再度供託を加算しない。最終点・rank・pointと保存牌譜を照合。既存ルールの精算手続きとの一致は終局直前の点数と供託を採取した独立監査で確認する（最終点を使って再精算しただけでは同点供託処理を検証できない）。`point` の文字列を小数1桁→符号付き整数に厳格変換し、戦の4人合計0、safe integerを確認して安定ID順に変換。累積 = 4戦分の整数加算。例 +12.3 +(-12.2) = +1 unit = +0.1pt。表示時のみ小数1桁に戻す。

総合順位 `rank(p)=1+ count(total(q)>total(p))`。同点は同順位（提案：競技順位1,1,3,4）。同順位の表示順は安定ID順で優劣に使用しない。同点優勝者全員を記録。個別戦の同点は既存ルールの順位と精算をそのまま利用。1位回数などはタイブレークにしない。

### 6.2 LIVE仮精算

`preview(publicState, committedTotals, mapping)`：公開スナップショットの現在点をengineId順に並べ、残供託を含め `R.settle(s,defen,kyotaku)` で「今の点数で終局したと仮定した」精算を求める。個別戦結果の予測確率ではない。実終局のstate.finalがあるときは実結果を使い、確定済み同戦分を再加算しない。暫定同点もRM順位式で扱う。局中和了/流局の途中状態では精算・点数の一貫性が確認できたコミット時点だけ更新し、一時的な中間配当を二重反映しない。整合性を確認できない場合は直前値に「更新待ち」を表示。

更新キー：sessionId, matchNo, scores by ID, kyotaku, honba, wind, round, dealer mapping, rule, committedTotals。順位・ポイントが変わらなければ順位演出しない。第1〜3戦もLIVE表示し、将来戦を含む予測と誤解させない（「今戦終了仮定」）。

### 6.3 共通総合条件サービス

```ts
projectOutcome(publicContext, paymentByCurrentSeat, continuation, remainingKyotaku)
  => {terminal:boolean, ranksByPlayer, totals10ByPlayer, projectedRank,
      nextContext?, hypothetical:boolean};
requiredWins(publicContext, playerId)
  => {currentProjectedRank, routes:[{method:'tsumo'|'ron',opponentId?,
        targetRank, handPoints, paymentDetail, terminal, assumptions}],
      status:'ok'|'noRouteInScope'|'notAvailable'};
```

`S.context`のseries.cumulativeはエンジンID順のptを期待するため、安定ID→engineId→ptの変換を明示する。`S.payment`, `S.projection`, `S.win`, `S.draw`, `S.baseTable` を共用。ただし既存 `S.requirements` は個別戦順位を評価し、seriesRankを使わないのでそのまま表示しない。非終局でもRM仮精算を別途得る。各投影は実際のcurrent seat→engineId（既存context.ids）→安定IDで変換。現行S.contextの風・ルール制約（南／西、Mリーグは南のみ）を尊重する。

1. ツモ＋他家3人ロン、既存の通常打点候補を列挙。ルール別切り上げ・親子支払・本場・供託を共用計算。ロンは本場等を除いた和了点をラベル、ツモは親子の支払を併記。必要な場合は翻符候補も明示する。
2. `shouldEnd`で実終局／連荘／延長を判定。終局なら総合順位が確定する条件、非終局なら「この和了後の暫定総合首位」等と区別。終局条件の候補と暫定候補は別々に最小打点を選択する。
3. 全相手ルートについて、総合優勝（同点含む）、単独優勝の区別、2位・3位への改善、現順位維持を求める。総合順位判定は整数単位で統一。優勝に必要な打点が探索範囲にない場合は順位上昇条件を示す。
4. 通常単独和了の理論値（既存baseTableは単一役満まで）が初期対応範囲。複数役満・パオ・複数ロン・特殊和了は共通精算により実際の結果を正しく処理するが、ナビ上の厳密な最低条件は別検証。未探索を「優勝不可能」と断定しない。「通常単独和了の範囲では条件なし」。待ち、山残り、手牌成立確率を保証しない。
5. ノーテン宣言は `S.draw/declarationBranches` を共用、既知の公開宣言を固定して残り分岐を列挙。流局・連荘は仮定を明示。パオ等を伴う複雑ケースは未対応表示とし誤った確定条件を出さない。

UIナビは第4戦のみ、初期ON。OFF時はDOM・アクセシビリティ・実況キューから具体的条件を除去する。CPUの評価器には独立して同じ計算基盤を提供し、ON/OFFで行動を変えない。

## 7. 第4戦専用CPU設計（RM-05）

### 7.1 実装方式

第1〜3戦は `condition-v16` へseries引数を渡さない。第4戦のみ新ポリシー `rotation-v1` を明示登録。既存 `ReviewedStrategyAI` の手牌・危険度・速度評価と合法手取得を再利用し、RM目的関数を別モジュールにする。現在のCPUで `c.series` を渡すだけでは多くの戦略を無効にするため、目的注入の接続点を段階的に抽出する。`rank` を総合順位に置換して全コードを流す方法は、個別戦順位・親子・既存防御判断を破壊するため禁止。

```text
OwnObservation + public context + committed points (engine ID order)
  -> RM GoalResolver (standings / conditions)
  -> legal action candidates + existing hand/risk features
  -> RM ObjectiveEvaluator (terminal, target, risk, continuation)
  -> safety/legal gate -> selected reply
```

`rotation-objective.jsfrag` は目標評価のみ、`rotation-policy.jsfrag` は既存候補評価・合法応答への接続。`policy.jsfrag` を変更する場合はデフォルトobjectiveを既存の処理と同一にし、RM以外で新しい判定を呼ばない。vendor・麻雀ルールは変更しない。RMの第4戦専用contextは不変の累積、現在の公開点数、座席、本人の手牌・自分の観測範囲だけを持つ。ゲーム本体、他家未公開手牌、実牌山、未公開裏ドラは渡さない。

### 7.2 複合型の目標選定（初期ヒューリスティック案）

1. 現状仮精算から自分の総合順位を算出し、総合1位候補（同点含む）、単独1位候補、順位改善候補、順位維持候補を生成する。
2. 自分のシャンテン・合法な和了候補・残り巡目・公開情報由来の未知牌上限・公開脅威（リーチ/副露）から到達性を評価。既存の仮打点上限（例: base2000/3000）や手牌評価を出発点とするが、RMの到達性スコアを勝率として表示しない。高打点だけを理由に実現可能と扱わない。
3. 実現性がある優勝ルートを最優先、次いで最善の総合順位改善、順位維持、同順位内のポイント増加。順位維持に対する損失リスクと合法性は常時評価する。優勝目標が見つからない場合は次目標へ。目標の切替はヒステリシス（同じ公開条件で頻繁に揺れない）を持たせる案。
4. 終局候補は確定総合順位で、非終局候補は暫定順位＋次局の可能性で評価。第4戦LONG南3局は、南4局で到達可能な目標までの差を縮めることも評価する。連荘・西入の次局も扱い、無制限の探索はしない。理論上2局分の和了が可能でも保証しない。
5. 同一目標の候補は既存の危険度・速度・打点根拠を比較し、同程度なら従来の決定論的な順序で選択。勝率モデルの校正が終わるまで、ヒューリスティックである旨を診断に残す。

### 7.3 行動別接続・安全ゲート

| 行動 | 専用評価 | 初期の制約 |
|---|---|---|
| ロン・ツモ | 和了後の総合順位、終局か継続か | 優勝/順位改善の確定和了を優先。ロン見送りの新規分岐は合法・非リーチ・公開脅威・十分な巡目・代替ルート等の専用固定試験後のみ有効。ツモ・搶槓・役満・不明配当は初期は受理する保守案 |
| 打牌 | 目標打点に届く候補と危険度 | 既存の合法手、フリテン、リーチ後制約を維持。総合首位維持で安全牌・速度を重視 |
| リーチ | 必要打点・供託・速度・放銃リスク | 宣言可能手のみ。現行のriichi判断を抽出してRM目標に接続 |
| 鳴き・槓 | 速度対打点、親・ライバルへの影響 | 合法候補のみ。喰い替え・槓制約を維持。特殊分岐は保守的に扱う |
| 押し引き | 総合上位相手への放銃の影響、順位維持 | 実際の他家手牌を使わない。既存publicThreatsを利用 |
| 聴牌宣言 | Mリーグの公開宣言分岐、終局・継続の総合順位 | リーチ等の強制宣言を遵守。宣言済み他家だけ固定し後続を列挙 |

暫定段階では、未評価・特殊ケースの従来合法応答へのフォールバックに理由を付ける。エラー時に第4戦全体を黙って通常CPUに戻して合格とすることは禁止。第4戦の目標注入が実際に有効な固定ケースを各行動で作る。RM専用CPUの強さ・優勝率・リスク閾値は独立評価で調整し、実装前に最適と断定しない。

### 7.4 計算量と評価計画

通常和了候補表×4支払方法、流局16mask以下、LONG中間局は有望候補に限った1段先を初期範囲とする。CPU候補評価の追加上限は1判断160候補（仮）、公開局面投影はキー単位でキャッシュ、手牌評価は手牌/公開情報変化で無効化。候補上限に達した場合は決定論的に保守候補を選ぶ。時間制限で乱数や判断が変わる設計にしない。メインスレッド負荷の測定結果を見て上限調整、Worker移行は別工程。

固定局面：個別戦3位・総合首位、総合首位の相手への直撃、同点優勝、優勝圏外から2位、リーチ強制・フリテン、親の連荘、南3→南4、西入、流局宣言など。第4戦通常v16 vs RM CPUを同開始条件・対応seedで比較する。RMの相手構成・座席を均等化し、総合優勝率（同点含む）、平均順位、平均pt、放銃率、目標達成率、合法性、判断時間を併記。勝率だけで採用しない。試験ケース数・閾値はCPU実装工程で確定する。

## 8. UI設計（RM-08〜12,14〜16,18）

### 8.1 画面一覧

| 画面 | 表示／操作 |
|---|---|
| RMメニュー | STANDARD（初期）/LONG、既存ルール入力、NEW MATCH、CONTINUE（保存時）、CAREER、RM局面コード入力 |
| 全戦確認 | 4戦×4人の開始点・座席、初期親・本場・供託、ルール、START/BACK。再生成は開始前だけ |
| 対局 | 既存卓・操作を維持。戦数表示、LIVE順位、確定累積/今戦仮精算/合計。第4戦は総合条件ナビ。右下に実況/解説 |
| 中間結果 | 今戦順位・pt、確定累積・順位変動、次戦の開始点/座席/開始順位、残り条件、REPLAY/NEXT MATCH/MAIN MENU、保存ステータス |
| 最終結果 | 同点含むWINNER、全4戦ポイント・順位、累積pt・順位推移、REPLAY/REMATCH/NEW MATCH/MAIN MENU、局面コード |
| 牌譜 | 既存操作・手牌公開・ツモ切り表示。RM戦番号と戻る先を明示 |
| CAREER | 基本戦績、個人記録、初期順位別、戦略特性、フィルタ、JSON出入、リセット |
| OPTIONS | 共通9項目を維持しRM固有設定を独立表示。対局中ダイアログでも利用 |

現行 `src/index.template.html` は3カラム（info-rail／table／action-rail）。RM右下実況枠はaction-rail内に設置し、鳴き・リーチ・和了等の操作を最優先で保持する。LIVE・総合条件は空き領域と既存assistとの重複を実機で確認し、RM表示中は重複する個別条件説明を折り畳む案（通常モードは変更しない）。RM固有CSSは `.rm-active` 等のスコープ内。高さ不足時は情報・実況領域を折り畳み/内部スクロール、卓や主要アクションを押し出さない。900×600、1280×720、1920×1080、タブレット横画面を検証対象とする。現段階ではDOM実装・実画面のフィット確認は未実施。

### 8.2 UI更新・演出

LIVE表示は安定IDで行をキー管理。順位変動のみ移動アニメーション、同点では順位番号同じ、YOUを明示。モーションOFFで瞬時更新、SE OFFで無音。色だけで優劣を表さず数値/矢印/文字を併記する。第4戦はFINAL MATCH、専用音楽、条件ナビ、強調演出。描画・音響・実況はエンジンを待たせない。ナビ未計算時には「計算中／対象外」を表示し古い条件を誤表示しない。

## 9. 牌譜・再挑戦・局面コード（RM-11,12,17）

### 9.1 牌譜

戦終了時に `record()` の完了牌譜を独立データ化し、既存`readPaipu`で検証。実際のプレイヤー名は各戦の内部ID順に `YOU` / `CPU A` / `CPU B` / `CPU C` を配置する。名前変更は開始署名計算・kaijuより前に注入し、途中変更しない。`openPaipu`を利用するが、RMで旧replayReturnの`state.final`依存を避けるため明示的な復帰コンテキストを追加する。再生中はLIVE実況・RM BGMを停止（設計候補）、既存REPLAYのSE・公開切替を維持。牌譜再生はsession.resultsを変更しない。退出時は`releaseReplay`でカーソル/DOM解放。完了済み戦のみ閲覧でき、次戦seed・未来情報を表示しない。

旧 `ltReplay` 0.04.5 はseries/安定参加者情報を持たずRMの再現には不足。旧形式の仕様を変更せず、RM専用の再現メタ `ltRMReplay:{version:1, plan, matchNo, mapping, cumulative10Before, cpuPolicy, cpuVersion, seed, initialSignature, actions, checkpoint, logSignature}` を別コンテナに格納する案。旧codecの署名・操作照合の考え方を再利用し、RM文脈付き起動から再現する。非対応版は閲覧のみと明記。RMの通常共有牌譜は完了ログだけを出力し、再現用は明示操作のみ。保存中の未完了戦seedや他戦seedを共有牌譜へ含めない。旧LT1のCPU番号・mode番号は変えない。

### 9.2 RM局面コード（仕様候補 RM1）

既存LT1と区別する `RM1-` + canonical base64url（paddingなし）。既存のビットパック・CRC処理の考え方を共用。現行LT1は16byte・22文字payloadだが、RM専用コードは別版とする。16byteの以下の設計で開始局面を自己完結的に復元できる（26文字全長）。この長さは設計上の候補で、未実装。

| byte | 値 |
|---|---|
| 0 | schema=1 |
| 1 | bit0 round-3、bit1 origin30k、bit2 Mリーグ、bit3-4初回YOU座席、bit5-6 qijia、bit7予約0 |
| 2 | low4 honba / high4 kyotaku |
| 3 | rotationRule=0（東→南方向、CPU順固定） |
| 4 | 既存LT1と同じnetwork flags（uma/tripleRon/doubleYakuman/kokushiAnkan/paoAll）。Mリーグ0 |
| 5 | 予約0 |
| 6..11 | 東南西の点数/100、int16 big endian ×3。北はorigin×4−kyotaku×1000−他3点で復元 |
| 12..15 | 先頭12byteのCRC32、uint32 big endian（既存shareCRCと同一仕様を確認） |

復号は文字数・正規表現、canonical再エンコード、CRC、版/予約値、normalize、RM回転規則をすべて検査。コード中に牌山seed、進行数、累積、履歴、IDを含めない。CRCは誤入力検出で認証・改ざん防止ではない。入出力はRM設定画面／開始前・最終結果（発行候補）。復元後の確認画面で開始し、新seedで全戦をプレイする。REMATCHは同planの新session、NEW MATCHは新plan。旧LT1にRMコードを誤入力しても既存データを変えず拒否する。

## 10. 保存・再開・戦績（RM-13,14）

### 10.1 保存方針

初期版はローカル保存1セット枠（設計候補）。現行file://利用時の永続保存にはブラウザ依存・容量制約がある。同期的localStorageの単一キー書込を戦境界でのみ使用し、巨大なログでの容量超過を捕捉する。IndexedDBはfile://互換を確認してから必要なら別実装。キー案：`last-two.rm.save.v1`, `last-two.rm.career.v1`, `last-two.rm.options.v1`。既存設定キーを上書きしない。

開始時にもsaveを生成し、戦1中断から復元可能とする。戦終了ごとに同一キーをスナップショット全体で置換し、保存前にサイズ・スキーマ・整合性チェック。保存するのはplan、全戦seed、CPU版、完了結果/牌譜、開始/完了日時。途中の打牌操作・ライブgame・キャッシュ・実況は保存しない。再開時は完了戦数から未完了戦を導き、同seedで局頭から再開（途中の選択は再現されないため意図的な打ち直しは完全には防げない）。同一版で牌山生成が再現できることを検証し、旧CPU版の未対応はエラー／閲覧・エクスポートのみ。

書込成功時だけ「保存済み」。拒否・容量不足は「保存できません。現在のセッションは継続できます」と表示し、直前の保存を保持。再試行・RMセーブJSONの手動出力/復元を技術候補として用意する（上位要件の自動保存を補完）。上限候補はセーブファイル8MiB、保存時はブラウザquotaを別途確認、過大データの自動切捨ては禁止。牌譜の既存構造上限も守る。ロード前に全結果・マッピング・seed・point・順位・完了数・重複・版を検証し、新規データを確定するまで旧状態を変更しない。複数タブでの同時プレイは初期版の対象外、保存ID/改訂番号の競合を検出したら上書きせず警告する。

### 10.2 最終戦とcareerの整合性

完了saveを先に確定し、careerにsessionIdをキーとする完了レコードをupsert。既存同ID・同内容はno-op、異内容は拒否。career更新が失敗しても完了セットは保持、復元時に再試行可能。両ストレージ失敗時はメモリ保持・手動出力を案内し永続化成功を主張しない。未完了セットはcareerに入れない。保存枠を新しいセットで上書きする前に未反映の完了careerを再試行し、未反映を破棄する場合のみ明示確認。

### 10.3 careerデータモデル

```ts
type CareerEntryV1 = { sessionId:string; completedAt:string; format:'STANDARD'|'LONG';
 ruleKey:string; source:'new'|'rematch'|'code'; finalRank:number; total10:Tenths;
 rankAfterEach:number[]; total10AfterEach:Tenths[]; leaderGapAfterM3_10:Tenths;
 matches:[{startRank:number; finishRank:number; point10:Tenths}, ...unknown[]] };
```

matchesは実際には長さ4の同一型配列。`ruleKey` はrule/origin/network全フラグのcanonical文字列。集計はSTANDARD/LONG、全体、採用ルール別（詳細設定別フィルタは候補）。careerに牌譜・手牌・seedは保持しない。集計値はレコードから再生成でき、保存された集計値を信頼しない。

| 指標 | 定義（初期案） |
|---|---|
| 完了セット数 / 優勝率 | 完了件数N、finalRank=1の件数/N。同点優勝を1回に数える |
| 順位分布 / 平均順位 | rank1..4の各件数/N、平均。順位飛びあり |
| 平均/最高総合pt | total10の平均/最大を表示時ptへ |
| 最大連勝 | completedAt順、同時刻はsessionId順の優勝連続数（端末時計依存）。バックアップ統合後再集計 |
| 最大逆転優勝 | 優勝セットのうち第3戦終了時首位との差が正の最大値。該当なしは— |
| 初期順位別平均pt | 全完了セットの各戦を実開始rankで分類。Mリーグ同点は同じrankに複数件入り得る |
| 首位防衛力 | startRank=1の戦でfinishRank=1の割合 |
| 首位奪取力 | startRank=2でfinishRank=1の割合 |
| 順位上昇力 | startRank=3でfinishRank<3の割合 |
| ラス回避力 | startRank=4でfinishRank<4の割合（同順位で4位がない局面は分母外） |
| 最終戦決定力 | 第4戦で総合順位が上昇したセット数/N |
| 逃げ切り力 | 第3戦時総合1位のうち最終総合1位の割合（同点含む） |

分母0は—、件数併記。REMATCH・局面コードの完了も記録。記録上限候補1万セットまたはシリアライズ2MiBの先に達する方。達したら通知・エクスポートを案内し、履歴を黙って捨てたり二重計上防止IDを削ったりしない。長期運用の圧縮/IndexedDB移行は別途検討する。

careerバックアップ `format:'LAST-TWO-RM-career',version:1,entries`。取込は検証・プレビュー・同ID同内容の重複排除・異内容拒否の上で明示統合。リセット確認時に残存する完了saveから復活しないよう、リセット時の対象完了IDを抑止情報として保存するか、そのsaveも併せて明示処理する。旧バックアップからの意図的復元はユーザー確認を経る。これらは新規提案であり、枠数・上限・統合UIは実装前に確認する。

## 11. 設定・BGM・実況（RM-15,16,18）

### 11.1 設定契約

共通OPTIONS9項目と旧version1/2/3の読込・書出を維持する。RM専用設定は別ブロック・別キー、別バックアップ `LAST-TWO-RM-options` version1。全設定の統合バックアップは将来の形式追加で検討し、旧9項目の組合せ検証を維持する。旧設定JSON読込で既存RM設定を消さない。RM初回のみ既定値を使う。

| 設定 | 値・初期案 |
|---|---|
| format | STANDARD初期、LONG選択可（次回設定として保存可） |
| bgm | ON（音源が無い開発段階は無音）/OFF、初期ON案 |
| bgmVolume | 0..100、40案（SE初期60とは独立） |
| overallNavigator | ON/OFF、初期ON（確定） |
| commentary | FULL/STANDARD/SIMPLE/OFF、初期STANDARD（確定） |

共通モーション・SE音量・速度・打牌操作・牌譜設定は従来どおり。OPTIONSを開いている間は対局停止、閉じる際は元の停止状態へ復帰。ナビや実況のON/OFFは対局の結果・CPU・seedに影響しない。

### 11.2 BGM・SE

BGMはRM専用controller。OPENING、MATCH 1〜3、FINAL MATCH、RESULTの4場面を抽象キーとして定義し、実際の曲数・音源は未確定。少なくとも通常対局曲と第4戦曲を切り替える。ユーザー操作で音声unlock、失敗は無音のまま続行。ループ・フェードは現行SEと別管理し、同時BGMは原則1、フェード時最大2（暫定）。REPLAY／メニュー退出／中断では停止、OPTIONS中は一時停止候補。volume=0/OFFで停止。世代番号で古い非同期再生を破棄、イベント・タイマー・音源を解放。既存モードはBGMを鳴らさない。素材の権利・容量・オフラインデコード確認は後工程。

### 11.3 公開DTOと情報遮断

`Freeplay.state()` は公開状態に近いが `result` が生イベントのclone、`step`のrecordsには未公開手牌/ツモがあり得る。生state・生record・gameを実況へ渡さない。公開DTOを明示列挙・コピー・freezeし、コメント生成器はゲーム・DOM・ストレージ・内部乱数にアクセスしない純粋処理として試験する。classic scriptの共有グローバルにある秘密を技術的に隔離できるサンドボックスではないため、依存ルール、禁止参照の静的検査、非干渉試験を併用する。

```ts
type RMPublicView = { matchNo:number; format:string; wind:number; round:number;
 honba:number; kyotaku:number; remainingDraws:number; doraIndicators:string[];
 players:{id:PlayerId; seat:Seat; score:number; river:string[];
   melds:string[]; riichi:boolean; visibleTileCount:number}[];
 own:{hand:string[]; draw?:string; waits?:string[]};
 confirmedTotals10:Record<PlayerId,Tenths>; liveRanks:Record<PlayerId,number>;
 liveTotals10:Record<PlayerId,Tenths>; navigatorEnabled:boolean;
 visibleConditions?:PublicConditionSummary; };
```

own.waitsは自分が知り得る待ち（合法な公開UIから計算）に限る。暗槓等の表示は実画面で公開済みの範囲だけに投影する。`visibleConditions` はONかつ第4戦のときのみ存在。見えていない牌の枚数を使用する場合も、公開牌と自分の手牌から計算した上限であることを明示し、山残り枚数と表現しない。実況に実牌山、特定牌の山残り、未来ツモ、他家の実待ち、内部思考・評価値、未公開裏ドラ、次戦seedを渡さない。終局時もその時点で公開された情報だけを渡す。CPU手牌公開を選んだ牌譜中にはLIVE実況を生成しない。

### 11.4 イベント・発言基盤

| イベント（公開後のみ） | 主な話者・目的 |
|---|---|
| MATCH_START / ROUND_START | 実況：立場・開幕、解説：公開点差 |
| RIICHI / CALL / KAN | 実況：宣言。解説：公開情報からの一般的意味 |
| WIN / DRAW | 実況：結果・打点、解説：総合順位への影響 |
| LIVE_RANK_CHANGE / LEADER_CHANGE | 実況：暫定順位変化、解説：理由 |
| FINAL_MATCH_START | 両者：最終決戦、公開累積 |
| MATCH_END / SERIES_END | 確定成績・優勝者（同点含む） |

`onCommittedEvents(publicView,events,preferences)`→`CommentLine[]`、各行に `{eventId,speaker,text,priority}`。イベントIDはsession generation + matchNo + hand ordinal + committed serial + type/ordinal。重複抑止。和了・順位変動など同じ事象は一組の掛け合いへまとめる。LIVE順位を確定と表現しない。CPUの意図を断定しない。ナビOFF時は条件タグ付き発言を生成せず、既存表示/待機キューからも消去する。

初期の技術値（試遊調整前）：履歴40行、待機8件、1イベント最大2発言、同文・同イベント抑止、低優先発言は連続表示を間引く。FULLは公開イベントを広く、STANDARDは重要宣言・決着・大きな順位変動・戦境界、SIMPLEは和了/流局/順位変動/戦境界、OFFは生成停止・表示クリア。文章の選択はイベントIDのハッシュ等で決定論的に行うか専用乱数を使い、ゲームのMath.random/seedを消費しない。発言表示待ちで対局を停止しない。実況文・人物像・具体的発言頻度・優先順位は実装後に試遊して決定するという上位方針を維持。現時点で文章辞書を完成させない。

## 12. 性能・ライフサイクル

- 同時に生きるFreeplayは原則1。完了戦は4戦分の牌譜・最小限の再現メタのみ。通常プレイ時のCPU思考ログは既存設定を尊重し、RM保存には含めない。診断ログは別出力。
- LIVE計算は公開点数変化でのみ、条件ナビは公開contextキー変化かON切替でのみ、CPU条件計算は別キャッシュ。描画側で毎打牌全ルート探索しない。順位推移は確定4戦の小さなデータのみ。最大1局のreplay cursorを維持。
- メニュー退出、REMATCH、新規開始、例外時にタイマー、RAF、SE/BGM、実況キュー、キャッシュ、DOMハンドラ、旧game参照を解放。RMの完了牌譜は現セット閲覧中だけメモリに保持し退出時解放。永続saveは維持する。
- 各戦終了時のみ保存。career集計は完了時・読込時・戦績画面フィルタ変更時。UIの描画ごとにJSON全体を再シリアライズしない。
- 負荷目標（暫定・計測機材を報告）：通常LIVE/実況追加処理p95 16ms以内、条件ナビのキャッシュhit p95 5ms以内・miss p95 50ms以内、同条件の第4戦CPU p95は基準v16の1.5倍を目安。保存・大規模career集計は別測定。遅い場合は最適化または表示遅延、判断の時間依存変更はしない。固定値は未計測であり保証ではない。
- 最終耐久で512対局以上（128セット以上）を目標とし、STANDARD/LONG、3ルール体系、ネット詳細32通りを分散。8時間実時間連続稼働は別ゲート（短時間加速試験と混同しない）。GC後ヒープ・ブラウザ全体メモリ・処理p50/p95/p99/max・保存時間/サイズ・残存game/listener/audioを追跡。許容増加は環境と温機時基準から決定。前回の性能改善版を同環境で比較し、単調増加や停止後参照残りを調査する。

## 13. 受入試験・CI（未実行の計画）

| ID | 主な試験 | 合格条件 |
|---|---|---|
| T01 RM-01〜04 | 2形式×3ルール体系×4初回座席×4qijia=96割当条件、ネット32詳細条件を分散。供託/本場/同点/飛び/西入 | 各人4立場1回、点保存、既存終局準拠 |
| T02 RM-06/07 | 固定精算、0.1pt整数、負数、同点2/3/4人 | 個別戦既存精算一致、合計・順位・同点優勝一致 |
| T03 RM-09 | LIVEと終局精算、供託変動、連荘・延長、ツモ/ロン別・同点条件 | 独立計算一致、非終局を確定としない、未探索の断定なし |
| T04 RM-05 | 第1〜3戦の同seed比較、第4戦固定CPU目的・合法行動・LONG、通常v16比較 | 旧行動不変、専用目的が作動、違法行動0 |
| T05 RM-08〜11 | 開始表→全4戦、戻る/連打/中断、同点優勝、REMATCH/NEW MATCH | 状態遷移・表示・一度だけ加算、再挑戦の条件/seed契約一致 |
| T06 RM-12 | 中間・最終の全戦牌譜、前後・任意移動、公開切替、旧codec | 表示・復帰・確定成績一致、旧形式互換 |
| T07 RM-13 | 初回・全戦境界で再起動、途中中断、保存拒否/破損/quota/旧版/重複コミット | 同seed再開、破損拒否、保存成功誤表示0、結果重複0 |
| T08 RM-14 | 完了・未完了・同点・連勝・分類・import・最終保存途中障害 | 独立集計一致、sessionId重複0、リセット復活なし |
| T09 RM-17 | 全フラグ・同点・本場・供託・版/CRC/予約値/入力長の検証 | roundtrip完全一致、seedなし、破損時旧データ不変 |
| T10 RM-15/16 | 設定切替、BGM unlock失敗/退出、旧形式1/2/3、旧LT1/牌譜 | 既存機能不変、音源残存0、OFFでも同seed同操作の結果一致 |
| T11 RM-18 | hidden情報だけ変更した同一公開DTO、ナビOFF、頻度、履歴・キュー上限 | 出力同一、秘密の参照なし、結果非干渉、上限順守 |
| T12 全要件 | 既存64対局回帰、設定39,072/118、局面102、旧8メニュー＋RM、旧9プレイ条件＋RM | 旧試験の対象・件数を維持しRMを追加、失敗0 |
| T13 非機能 | 512対局以上、8時間、GC/描画/音源/ストレージ、ファイル直起動、PC/タブレット | 正常完了・監査一致、異常・資源残存を記録、実機未実施は明記 |

96条件は割当の純粋試験数であり96対局実施済みという意味ではない。ネット32設定、2原点、両形式の網羅方法をハーネスに定義し、全直積実対局と代表条件分散を区別する。CPU全役満などの特殊ケースは固定合法牌山を用い、自然発生任せにしない。複数和了・パオ・搶槓・途中流局は既存エンジン準拠とナビの適用範囲を別々に検証する。

### 13.1 CIとゲート

既存 `scripts/test-compatibility.py` はmenu16、設定39,072、個別118、generation102、UI9、対局64の期待数を固定している。RM追加でメニューが9個になるので、旧8メニューの試験対象を明示し、別RMメニュー試験を増設する。旧テストの期待値を安易に上書きして範囲を縮小しない。`scripts/test-rotation.py --smoke/--full` を追加する案。PRではbuild/syntax/旧smoke/RM unit・integration・privacy、統合前は旧full+RM full+性能回帰。現行CIのfullを短縮する場合は別途合意が必要。実時間8時間は専用環境で実施・ログ保存。テスト記録はsource hash、seed、case ID、実行数、完了数、異常数、未実施理由を含む。

## 14. 実装工程と完了基準

| 工程 | 実装対象 | 次工程へのゲート |
|---|---|---|
| P1 | scenario/rotation/session/standings、最小match bridge | T01/T02、既存エンジンで4戦完了、二重計上0 |
| P2 | conditions、RM objective/CPU | T03/T04、総合目標作動、既存CPU回帰 |
| P3 | 専用setup/live/results UI | T05、画面とナビ正確、旧画面維持 |
| P4 | replay adapter/save/REMATCH/code | T06/T07/T09、全戦再生・再開・局面復元 |
| P5 | career | T08、重複0、同点集計・バックアップ |
| P6 | public-view/commentary | T11、漏洩・結果干渉0、暫定文言で基盤完成 |
| P7 | BGM/SE・演出・OPTIONS | T10、最終戦切替・退出解放 |
| P8 | 試遊・調整 | CPU目標閾値、実況文、画面、BGM素材の決定 |
| P9 | 統合互換性 | T01〜12全て、未解決重大問題0 |
| P10 | 長時間耐久・追加最適化 | T13、実時間試験と実機制約明記 |
| P11 | GitHub正式移行 | 分割source/CI/docs/生成HTML、再現可能な配布 |

工程ごとに小さな変更差分、受入試験、ロールバック可能な版を作る。P1ではCPU未完成なら第4戦を開発限定スタブで進行検証し、RM完成版と表記しない。P2以降で正式CPUへ置換。0.10.9系の小版番号は各工程の実績に応じ付番し、既存製品版とフォーマット版を混同しない。

## 15. 要件トレーサビリティ

| 要件 | 詳細章 | 試験 |
|---|---|---|
| RM-01,02,03,04 | 4,5 | T01 |
| RM-05 | 6,7 | T04 |
| RM-06,07 | 6 | T02 |
| RM-08 | 4,8 | T05 |
| RM-09 | 6,8 | T03/T05 |
| RM-10,11 | 5,8,9 | T05/T06 |
| RM-12 | 9 | T06 |
| RM-13 | 5,10 | T07 |
| RM-14 | 10 | T08 |
| RM-15 | 11,12 | T10 |
| RM-16 | 2,3,11,13 | T10/T12 |
| RM-17 | 9 | T09 |
| RM-18 | 11,12 | T11 |
| 非機能要件 | 3,12,13 | T12/T13 |

## 16. 追加判断・未確定事項とリスク

以下は設計上の提案。上位要件の18項目を変更しない。

| ID | 追加判断・未確定点 | 取扱い |
|---|---|---|
| D01 | 初回YOU/親起点はランダム、東→南方向、CPU順固定、本場・供託を全戦で固定 | P1の仕様案。既存generator出力を尊重 |
| D02 | 同点総合順位の番号は1,1,3,4、整数0.1pt | P1の採用候補 |
| D03 | 仮精算は残供託を既存ルールで配分、ナビは通常単独和了/単一役満までを初期範囲 | P2で精算・特殊条件照合。不可能断定禁止 |
| D04 | RM CPU目標注入・見送り・候補160上限・到達性評価 | P2で実装/固定試験。最適な閾値・強さは未確定 |
| D05 | セーブ1枠、開始時も保存、手動JSON、保存容量候補 | P4でブラウザfile:///quota確認。拒否時は明示 |
| D06 | RM1 26文字・16byte・CRC、RM専用再現形式 | P4で実装・版検証。LT1との混同防止 |
| D07 | careerレコード上限・統合/リセット、詳細分析指標 | P5で集計と障害回復。ユーザー確認に応じ調整 |
| D08 | BGM初期ON・音量40、4場面キー、REPLAY時停止 | P7で音源・聴感確認。曲数/素材未確定 |
| D09 | 実況履歴40/待機8/1イベント2行 | P6の技術仮値。P8で文章・発言条件調整 |
| D10 | UIの具体配置・折畳み、性能目標値 | P3/P8/P10で実画面計測。保証ではない |

最大の技術課題はCPUの目的関数変更。seriesの既存計算は利用できるが、戦略分岐が単戦を前提とするためP2は独立工程とする。次点はplayerId変換（開始風と現在風を混同しない）、永続保存とcareerの冪等性、REPLAY復帰とメモリ管理、公開DTOの情報漏洩防止。公平性は開始条件の一巡を意味し、実力だけで順位が決まることを保証しない。オフラインでの保存・再現は改ざん防止や競技認証ではない。

### 次の実装開始範囲

P1「ローテーション・4戦進行・総合精算」のみ先行する。P1では音源・実況文・career UIやRM専用CPUの戦略詳細を実装しない。現行ソースのバックアップ・基準hashを維持し、通常モードの挙動不変を確認してからP2へ移る。

## 17. 変更履歴

| 版 | 日付 | 内容 |
|---|---|---|
| 1.0 | 2026-12-15 | 上位RM-01〜18と実際の0.10.8.4ソースを照合し、システム境界、データ契約、状態遷移、回転、精算、CPU、UI、保存、実況、受入試験を設計。実装未実施。 |

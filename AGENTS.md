# watercolor-walk

水彩画風の架空の街を、3Dで自由に歩いて回るWebアプリ。

## 決定事項

- 舞台は南欧風の海辺の坂の街。絵柄は水彩。
- 街全体を3Dで作り、自由に歩けるようにする。360°の絵を飛び移る形は2026-12-17にやめた。
- 地図を押すと名所へ飛べる。道には道しるべを立てる。
- 光は歩いた場所に合わせて、夜明けから夕暮れへ変わる。
- 名所と時間の対応は固定する。灯台（夜明け）→階段の路地（朝）→広場（昼前）→市場通り（真昼）→港（午後遅く）→入り江の浜（夕暮れ）。
- 地図は訪れた名所に色がつく。歩く範囲は制限しない。地図で飛べるのは、訪れた名所と次の名所だけ。
- 海は西側。夕日は海に沈み、朝日は内陸の丘から昇る。
- 人は描かない。猫や洗濯物、椅子で気配を出す。
- 6枚の絵は、3Dの色と配置の見本として使う。アプリの画面には出さない。
- 絵はKaggleかColabの無料GPUで、SDXL 360 Diffusionを使って生成する。

- 画像の生成は公式のColab CLI（`colab`）で端末から行う。ブラウザでの手作業はしない。
- 灯台の絵は`images/lighthouse.png`（seed 2）に決まった。これを絵柄の基準にする。
- 残り5か所の絵も`images/`に選んだ。seedは路地3、広場3、市場通り2、港1、入り江の浜5。
- 継ぎ目は`scripts/fix_seam.py`で周りだけ描き直す。6か所とも強さ0.5を採用した。直す前の絵は`images/original/`にある。
- くすみは`scripts/finish.py`で補正し、`reference/`に書き出す。`images/`の絵は補正しない。どちらも見本なので、ビルドには含めない。
- Gitに入れる絵は`reference/`のWebP 6枚だけ。`images/`（`original/`を含む）と`out/`はGitに入れず、手元にだけ置く。
- アプリはThree.jsとViteで作る。モデルや画像の素材は使わず、形も模様もコードで作る。

## 現状と残り

灯台から入り江の浜まで歩ける。公開先はGitHub Pages（https://hitsan.github.io/watercolor-walk/ ）。`main`へpushすると`.github/workflows/deploy.yml`がテストとビルドをして公開する。

## コードの分担

- `src/main.js`: 起動、歩行、地図での移動、毎フレームの更新
- `src/math.js`: 補間、乱数、向きつきの物を基準にした座標変換
- `src/world/`: 街の決まりごと。描画はしない
  - `spots.js`: 名所の一覧
  - `tour.js`: 巡る順番と、地図で飛べる名所の規則
  - `terrain.js`: 地形の高さ、道、時刻。描画と歩行が同じ高さを使う
  - `town.js`: 家や木や屋台の配置と、ぶつかる範囲。乱数の種は固定で、置く順番を変えると街の形が変わる
  - `walker.js`: 歩ける範囲の規則
  - `light.js`: 時刻ごとの光と空の色
- `src/build/`: 立体の組み立て
  - `build.js`: 配置から街全体を組み立てる
  - `geometry.js`: 頂点をまとめる道具
  - `parts.js`: 家と小物で共に使う部品
  - `house.js`、`props.js`、`land.js`: 家、小物、地面と階段と丘
  - `plants.js`: 草木。数種類の形を使い回す
- `src/paint/`: 描画
  - `stage.js`: 画面、カメラ、光、影の準備
  - `noise.js`: にじみの模様
  - `paint.js`、`sky.js`: 水彩の材質、空と海
  - `finish.js`: 仕上げ（筆のむら、鉛筆の線、紙の目）
  - `pace.js`: 重さに応じた解像度の上げ下げ
  - `shade.js`: 影を描き直すかどうかの判断。影は変わったときだけ描く
- `src/ui/`: 操作（`controls.js`）、画角（`lens.js`）、地図（`map.js`）、保存（`storage.js`）

開発用サーバーでは、ブラウザのコンソールで`walk.go(x, z, 向き)`を使うと好きな場所へ移れる。

## 環境

`nix develop`かdirenvで入る。python（numpy、pillow、pytest）、`colab`、nodeが使える。

`colab`は`--auth=adc`を付けて呼ぶ。ログインはユーザーが`gcloud auth application-default login`で行う（Colab用の`--scopes`が要る）。無料アカウントでもT4を取れるが、同時に使えるのは1つと見られる。使い終わったGPUは`colab stop`で解放する。

`colab exec`は30秒出力がないと失敗するので、モデルの読み込みや生成では`--timeout 0`を付ける。

## テスト

画像の処理は`pytest`、歩ける範囲や配置、巡る順番の規則は`npm test`で検証する。どちらもGPUは使わない。

```sh
pytest -q
npm test
```

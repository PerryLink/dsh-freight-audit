# dsh-freight-audit

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness（DSH）向けの完全ローカル運賃請求照合・過払い回収監査プラグインです。キャリア料金表のバージョン管理、重量・燃油サーチャージ比率によるセント単位の期待運賃計算、過払い・不足差額の集計、`.xlsx` 監査調書および異議申立 CSV 出力を行います。

![dsh-freight-audit ツールカード](docs/assets/dsh-freight-audit-tool-card-2026-12-13.png)

## 概要

`dsh-freight-audit` は 8 つのオフライン運賃監査ツールを提供し、料金表バージョン管理と期間重複チェック、CSV 請求書の明細照合（`round((base_cents + per_kg_cents × weight_kg) × (1 + fuel_pct/100))`）、過払い・不足・純回収額サマリー、数式インジェクション対策済み異議申立 CSV 出力、`.xlsx` 監査調書出力、公開ゾーン料金照会、料金表検証、12 種の付帯料金チェックをローカルで完結させます。

## クイックスタート

1. DSH プロファイルにインストールします：

```bash
dsh plugin --profile <profile> add dsh-freight-audit
```

### インストール後まず試すプロンプト

> 運送会社の請求書を料金表と 1 件ずつ照合し、過払い・不足の差額と回収見込額を算出してください。

*(同梱サンプル：`samples/quickstart/input/bills.csv`)*

2. 同梱サンプルでオフライン検証を実行します（末尾に `quickstart ok` を出力）：

```bash
node samples/quickstart/run.mjs --check
```

3. `freight_ratecard` で料金表を登録し、`freight_audit` で請求書 CSV を監査した後、`freight_recovery_summary`・`freight_dispute`・`freight_export` を呼び出します。

![dsh-freight-audit クイックスタート出力](docs/assets/quickstart.png)

## 主な機能

- **料金表バージョン管理と重複防止**：`freight_ratecard` は同一キャリアの有効期間重複（`E_FREIGHT_RATE_OVERLAP`）や重複バージョン（`E_FREIGHT_RATE_DUPLICATE`、上書き時は `replace: true`）を自動ブロックします。
- **整数セント計算と回収サマリー**：`freight_audit` が期待額と差額をローカル `bills` テーブルに記録し、`freight_recovery_summary` が過払い・不足・純回収額を読み取り専用で集計します。
- **異議申立 CSV と `.xlsx` 調書出力**：`freight_dispute` は差額ゼロ以外の明細を安全な CSV に出力し、`freight_export` は `billed/expected/variance` `.xlsx` 調書を生成します。
- **読み取り専用チェックツール群**：`freight_zone_lookup`、`freight_ratecard_validate`、`freight_accessorial_check`（12 種の付帯料金検証）。

## 動作の仕組み

![dsh-freight-audit ワークフロー図](docs/assets/dsh-freight-audit-flow-v5-light.svg)

請求書 CSV と料金表 JSON から 1 件ごとにセント単位の期待額と `billed - expected` 差額を算出し、`$DSH_HOME/storages/dsh-freight-audit`（`rates`・`bills` テーブル）へ保存します。2 つの R1 エクスポートツールは `realpath` 制限下の `exports/` にのみ出力します。

## コマンド・ツール・UI

8 つのツール（R0 読み取り専用 / R1 ローカル書き込み）を登録します：

| ツール名 | リスクレベル | 役割 |
| --- | --- | --- |
| `freight_ratecard` | R1 (`set`) / R0 (`list`) | バージョン付き料金表の登録・一覧表示 |
| `freight_audit` | R1（ローカル書き込み） | 請求書 CSV を料金表と照合し差額を保存 |
| `freight_zone_lookup` | R0（読み取り専用） | 公開ゾーン料金 CSV の照会 |
| `freight_recovery_summary` | R0（読み取り専用） | 過払い・不足・純回収額の集計 |
| `freight_dispute` | R1（ローカル書き込み） | 差額明細の異議申立 CSV 出力 |
| `freight_export` | R1（ローカル書き込み） | `billed/expected/variance` `.xlsx` 調書出力 |
| `freight_ratecard_validate` | R0（読み取り専用） | 料金表の金額・燃油率・有効期間の検証 |
| `freight_accessorial_check` | R0（読み取り専用） | 12 種の付帯料金・上限・重複チェック |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

Schemastery の `Config` キーはありません。ローカル保存先は環境変数で上書きできます：

| 環境変数 | デフォルト値 | 説明 |
| --- | --- | --- |
| `DSH_FREIGHT_HOME` | `$DSH_HOME/storages/dsh-freight-audit` | ローカル保存ルート（`rates`・`bills`・`exports/`） |

詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

## セキュリティ境界・権限・既知の制限

- **完全オフライン**：HTTP/DNS/WebSocket 通信は一切行わず、TMS や運送会社ポータルへ接続しません。元の請求書 CSV は変更しません。
- **パストラバーサルおよび CSV 数式インジェクション対策**：出力ファイル名は `[A-Za-z0-9._-]{1,120}` に制限され `realpath` で `exports/` 内に閉じ込められます。異議申立 CSV は `=`・`+`・`-`・`@` で始まるセルを無害化します。
- **適用範囲**：合成サンプルで検証済みの `alpha` 段階であり、正式なクレームや法的手続きを代替しません。推奨バッチサイズは CSV 5 MB 以下です。

## 互換性

<!-- automd:compat -->
Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応済み） · License: Apache-2.0
<!-- /automd:compat -->

ランタイム依存：`fflate`、`xlsx`、`zod`。

## 拡張と応用

- **物流買掛金ワークフロー**：`freight_ratecard_validate` と `freight_accessorial_check` で事前検証し、`.xlsx` 調書を `dsh-excel-reconcile` や `dsh-ap-three-way` と連携できます。
- **案件別ストレージ分離**：`DSH_FREIGHT_HOME` を切り替えて事業部・監査期間ごとに分離保存できます。

## FAQ

**元の請求書 CSV ファイルは変更されますか？**
いいえ。すべての状態と出力は `DSH_FREIGHT_HOME` およびその `exports/` にのみ書き込まれます。

**ゾーン料金や付帯料金が `freight_audit` に自動加算されない理由は？**
`freight_audit` は料金表の重量＋燃油比率のみを決定論的に計算し、ゾーン照会と付帯料金検証は独立した R0 ツールとして分離しています。

**`E_FREIGHT_RATE_OVERLAP` / `E_FREIGHT_RATE_DUPLICATE` が出た場合は？**
既存バージョンの `effective_to` が省略されていないか（無期限 `9999-12-31` 扱い）確認し、既存バージョンの上書き時は `replace: true` を指定してください。

## エコシステムと相互運用

PerryLink DSH プラグインファミリーの一員で、`dsh-excel-reconcile`、`dsh-ap-three-way`、`dsh-demurrage-ledger`、`dsh-deliverables` と連携します。全一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) ライセンスで公開されています。

# Colorful Indentation

インデントレベルを虹色で色分けする VS Code 拡張機能です。コードの構造を一目で把握しやすくなります。

## 主な機能

- **虹色インデント**: 各インデントレベルを異なる色でハイライト表示します。色は `colorfulIndentation.colors` の順に繰り返し使われます。
- **エラー検出**: タブサイズの倍数になっていない不正なインデントをハイライトします（例: タブサイズが 2 なのに 3 スペースでインデントされている場合）。
- **タブ/スペース混在検出**: タブとスペースが混在しているインデントを検出してハイライトします（`colorfulIndentation.tabmixColor` を設定した場合）。
- **2 種類のインジケータースタイル**: クラシック（インデント幅全体を着色）またはライト（左ボーダーのみ着色）を選べます。
- **言語別制御**: 特定の言語を対象に含めたり除外したりできます。

## 使用方法

インストールするだけで、開いているエディタのインデントに色が付きます。

### インジケータースタイル

- **`classic`**（既定）: インデント幅全体を背景色で塗りつぶします。
- **`light`**: VS Code 標準のインデントガイドのように、色付きの縦線だけを表示します。線の太さは `colorfulIndentation.lightIndicatorStyleLineWidth` で変更できます。

> **ヒント**: `light` スタイルを使用する場合、VS Code 標準のインデントガイドと重なるため、`"editor.guides.indentation": false` で標準ガイドを無効にすることをお勧めします。

### エラーハイライトの除外

- `colorfulIndentation.ignoreErrorLanguages` に含めた言語では、不正なインデントのハイライトを行いません（`"*"` ですべての言語で無効）。
- `colorfulIndentation.ignoreLinePatterns` の正規表現にマッチする行は、エラーハイライトの対象外になります。既定値は次のとおりで、ブロックコメントの行（` * ...`）と行コメント（`// ...`）をスキップします。

```json
["/[ \t]* [*]/g", "/[ \t]+[/]{2}/g"]
```

### 設定例

```json
{
  "colorfulIndentation.colors": [
    "rgba(255,255,64,0.07)",
    "rgba(127,255,127,0.07)",
    "rgba(255,127,255,0.07)",
    "rgba(79,236,236,0.07)"
  ],
  "colorfulIndentation.indicatorStyle": "light",
  "colorfulIndentation.excludedLanguages": ["plaintext"],
  "colorfulIndentation.ignoreErrorLanguages": ["markdown"]
}
```

## 設定

VS Code の設定画面 (`Ctrl+,`) から、表示のカスタマイズが可能です。色には hex・rgb・rgba などの Web で使える形式を指定できます。

| 設定                                               | 既定値                | 説明                                                                                                                                            |
| -------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `colorfulIndentation.colors`                       | 4 種類の RGBA 色      | インデントレベルに使用する色の配列。任意の個数を指定でき、順に繰り返し使われます。                                                              |
| `colorfulIndentation.errorColor`                   | `rgba(128,32,32,0.3)` | 不正なインデントの色。                                                                                                                          |
| `colorfulIndentation.tabmixColor`                  | `""`                  | タブとスペースが混在しているインデントの色。空文字列の場合は混在の検出を行いません。                                                            |
| `colorfulIndentation.indicatorStyle`               | `classic`             | `classic`: インデント幅全体を着色、`light`: 左ボーダーのみ着色。                                                                                |
| `colorfulIndentation.lightIndicatorStyleLineWidth` | `1`                   | `light` スタイル使用時のボーダー幅（ピクセル）。                                                                                                |
| `colorfulIndentation.colorOnWhiteSpaceOnly`        | `false`               | `false` の場合、行頭の空白の後に続く文字も含めてタブサイズの倍数の幅まで着色します。`true` にすると空白文字（スペース・タブ）のみを着色します。 |
| `colorfulIndentation.includedLanguages`            | `[]`                  | 有効にする言語 ID の配列。空の場合はすべての言語で有効です。                                                                                    |
| `colorfulIndentation.excludedLanguages`            | `["plaintext"]`       | 無効にする言語 ID の配列。                                                                                                                      |
| `colorfulIndentation.ignoreErrorLanguages`         | `["markdown"]`        | 不正なインデントのハイライトを行わない言語 ID の配列（`"*"` ですべての言語）。                                                                  |
| `colorfulIndentation.ignoreLinePatterns`           | 上記参照              | エラーハイライトの対象外にする行の正規表現パターンの配列（`"/pattern/flags"` 形式も可）。                                                       |
| `colorfulIndentation.updateDelay`                  | `100`                 | 編集してからデコレーションを更新するまでの遅延時間（ミリ秒）。                                                                                  |

## 動作要件

- VS Code `^1.120.0`

## 既知の問題

- 設定変更を反映するにはウィンドウのリロードが必要です。設定変更時には自動的にリロードを促すプロンプトが表示されます。

## リリースノート

全リリース履歴は [CHANGELOG.md](./CHANGELOG.md) を参照してください。

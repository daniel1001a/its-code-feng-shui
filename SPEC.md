# SPEC.md — Code Feng-Shui 代碼風水學

**版本** 0.1.0 · **狀態** Phase 0 待 PO 批准 · **最後更新** 2026-07-29

> 變更本文件需 PO 批准，且必須在 `DECISIONS.md` 留下 ADR。

---

## 1. 定位

**一句話**：把 AST 靜態指標翻譯成風水羅盤與五行批命，讓工程師願意主動分享自己的
code review 結果。

**核心洞察**：玄學是糖衣，藥是真的 code review。每一條批語後面必須附一行具體可執行的
重構建議，含行號範圍。沒有藥的糖衣是笑話；有藥的糖衣是產品。

**它替使用者完成的工作**：30 秒內對一段程式碼得到一份「好笑但準確」的品質判決，
並且拿到一張想貼到社群的卡片。

### 1.1 目標使用者

任何寫程式的人，尤其是會逛 HN / Reddit / X 的開發者。
使用情境是「我剛寫完/剛看到一段可疑的程式碼，想知道它有多糟，順便想笑一下」。
不是 CI 品質閘門，不是團隊治理工具。**單檔、當下、可分享**。

### 1.2 成功指標

| 層級 | 指標 | 目標 |
|------|------|------|
| 產品 | 完成一次分析的訪客比例 | > 45% |
| 產品 | 分析後點下「生成分享卡」的比例 | > 12% |
| 產品 | 從貼上到看到定盤的中位時間 | < 2s |
| 品質 | 使用者回報「建議不可執行」的比例 | 趨近 0（每條建議都有行號與動作動詞） |
| 成長 | 首月 GitHub star | > 500 |
| 成長 | 等待名單（repo 掃描）留信箱數 | > 200（用來驗證 Pro 需求是否存在） |
| 韌性 | LLM 失敗時仍完整輸出結果的比例 | 100% |

**反指標**（出現代表方向錯了）：使用者要求「多檔上傳」的聲量大於「建議不準」的聲量
—— 那代表他們把它當工具而不是玩具，該重新想定位。

---

## 2. 範圍

### In Scope（MVP）

- 貼上程式碼或拖曳單一檔案
- 支援 TypeScript / JavaScript、Python、Go、Rust
- 10 項 AST 指標 → 五行分數 → 羅盤 + 雷達圖 + 吉凶等級 + 煞氣清單
- 3 條化解之法（可執行的重構建議，含行號）
- 一鍵生成分享卡 PNG（1200×630，中文字型正確嵌入）
- 正經模式切換
- 深色主題（**不做淺色**，理由見 ADR-004）

### Out of Scope（明確不做）

✗ 整個 repo 掃描 ✗ 使用者帳號 / 資料庫 ✗ VS Code 外掛 ✗ 歷史趨勢圖
✗ 多檔案上傳 ✗ 付費機制 ✗ i18n 框架（只做繁中 + 英文兩份文案）

**唯一預留的擴充**：評分引擎抽成獨立純 TypeScript 套件（`packages/engine`，
不依賴 DOM、不依賴 React），之後 CLI / GitHub Action / VS Code 三個殼直接吃。
見 ADR-002。

---

## 3. 鐵則

R1 分層 / R2 隱私 / R3 韌性 / R4 雙模式 / R5 效能 — 定義見 `CLAUDE.md`。
本規格中所有設計皆須可回溯到這五條。

---

## 4. 資料流

```
┌──────────────────────── 瀏覽器（一切都在這裡發生） ────────────────────────┐
│                                                                          │
│  ┌─────────────┐                                                         │
│  │  貼上 / 拖曳 │  原始程式碼字串                                          │
│  └──────┬──────┘                                                         │
│         │  postMessage(source, langHint)                                  │
│         ▼                                                                │
│  ╔═══════════════════ Web Worker（R5：主執行緒不卡） ═══════════════════╗  │
│  ║                                                                     ║  │
│  ║   ┌──────────────┐   lazy load .wasm   ┌────────────────────┐       ║  │
│  ║   │ 語言偵測      │ ──────────────────▶ │ tree-sitter grammar│       ║  │
│  ║   └──────┬───────┘                     └─────────┬──────────┘       ║  │
│  ║          │                                       │                  ║  │
│  ║          ▼                                       ▼                  ║  │
│  ║   ┌──────────────────────────────────────────────────────┐          ║  │
│  ║   │  parse → Tree                                        │          ║  │
│  ║   └───────────────────────┬──────────────────────────────┘          ║  │
│  ║                           ▼                                         ║  │
│  ║   ╔═══════ packages/engine（純函數．零 DOM．零網路．R1）═══════╗     ║  │
│  ║   ║                                                          ║     ║  │
│  ║   ║   單次 cursor walk  →  RawFacts                           ║     ║  │
│  ║   ║          ▼                                               ║     ║  │
│  ║   ║   10 個指標函數     →  MetricResult[]   （0..100 整數）    ║     ║  │
│  ║   ║          ▼                                               ║     ║  │
│  ║   ║   五行權重映射       →  ElementScores  木火土金水          ║     ║  │
│  ║   ║          ▼                                               ║     ║  │
│  ║   ║   煞氣門檻判定       →  ShaFinding[]   （含行號＋模板槽）   ║     ║  │
│  ║   ║          ▼                                               ║     ║  │
│  ║   ║   吉凶等級          →  Verdict                            ║     ║  │
│  ║   ╚══════════════════════════╤═══════════════════════════════╝     ║  │
│  ╚══════════════════════════════╪═════════════════════════════════════╝  │
│                                 │ Verdict（純數字＋代碼＋行號）            │
│         ┌───────────────────────┼───────────────────────┐                │
│         ▼                       ▼                       ▼                │
│  ┌─────────────┐        ┌──────────────┐        ┌──────────────┐         │
│  │  羅盤 / 雷達 │        │ 本地模板文案  │        │  分享卡 Canvas│         │
│  │  煞氣卡      │        │ 玄學│正經     │        │  1200×630    │         │
│  │             │        │ 繁中│英文     │        │  端側產 PNG   │         │
│  └─────────────┘        └──────┬───────┘        └──────────────┘         │
│                                │                                         │
│                                │ LlmPayload（< 500 tokens，無原始碼）      │
└────────────────────────────────┼─────────────────────────────────────────┘
                                 │  ✱ 唯一一次出網。失敗即用左側模板結果。
                                 ▼
                    ┌──────────────────────────┐
                    │  Cloudflare Worker        │
                    │  · 白名單校驗 payload      │
                    │  · rate limit / 逾時 4s    │
                    │  · 藏 API key             │
                    └────────────┬─────────────┘
                                 ▼
                    ┌──────────────────────────┐
                    │  LLM：只做「換句話說」      │
                    │  不得產生 JSON 以外的事實   │
                    │  回應中的數字與行號一律丟棄  │
                    └──────────────────────────┘
```

**三個必須背下來的性質**：

1. 原始程式碼在圖上**從未越過瀏覽器邊界**。往外走的只有分數、煞氣代碼、行號。（R2）
2. 出網那一步是**旁支不是主幹**。整條主幹在 LLM 完全不存在時仍產出完整結果。（R3）
3. 分數在進入任何 UI 或 LLM **之前**就已經定案。文案層只有改寫的權力，沒有計算的權力。（R1）

---

> §5–§9B 的評分模型由 architect (opus-5) 於 P0-T01 產出，經 Tech Lead 審核後併入。
> 內部交叉引用一律使用 §A / §B / §C / §D / §E / §F 的字母編號，維持與原規格一致。
> **實作者以本節為唯一依據；任何數值變更需 PO 批准並留 ADR。**

## 5. 十項 AST 指標　§A

### A.0 共用定義（先讀本節，後續指標不再重複）

**執行順序（凍結）**：`A.0.1 步驟 0` → `A.0.0 語言偵測` → 載入對應 grammar → `A.0.1 步驟 1–5` → 解析 → 指標。

**語言列的適用範圍**：本節與 §A 全部語言表中的 `ts/js` 一列同時適用 `typescript`、`tsx`、`javascript` 三個 `LangId`。
`tsx` 僅在文法上多出 JSX 節點族，其餘 node kind 與 `typescript` 相同；凡涉及 JSX 的特例一律明文標註。

**A.0.0 語言偵測與輸入形態**（解析之前執行）

執行者為 Worker 外殼，但演算法在此凍結：它決定載入哪一份 grammar，因此必須與引擎同樣具決定性。
輸入為 `fileName`（可能為空字串）、貼上文字、`userOverride: LangId | null`、A.0.1 步驟 0a 產出的 `fenceInfoString`。
輸出為 `(language, langSource, langConfidence)`。

**優先序**（由高而低，第一個命中者勝出，不再往下評估）

| # | 來源 | 規則 | `langSource` |
|---|---|---|---|
| 1 | 使用者覆寫 | `userOverride !== null` 即採用 | `"override"` |
| 2 | 副檔名 | `fileName` 最後一個 `.` 之後的片段，ASCII 小寫化後查下表 | `"extension"` |
| 3 | fence 標籤 | `fenceInfoString` ASCII 小寫化後查下表 | `"fence"` |
| 4 | 內容啟發式 | 見下方 signal 表 | `"heuristic"` |
| 5 | 預設 | 皆不命中 → `typescript` | `"default"` |

**副檔名／fence 標籤對照（凍結）**

| 值 | LangId |
|---|---|
| `ts` `mts` `cts` `typescript` | `typescript` |
| `tsx` | `tsx` |
| `js` `mjs` `cjs` `jsx` `javascript` `node` | `javascript` |
| `py` `pyi` `python` | `python` |
| `go` `golang` | `go` |
| `rs` `rust` | `rust` |

`.jsx` **不**另立 `LangId`：`tree-sitter-javascript` 本身即接受 JSX，故 `.jsx` 一律映射為 `javascript`。
`.ts` 與 `.tsx` 則**必須**分開：`tree-sitter-typescript` 出貨兩份文法，`typescript` 文法會把 JSX 判為 ERROR（見 F.15）。

**內容啟發式 signal 表（凍結）**
每個 signal 為一條行錨定正則（明確字元類，遵守 F.8）；`hits = min(5, 符合該正則的行數)`；
`score(lang) = Σ hits(signal) * weight(signal)`。表中的 `\|` 為 markdown 逸出，實際字元為 `|`。

| signal | 正則 | 加分對象 | weight |
|---|---|---|---|
| G1 | `^package [a-z]` | go | 6 |
| G2 | `^func [A-Za-z(]` | go | 4 |
| G3 | `:=[ \t]` | go | 2 |
| R1 | `^(pub )?(async )?fn [a-z_]` | rust | 6 |
| R2 | `^(pub )?(use\|mod\|impl\|struct\|enum\|trait) ` | rust | 3 |
| R3 | `^#\[` | rust | 3 |
| R4 | `let mut ` | rust | 2 |
| P1 | `^[ \t]*(async )?def [A-Za-z_]` | python | 6 |
| P2 | `^from [A-Za-z_.]+ import ` | python | 5 |
| P3 | `^import [A-Za-z_]+$` | python | 2 |
| P4 | `^[ \t]*(if\|for\|while\|with\|try\|class)[^\n]*:[ \t]*$` | python | 2 |
| T1 | `^(export )?(declare )?(interface\|type\|enum) [A-Za-z_$]` | typescript | 5 |
| T2 | `: [A-Za-z_$][A-Za-z0-9_$<>\[\].]*[ \t]*[=;,)]` | typescript | 2 |
| T3 | `^(export )?(abstract )?class [A-Za-z_$]` | typescript | 1 |
| J1 | `^(export )?(default )?(async )?function [A-Za-z_$*]` | javascript | 3 |
| J2 | `=>` | javascript | 1 |
| J3 | `^(const\|let\|var) ` | javascript | 2 |
| J4 | `require\(` | javascript | 3 |
| X1 | `^[ \t]*<[A-Z][A-Za-z0-9]*[ \t/>]` | jsx-signal | 5 |
| X2 | `^[ \t]*</[A-Za-z][A-Za-z0-9]*>` | jsx-signal | 4 |
| X3 | `^[ \t]*<>[ \t]*$` | jsx-signal | 3 |

**判定步驟**
1. `best = argmax score(lang)`，`lang` 依固定順序 `["typescript","javascript","python","go","rust"]` 走訪，平手取索引較小者（全序，符合 F.2）。
2. `score(best) === 0` → 落到優先序第 5 步（`typescript`、`langSource = "default"`、`langConfidence = "low"`）。
3. **JSX 升級**：`jsxScore = X1/X2/X3 的加權和`。若 `jsxScore >= 5`：`best === "typescript"` → 改為 `tsx`；
   `best === "javascript"` → 維持 `javascript`（該文法已含 JSX）。此步驟同樣套用於優先序第 2 步得到 `typescript` 的情形
   （副檔名寫 `.ts` 但內容其實是 JSX 的貼上）。
4. `langConfidence`：`score(best) - score(第二名) >= 6` → `"high"`；`>= 3` → `"medium"`；否則 `"ambiguous"`。
   優先序第 1–3 步命中者一律 `"high"`。
5. `langConfidence ∈ {"ambiguous","low"}` 時，外殼**必須**同時顯示語言選擇器與「偵測可能有誤」提示。
   引擎照常輸出完整 `Verdict`，**不得**因偵測不確定而進入任何特殊狀態。

**使用者覆寫行為**
覆寫 = 換一份 grammar **重新解析、重新評分、重新產生 `Verdict`**。禁止只替換 `Verdict.language` 標籤而沿用舊分數。
覆寫後的結果與「一開始就選對語言」必須位元相同（`fingerprint` 相同，因 `grammarSha256` 已在 F.14 的輸入中）。
覆寫不改寫使用者原始文字，故 `lineOffset`（A.0.1）不變。

**解碼**
外殼一律以 `TextDecoder("utf-8", { fatal: false })` 解碼，非法位元組成為 `U+FFFD`。
`U+FFFD` 佔比 `> 0.02` 時外殼顯示「此檔可能不是 UTF-8」提示；引擎仍照常分析，`U+FFFD` 視為一般字元
（因非 `[A-Za-z0-9_$]`，A.5 的 P4 對含它的識別字自動跳過）。任何情況下不得 throw。

**A.0.1 文字正規化與輸入形態偵測**（解析前執行，順序固定）

0. **輸入形態前處理**（先於一切；產出 `inputShape`、`lineOffset`、`fenceInfoString`）
   - **0a Markdown 圍欄剝除**。先對原文做步驟 1–2 的等價處理（BOM、換行）再判定。
     設 `first` = 第一個非空白行；以 `BT` 表示 U+0060（反引號），下列正則中的 `BT` 即代表該字元。
     若 `first` 符合 `^[ \t]*(BT{3,}|~{3,})[ \t]*([A-Za-z0-9_+#.-]*)[ \t]*$`：
     - `fenceInfoString` = 第 2 擷取群組（可能為空字串）。
     - 於其後尋找第一個符合 `^[ \t]*(BT{3,}|~{3,})[ \t]*$`、圍欄字元相同且長度不短於開頭者，記為 `fenceClose`。
     - 剝除：刪除開頭圍欄行；`fenceClose` 存在時，刪除 `fenceClose` 及其後**所有**行，並記錄
       `fenceBlocksDropped` = 被刪除區段中仍符合開頭圍欄正則的行數；`fenceClose` 不存在時只刪除開頭圍欄行。
     - `inputShape = "fenced"`，`lineOffset = 開頭圍欄行的原始行號`（= 被刪掉的前置行數）。
     否則 `inputShape = "plain"`、`lineOffset = 0`、`fenceInfoString = ""`。
   - **0b Diff 形態偵測**（對 0a 之後的文字判定；**只偵測、不修復**）
     - `hunkHeaders` = 符合 `^@@ -[0-9]+(,[0-9]+)? \+[0-9]+(,[0-9]+)? @@` 的行數。
     - `gitHeaders` = 符合 `^diff --git ` 的行數。
     - `markLines` = 符合 `^[+-][^+-]`，或整行恰為 `+` 或 `-` 的行數。
     - `diffLike = (hunkHeaders >= 1 且 markLines >= 3) 或 (gitHeaders >= 1)`。
       兩個條件都要求 diff 專屬的標頭，故不會被「頂層以一元負號開頭的正常程式碼」誤觸。
     - `diffLike === true` → `inputShape = "diff"`，直接進入 D.4 的 `殘卷` 特殊狀態，**不載入 grammar、不解析**。
   - **0c 行號位移**。引擎內部一律以剝除後的文字計行；**所有對外輸出的行號 = 內部行號 + `lineOffset`**，
     使行號永遠對得上使用者眼前那份貼上文字。`lineOffset` 一併寫入 `Verdict`。
1. 移除 BOM（`U+FEFF`，僅檔首）。
2. `\r\n` → `\n`，孤立 `\r` → `\n`。
3. 不做 trim、不做 tab 展開。
4. 行號 1-based、閉區間；`endLine` 為節點最後一個位元組所在行；輸出前套用 0c 的位移。
5. 識別字長度以 Unicode code point 計（非 UTF-16 code unit），比較前先做 NFC。

`normalizedSource`（F.14 指紋的輸入）= 本節全部步驟執行完畢後的文字。

**A.0.2 行分類**（每行恰屬一類）
- `blankLine`：僅含 `U+0020 U+0009`。
- `commentLine`：非空白，且該行所有非空白位元組皆落在 comment 節點範圍內。
- `codeLine`：其餘。
- `totalLines = blankLines + commentLines + codeLines`。空檔（長度 0）→ 全部為 0。

**A.0.3 函式集合 `FUNCS`**（各語言 node kind）

| 語言 | 函式 node kinds |
|---|---|
| ts/js | `function_declaration`, `function_expression`, `generator_function_declaration`, `generator_function`, `arrow_function`, `method_definition` |
| python | `function_definition`, `lambda` |
| go | `function_declaration`, `method_declaration`, `func_literal` |
| rust | `function_item`, `closure_expression` |

僅計入「有 body」者。ts 的 `function_signature` / `method_signature` / `abstract_method_signature`（宣告無 body）一律排除。
巢狀函式各自獨立計為一個函式；不因外層函式而被吸收。
檔案頂層可執行碼視為一個虛擬函式 `__module__`，其 body 為 root node，僅在 `functionCount == 0` 時參與函式級指標。

**A.0.4 公開單元 `PUBLIC_UNITS`**

| 語言 | 判定 |
|---|---|
| ts/js | 節點有 `export_statement` 祖先，或位於 `export { ... }` 名單內 |
| python | module 層級的 `function_definition` / `class_definition`，且名稱不以 `_` 開頭；若存在 `__all__` 字串陣列則以其為準 |
| go | `function_declaration` / `method_declaration` / `type_declaration` / `const_declaration` / `var_declaration`，名稱首字元為 ASCII 大寫 |
| rust | item 具 `visibility_modifier` 子節點（`pub`、`pub(crate)`、`pub(super)`） |

**A.0.5 巢狀容器 `NEST_NODES`**（每進入一個即 depth + 1）

| 語言 | node kinds |
|---|---|
| ts/js | `if_statement`, `for_statement`, `for_in_statement`, `while_statement`, `do_statement`, `switch_statement`, `try_statement`, `catch_clause`, `finally_clause`, `labeled_statement` |
| python | `if_statement`, `elif_clause`, `else_clause`, `for_statement`, `while_statement`, `try_statement`, `except_clause`, `finally_clause`, `with_statement`, `match_statement`, `case_clause` |
| go | `if_statement`, `for_statement`, `expression_switch_statement`, `type_switch_statement`, `select_statement`, `labeled_statement` |
| rust | `if_expression`, `while_expression`, `loop_expression`, `for_expression`, `match_expression`, `unsafe_block`, `label`（`labeled` block） |

`else if` 不重複計數：ts/js 的 `if_statement` 若為父 `if_statement` 的 `alternative` 欄位，depth 不遞增；python 的 `elif_clause` 同理與其 `if_statement` 同層。

**JSX 節點一律不計入 `NEST_NODES`**：`jsx_element`、`jsx_self_closing_element`、`jsx_fragment`、`jsx_expression`、
`jsx_attribute`、`jsx_opening_element`、`jsx_closing_element` 皆不使 depth 遞增。
理由：JSX 的巢狀是版面結構而非控制流，一個排版正常的 React 元件動輒 6–8 層標籤；若計入，
`max_nesting_depth` 對本產品最大宗的輸入（前端元件）將完全失去意義。

**A.0.6 分支節點 `BRANCH_NODES`**（循環複雜度用，每個 +1）

| 語言 | node kinds |
|---|---|
| ts/js | `if_statement`, `for_statement`, `for_in_statement`, `while_statement`, `do_statement`, `switch_case`（不含 `switch_default`）, `catch_clause`, `ternary_expression`, `binary_expression` 且 operator ∈ {`&&`,`\|\|`,`??`} |
| python | `if_statement`, `elif_clause`, `for_statement`, `while_statement`, `except_clause`, `conditional_expression`, `case_clause`, `boolean_operator` 且 operator ∈ {`and`,`or`}, `comprehension` 內的 `if_clause` |
| go | `if_statement`, `for_statement`, `expression_case`, `type_case`, `communication_case`（皆不含 `default_case`）, `binary_expression` 且 operator ∈ {`&&`,`\|\|`} |
| rust | `if_expression`, `while_expression`, `for_expression`, `loop_expression`, `match_arm`（同一 `match_expression` 內**第一個 arm 不計**，其餘每 arm 各計 1，等價於原「arm 數減 1」）, `binary_expression` 且 operator ∈ {`&&`,`\|\|`}, `try_expression`（`?`） |

**A.0.6a 分支分級**（平坦分派與 JSX 呈現性分支的折減）

每個 BRANCH_NODES 節點依「是否承載真實認知負擔」分為兩級：

- **`trivialBranch`**（平坦分派／呈現性分支），符合下列任一：
  1. **分派型**：kind ∈ {rust `match_arm`、ts/js `switch_case`、python `case_clause`、go `expression_case`}，
     且其 **body** 同時滿足 (a)(b)(c)。
     body 定義：rust = arm 的 value 節點；ts/js = `switch_case` 去掉 label 與尾端 `break_statement` 後的語句序列；
     python = 其 `block`；go = 其語句序列。
     (a) body 子樹內不含任何 BRANCH_NODES 節點；
     (b) body 子樹的 named 節點數 `<= 12`；
     (c) body 的 `lineSpan <= 2`。
  2. **JSX 呈現型**（僅 `tsx` / `javascript`）：`ternary_expression`，或 operator ∈ {`&&`,`\|\|`,`??`} 的
     `binary_expression`，且該節點為某個 `jsx_expression` 的後代，且該節點往上到那個 `jsx_expression` 的路徑
     **不經過任何 `FUNCS` 節點**（排除巢狀 callback 內的一般布林運算）。
- 其餘 BRANCH_NODES 節點為 **`fullBranch`**。

折算方式見 A.2：`trivialBranch` 以 `ceil(trivialCount / 4)` 計入，`fullBranch` 逐一計入。

**方向性證明**（D.5 第 3 點所需）：把一個 trivial 分支改寫成有實質 body 的 full 分支時，
`fullCount` +1、`trivialCount` -1，而 `ceil(t/4) - ceil((t-1)/4) ∈ {0, 1}`，
故 `ΔCC = +1 - {0,1} ∈ {0, +1}`，CC 永不因程式碼變糟而下降。`ceil` 對 `trivialCount` 亦單調非遞減。

**A.0.7 註解節點**：ts/js/go 為 `comment`；python 為 `comment`；rust 為 `line_comment`, `block_comment`。
rust 文件註解：`line_comment` 原文以 `///` 或 `//!` 起頭，或 `block_comment` 以 `/**`、`/*!` 起頭；若 grammar 版本提供獨立 `doc_comment` kind，經 A.0.12 別名表映射為同義。

**A.0.8 解析失敗處理**
`errorByteRatio = (所有 ERROR 與 MISSING 節點覆蓋之位元組聯集大小) / max(1, sourceByteLength)`。
- `errorByteRatio > 0.50` → 進入 `混沌` 路徑（見 D.4），十項指標仍計算但 `applicable = false`、`score = 60`。
- `0 < errorByteRatio <= 0.50` → 正常計算，但跳過任何以 ERROR 節點為祖先的子樹，並**連續地**計入 D.3.1 的
  `dError`（不再是布林開關；`errorByteRatio` 逼近 0 時其影響亦逼近 0）。

**A.0.9 不適用（N/A）中性值**
任一指標若分母為 0 或無樣本，回傳 `raw = null`、`applicable = false`、`score = 60`（中性、既不吉也不凶）。此值全域一致，不得因指標而異。

**A.0.10 壓縮/產生碼偵測**

先定義三個量（皆只對 `codeLine` 計算，長度以 UTF-16 code unit 計）：
- `hugeLines` = 行長 `> 1000` 的 codeLine 數。
- `wideLines` = 行長 `> 200` 的 codeLine 數。
- `medLineLength` = codeLine 行長的中位數（A.0.14 的 nearest-rank，`p = 0.5`；此處無節點位元組可用，
  排序鍵改為 `(length asc, lineNumber asc)`，同樣為全序）。`codeLines = 0` 時取 0。

```
minified = (medLineLength > 200 且 codeLines >= 3)
        或 (hugeLines >= 2 且 hugeLines >= 0.20 * codeLines)
        或 (codeLines <= 3 且 maxLineLength > 1000)
```

**單一長行不再構成條件**：一份 300 行的正常檔案中夾一條 1500 字元的 regex／SVG path／SQL／內嵌 JSON，
`hugeLines = 1`、`medLineLength` 仍在數十，三個條件皆不成立，故 `minified === false`。
第三條專門接住「整個 bundle 只有一行」這種真正的壓縮碼；第二條接住產生碼；第一條接住整體行長分佈異常者。

`minified === true` 時：所有「以行為單位」的分母改用 `pseudoLines = ceil(subtreeNodeCount / 8)`。
證據不足的部分改由 D.3.1 的 `dDense`（連續量）承擔，不再是布林開關。

**A.0.11 超大檔案截斷**
以 pre-order 走訪，累計節點數達 400000 時停止，並回溯至最後一個「完整的 top-level item」邊界截斷。設 `truncated = true`，並計入 D.3.1 的 `dTrunc`。截斷點只依節點計數，故為決定性。

**A.0.12 Node kind 別名表**
凍結常數 `NODE_KIND_ALIAS[grammarVersion]`。已知需要別名者：js `function` ↔ `function_expression`；rust `line_comment` ↔ `doc_comment` ↔ `outer_doc_comment`；rust `if_let_expression` ↔ `if_expression`(含 `let_condition`)；python `case_clause` ↔ `case_pattern` 之父。未列於別名表且未知的 kind 一律忽略，不得影響任何計數。

**A.0.13 分數輔助函式（僅為數學定義，非實作）**
- `clamp(x, lo, hi) = min(hi, max(lo, x))`
- `R(x) = floor(x + 0.5)`（round-half-up，僅用於 `x >= 0`；所有輸入先 clamp 至非負）
- `band(x, good, bad)`：`x <= good → 100`；`x >= bad → 0`；否則 `R(100 * (bad - x) / (bad - good))`。要求 `good < bad`（愈低愈好）。
- `bandUp(x, bad, good)`：`x >= good → 100`；`x <= bad → 0`；否則 `R(100 * (x - bad) / (good - bad))`。要求 `bad < good`（愈高愈好）。
- `logScore(x, base, ratio)`：`R(100 * clamp(1 - log10(max(x, base) / base) / log10(ratio), 0, 1))`。
  **所有 `logScore` 一律改讀建置期預算的凍結整數查表**（見 F.4），不得於執行期呼叫 `Math.log10`。

**A.0.14 統計量定義**
- 百分位採 nearest-rank：升冪排序後取索引 `ceil(p * n) - 1`（`n >= 1`）。排序鍵為 `(value, startByte, endByte)` 三元組，全序。
- `stdDev` 為母體標準差（除以 n，非 n-1）。

**A.0.15 指標固定順序 `METRIC_ORDER`**
`["max_nesting_depth","cyclomatic_complexity","function_length","parameter_count","naming_quality","doc_density","duplication_ratio","fan_out","error_handling_hygiene","magic_literal_density"]`
所有陣列輸出一律依此順序，不得依 Map 走訪順序。

**A.0.16 測試脈絡 `TEST_CONTEXT`**（A.7 與 A.9 共用；純祖先述詞，可於 cursor 走訪時由節點堆疊直接判定）

節點 `n` 位於測試脈絡中，若其祖先鏈上存在下列任一：

| 語言 | 判定 |
|---|---|
| ts/js | `call_expression`，其 callee 最左根識別字 ∈ `{it, test, describe, suite, context, bench, beforeEach, afterEach, beforeAll, afterAll}` |
| python | `function_definition` 名稱以 `test_` 起頭，或 `class_definition` 名稱以 `Test` 起頭 |
| go | `function_declaration` 名稱符合 `^(Test\|Benchmark\|Fuzz\|Example)[A-Z_]` |
| rust | `function_item` 具 `attribute_item` 子節點且其原文含 `test`，或位於名稱為 `tests` 的 `mod_item` 之內 |

測試脈絡不改變任何分數的權重，只作為 A.7（重複偵測候選排除）與 A.9（硬中斷豁免）的條件。
理由：表格式測試刻意保持結構一致、測試程式碼刻意用 panic 表達失敗，兩者皆是被廣泛推薦的寫法，
用生產程式碼的標準去罰它們，量到的是「這是測試」而不是「這難以維護」。

---

### A.1 `max_nesting_depth` — 巢狀深度

**定義**：對 `FUNCS` 中每個函式，自其 body 起 pre-order 走訪；每進入一個 `NEST_NODES`（A.0.5）節點 depth + 1，離開 - 1；記錄該函式的 depth 峰值。`raw = max(所有函式的峰值)`。同時記錄 `deepestFunctionRange`、`deepestLine`（首次達到峰值的節點起始行）。

**Node kinds**：見 A.0.5 四語言表。函式邊界依 A.0.3。

**正規化**：raw 愈低愈好。`score = band(raw, 3, 8)`。
即 `<=3 → 100`；`4 → 80`；`5 → 60`；`6 → 40`；`7 → 20`；`>=8 → 0`。

**正常範圍**：`1..3`。理由：人類短期工作記憶約可同時追蹤 3 個未解條件，第 4 層起閱讀者需回捲原始碼才能還原前提。

**極端情況**：空檔 → `raw = null, score = 60`（A.0.9）。單一表達式 → `raw = 0, score = 100`。純註解 → `null / 60`。零函式但有頂層碼 → 對 `__module__` 計算。壓縮碼 → 照常計算（本指標不依賴行）。超大檔 → 只算截斷範圍。解析錯誤 → 跳過 ERROR 子樹；若無可用函式則 `null / 60`。

---

### A.2 `cyclomatic_complexity` — 循環複雜度

**定義**：函式 `f` 的

```
CC(f) = 1 + fullBranchCount(f) + ceil(trivialBranchCount(f) / 4)
```

兩個計數依 A.0.6 的節點表與 A.0.6a 的分級；巢狀函式的分支歸屬於**最內層**包含它的函式，不重複計入外層。
`raw = max(CC(f))`。附帶記錄 `meanCC`（算術平均，保留 float64 至最終 round）、`maxFunctionRange`、`maxFunctionName`、
`fullBranchCount`、`trivialBranchCount`。

**為何折減**：分支數不等於認知複雜度。一個 20 個 variant 的 enum→字串對照函式是**平坦查表**，
讀者一眼掃完，不需在腦中維持任何未解狀態；它與「20 個各含迴圈與巢狀條件的分支」在維護成本上差三個量級，
卻在原公式中同分。折減係數 4 的意思是：四個平坦分派臂的閱讀成本約等於一個真正的分支。

**Node kinds**：見 A.0.6 四語言表。rust 同一 `match_expression` 的第一個 arm 不計（等價於 `max(0, armCount - 1)`）；
go 的 `default_case`、ts 的 `switch_default`、python 的 `else_clause` 皆不計。

**校準例**
- rust `match kind { Plus => "+", ... }` 20 臂、每臂單一字面量：19 個分支全為 trivial →
  `CC = 1 + 0 + ceil(19/4) = 6` → `score = 100`，**不**觸發 `SHA_HIGH_COMPLEXITY`。
- 同樣 20 臂但每臂含迴圈與巢狀 `if`：19 個全為 full → `CC = 20` → `score = 50`，仍觸發（中）。
- React 元件內 6 處 `{cond && <X/>}` 加 2 處三元：8 個 JSX 呈現型 trivial → 貢獻 `ceil(8/4) = 2`，
  而非 8。元件真正的控制流（迴圈、early return、資料判斷）仍逐一計入。

**正規化**：raw 愈低愈好。`score = logScore(raw, 10, 4)`。
即 `<=10 → 100`；`20 → 50`；`>=40 → 0`（長尾以 log 壓縮，避免單一巨獸把分數瞬間打成 0 而失去解析度）。

**正常範圍**：`1..10`。理由：CC 超過 10 之後，要完整覆蓋所有路徑的測試數量開始超過人工可維護的量級。

**極端情況**：空檔／純註解 → `null / 60`。單一表達式 → `raw = 1, score = 100`。零函式 → 以 `__module__` 計算。壓縮碼 → 照常。超大檔 → 截斷範圍內。解析錯誤 → 跳過 ERROR 子樹。

---

### A.3 `function_length` — 函式長度

**定義**：對每個函式取 `bodyLines = endLine(body) - startLine(body) + 1`（body 節點：ts/js `statement_block` 或箭頭函式的表達式本體；python `block`；go `block`；rust `block`）。
`raw = max(bodyLines)`。附帶記錄 `p90BodyLines`（A.0.14 nearest-rank，僅供敘事與 UI 顯示，不參與計分）、
`longestFunctionRange`、`longestFunctionName`、`functionCount`。

**為何從 P90 改為 max（明說，不再用統計名詞包裝）**：nearest-rank 下 `ceil(0.9n) - 1 = n - 1` 對所有 `n < 10` 成立，
而「貼上單一檔案」這個定位下多數輸入的函式數就是低於 10——原本的 P90 在最常見的輸入規模上**恆等於 max**，
只是穿了一件穩健統計的外衣。三個理由決定直接採用 `max`：
1. 誠實：不宣稱一個在本產品主要輸入規模下不存在的穩健性。
2. 連續：P90 在 `n = 9 → 10` 之際會從「最大值」跳到「次大值」，新增一個無關的小函式即可讓分數階躍上升；
   改用 max 後這個階躍消失（與 D.3.1 連續證據夾擠修訂的動機同源：消除斷崖）。
3. 一致：`parameter_count`、`max_nesting_depth`、`cyclomatic_complexity` 三者本來就用 max。
   四個函式級指標統一取最劣者，讀者只需記一條規則。

代價（明列）：單一過長函式會主導本指標，敏感度上升、精確度下降。這是刻意的——一個 400 行的函式
確實主導了讀者對整份檔案的印象，而 `SHA_GOD_FUNCTION` 也已用同一個事實開藥，兩者方向一致而非互相矛盾。

**Node kinds**：ts/js `statement_block`；若 `arrow_function` 的 body 非 block，`bodyLines` 由該表達式節點的行跨度計。python `block`。go `block`。rust `block`（`closure_expression` 若 body 非 block 則取表達式跨度）。

**正規化**：raw 愈低愈好。`score = logScore(raw, 30, 4)`。
即 `<=30 → 100`；`60 → 50`；`>=120 → 0`。

**正常範圍**：`5..30` 行。理由：一屏可視範圍內即可判讀全部控制流，不需捲動比對。

**極端情況**：空檔／純註解／零函式 → `null / 60`。單一表達式函式 → `raw = 1, score = 100`。壓縮碼 → `bodyLines` 改用 `pseudoLines`（A.0.10）。超大檔 → 截斷範圍內的函式。解析錯誤 → 排除 body 內含 ERROR 的函式；若全數被排除則 `null / 60`。

---

### A.4 `parameter_count` — 參數數量

**定義**：`raw = max(paramCount(f))`。附帶記錄 `worstFunctionRange`、`worstFunctionName`、`p90ParamCount`。

**Node kinds / 計數規則**

| 語言 | 容器 | 計入 | 排除 |
|---|---|---|---|
| ts/js | `formal_parameters` | `required_parameter`, `optional_parameter`, `identifier`, `rest_pattern`, `object_pattern`, `array_pattern`, `assignment_pattern` | 名稱為 `this` 的參數 |
| python | `parameters` | `identifier`, `typed_parameter`, `default_parameter`, `typed_default_parameter`, `list_splat_pattern`, `dictionary_splat_pattern` | 第一個名為 `self` / `cls` 者、`keyword_separator`(`*`)、`positional_separator`(`/`) |
| go | `parameter_list`（函式簽章那一個） | `parameter_declaration` 內每個 `name` 欄位識別字各計 1；若無名（僅型別）計 1；`variadic_parameter_declaration` 計 1 | receiver 的 `parameter_list`、回傳值 `parameter_list` |
| rust | `parameters` | `parameter`, `variadic_parameter` | `self_parameter` |

**正規化**：raw 愈低愈好。`score = band(raw, 4, 9)`。
即 `<=4 → 100`；`5 → 80`；`6 → 60`；`7 → 40`；`8 → 20`；`>=9 → 0`。

**正常範圍**：`0..3`。理由：超過 3 個位置參數後呼叫端無法靠順序記憶正確傳值，應改為具名物件／struct。

**極端情況**：空檔／純註解／零函式 → `null / 60`。單一表達式 → `null / 60`。壓縮碼 → 照常。超大檔 → 截斷範圍。解析錯誤 → 跳過含 ERROR 的簽章。

---

### A.5 `naming_quality` — 命名品質

**定義**：蒐集所有**宣告處**識別字（非引用處），計算 `goodRatio = good / total`。`raw = goodRatio`（0..1）。

**宣告處 node kinds**

| 語言 | 取哪些名稱 |
|---|---|
| ts/js | `function_declaration`/`method_definition` 的 `name`；`variable_declarator` 的 `name`（`identifier` 或解構樣式內的 `shorthand_property_identifier_pattern`）；`class_declaration`/`interface_declaration`/`type_alias_declaration` 的 `name`；`formal_parameters` 內各參數名；`public_field_definition` 的 `name`；`enum_declaration` 成員名 |
| python | `function_definition`/`class_definition` 的 `name`；`assignment` 左側的 `identifier`（含 `module` 與 `block` 層級）；`parameters` 內參數名；`for_statement` 的 `left` 識別字；`global_statement`/`nonlocal_statement` 名稱 |
| go | `function_declaration`/`method_declaration` 的 `name`；`type_spec`/`const_spec`/`var_spec` 的 `name`；`short_var_declaration` 左側識別字；`field_declaration` 的 `field_identifier`；參數名 |
| rust | `function_item`/`struct_item`/`enum_item`/`trait_item`/`type_item`/`const_item`/`static_item`/`mod_item` 的 `name`；`let_declaration` 的 pattern 內 `identifier`；`field_declaration` 的 `field_identifier`；`parameter` 的 pattern 識別字 |

**good 判定**：識別字若觸發下列任一懲罰即為 bad，否則為 good。
- P1 過短：code point 長度 `< 3` 且不在白名單 `{i,j,k,n,m,x,y,z,id,ok,err,db,ts,fn,io,os,re,to,at,by,T,K,V,E,R,W}`。
- P2 過長：長度 `> 32`。
- P3 泛名黑名單（**按語言分流 + 語境豁免**，ASCII 大小寫不敏感，需與整個識別字完全相符；不做前後綴比對，
  故 `nodeCount`、`dataSource`、`itemPrice` 一律不受影響）。判定順序固定：先算 `GENERIC[lang]`，再依 E1→E4 逐條檢查豁免，
  任一豁免成立即不罰。

  **`GENERIC[lang] = GENERIC_BASE ∪ GENERIC_EXTRA[lang] \ GENERIC_EXEMPT[lang]`**

  `GENERIC_BASE`（四語言共通，皆為真正零資訊或明示偷懶的詞）：
  `tmp temp foo bar baz qux quux blah asdf thing things stuff junk misc obj val vals res ret retval result
   arr aux dummy doit dostuff helper helpers util utils manager mgr wrapper process handle handler
   data info item element node flag list str num`

  `GENERIC_EXTRA[lang]`（該語言特有的壞味道，主要是遮蔽內建型別／預宣告識別字）：

  | 語言 | 追加詞 | 理由 |
  |---|---|---|
  | ts/js | `that _this self object string number boolean array function` | `this` 別名在箭頭函式時代已無必要；以型別名當變數名讓型別錯誤訊息無法閱讀 |
  | python | `dict set input type filter map hash object bytes lst dct` | 遮蔽內建；`lst`/`dct` 是匈牙利命名的殘骸 |
  | go | `len cap new make copy append string error stuffs datas` | 遮蔽預宣告識別字 |
  | rust | （無） | rust 的慣用詞已全數在豁免表，不需追加 |

  `GENERIC_EXEMPT[lang]`（該語言標準庫／框架的**正確領域詞**，無條件不罰）：

  | 語言 | 豁免詞 | 依據 |
  |---|---|---|
  | ts/js | `node element` | DOM 的 `Node` / `Element` 是型別本名；樹走訪程式碼用 `node` 是唯一正確的詞 |
  | python | `node data item` | `ast` / `libcst` 生態以 `node` 為正典；科學運算生態以 `data` / `item` 為正典 |
  | go | `handler flag data node list` | `http.Handler`、`flag` 套件、`json.Unmarshal(data []byte, ...)`、`container/list` 皆是標準庫簽章本身 |
  | rust | `node item handle` | `Iterator::Item`、`JoinHandle`、`syn` 的 AST 走訪 |

  **語境豁免（E1–E4，任一成立即不罰）**
  - **E1 語言慣例**：識別字 ∈ `GENERIC_EXEMPT[lang]`（即已被上式扣除，此處為說明用）。
  - **E2 具體型別註記**：該宣告帶型別註記（ts/js `type_annotation`；python `typed_parameter` /
    `typed_default_parameter` / 帶註記的 `assignment`；go `parameter_declaration` / `var_spec` 的型別；
    rust `parameter` / `let_declaration` / `field_declaration` 的型別），且型別原文**不在**「無資訊型別」凍結集合中：
    ts/js `{any, unknown, object, Object, Function, {}}`；python `{Any, object}`；go `{any, interface{}}`；rust `{}`（空集合，
    即 rust 只要有型別註記即豁免）。
    理由：`data: UserProfile` 已經把概念寫在型別上，名字重複一次並不增加資訊；`data: any` 則兩邊都沒說。
  - **E3 領域型別一致**：本檔的宣告名集合（A.5 蒐集的名稱）∪ 匯入綁定名中，存在某個型別／類別／struct／enum 名
    `T`，使得 `ASCII_lower(T) === 識別字` 或 `ASCII_lower(T)` 以該識別字結尾（例如 `TreeNode`、`AstNode` 之於 `node`；
    `ListElement` 之於 `element`）。理由：領域中確實存在這個概念，變數就該叫它。
  - **E4 解構繼承名**：識別字來自解構且名稱由來源決定而非宣告者選擇——
    ts/js `object_pattern` 的 `shorthand_property_identifier_pattern`；rust `struct_pattern` 的簡寫欄位。
    理由：`const { data } = useQuery(...)` 的 `data` 是函式庫的 API，不是使用者的命名。

  附帶記錄 `genericHits`（套用豁免後仍命中的數量）、`genericFirstRange`、`genericFirstName`，供 `SHA_NAMING_FOG` 使用。

  **仍會被罰的例子（醫療效力未被掏空）**：`const data = await res.json()`（無註記、無同名型別、非解構）、
  `let result = ...`、`function process(x)`、`tmp`、`manager`、`utils`、python 的 `list = [...]`（遮蔽內建）。
  **不再被罰的例子**：`func handler(w http.ResponseWriter, r *http.Request) { data, err := io.ReadAll(r.Body) }`
  （go 的 `handler`、`data` 皆在 `GENERIC_EXEMPT["go"]`）；tree-sitter 走訪程式碼裡的 `node`；
  `const { data } = useQuery()`；`items: OrderLine[]`。
- P4 命名慣例不符：
  - ts/js — 函式/變數/參數 `^[a-z_$][A-Za-z0-9_$]*$` 且不含 `_`（開頭 `_` 允許）；類別/介面/型別 `^[A-Z][A-Za-z0-9]*$`；module 層 `const` 且初值為字面量者另允許 `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$`。
  - python — 函式/變數/參數 `^_{0,2}[a-z][a-z0-9]*(_[a-z0-9]+)*_{0,2}$`；類別 `^[A-Z][A-Za-z0-9]*$`；module 層全大寫賦值 `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$`。
  - go — 一律 `^[A-Za-z][A-Za-z0-9]*$`（含底線即違規）；型別／匯出名首字大寫不另罰。
  - rust — 函式/變數/參數/欄位/模組 `^_{0,1}[a-z][a-z0-9]*(_[a-z0-9]+)*$`；型別/trait/enum `^[A-Z][A-Za-z0-9]*$`；`const_item`/`static_item` `^[A-Z][A-Z0-9]*(_[A-Z0-9]+)*$`。
  - 若識別字含任一非 `[A-Za-z0-9_$]` 字元（例如中文、日文命名），跳過 P4（視為通過），僅套用 P1–P3、P5。
- P5 序數尾綴：符合 `^([A-Za-z][A-Za-z0-9]*?)_?([0-9]{1,3})$` 且 stem 長度 `>= 3`，且**同一直接父 scope**（同一 `block`/`statement_block`/`module`）內存在另一個相同 stem 的宣告。

正則一律使用上述明確字元類，禁止 `\w`、`\d`、禁止 `u`/`v` flag。

**正規化**：raw 愈高愈好。`score = bandUp(raw, 0.55, 0.90)`，即 `R(100 * clamp((raw - 0.55) / 0.35, 0, 1))`。
`0.55 → 0`；`0.725 → 50`；`>=0.90 → 100`。

**正常範圍**：`>= 0.90`。理由：一成以內的短命名（迴圈索引、慣用縮寫）屬正常成本，超過即代表命名未經思考。

**極端情況**：空檔／純註解／無任何宣告 → `null / 60`。單一表達式（無宣告）→ `null / 60`。壓縮碼 → 幾乎全為單字母，會被 P1 大量判 bad，屬預期行為；但證據不足量（D.3.1 的 `dDense`）已使結論受 D.3 夾擠。超大檔 → 截斷範圍。解析錯誤 → 跳過 ERROR 子樹內的宣告。

---

### A.6 `doc_density` — 文檔覆蓋率

**定義**：`raw = documentedUnits / publicUnits`（`PUBLIC_UNITS`，A.0.4）。
「documented」判定：
- ts/js/go/rust — 該單元起始行的**前一行**（跳過空白行至多 0 行，即必須緊貼）落在一個 comment 節點內；rust 另接受 `///`、`//!`、`/**` 型式；go 慣例上該 comment 需與宣告零空行相鄰。
- python — 該 `function_definition` / `class_definition` 之 `block` 的第一個 named child 為 `expression_statement` 且其唯一子節點為 `string`。

附帶記錄 `commentLineRatio = commentLines / max(1, commentLines + codeLines)`、`publicUnits`、`documentedUnits`、`codeShapedCommentLines`（供 C.14 使用；定義為 comment 內容去除前導註解符號後符合 `^(if|for|while|return|def|func|fn|let|const|var|import|from|class|struct|impl|switch|match|else|try|catch|except)\b` 或以 `;`、`{`、`}`、`)` 結尾者）。

**正規化**：raw 愈高愈好。`score = bandUp(raw, 0.10, 0.70)`，即 `R(100 * clamp((raw - 0.10) / 0.60, 0, 1))`。
`<=0.10 → 0`；`0.40 → 50`；`>=0.70 → 100`。

**正常範圍**：`>= 0.60`。理由：對外介面是唯一無法從呼叫端推得意圖的地方，六成以上覆蓋才足以讓使用者不必讀實作。

**極端情況**：空檔 → `null / 60`。純註解檔 → `publicUnits = 0` → `null / 60`（不因註解多而得分）。單一表達式 → `null / 60`。零公開單元（例如純內部檔）→ `null / 60`。壓縮碼 → 註解通常已被剝除，`publicUnits` 若為 0 則 N/A，否則正常計算但證據不足量（D.3.1）生效。超大檔 → 截斷範圍。解析錯誤 → 跳過含 ERROR 的單元。

---

### A.7 `duplication_ratio` — 重複率

**定義**：結構化重複偵測，單次走訪即可完成。
1. 候選子樹：kind ∈ `DUP_ROOT_KINDS` 且 `nodeCount >= 25` 且 `lineSpan >= 6`，且**未被步驟 1a 排除**。

| 語言 | `DUP_ROOT_KINDS` |
|---|---|
| ts/js | `statement_block`, `if_statement`, `for_statement`, `for_in_statement`, `while_statement`, `function_declaration`, `method_definition`, `arrow_function` |
| python | `block`, `if_statement`, `for_statement`, `while_statement`, `function_definition` |
| go | `block`, `if_statement`, `for_statement`, `function_declaration`, `method_declaration` |
| rust | `block`, `if_expression`, `for_expression`, `while_expression`, `function_item` |

**與原表的差異**：`switch_case` / `case_clause` / `expression_case` / `match_arm` **移出** `DUP_ROOT_KINDS`。
理由：`case Create: return doCreate(p)` 與 `case Delete: return doDelete(p)` 之所以長得一樣，正是因為它們是
**同一個分派表的兩列**；那是良好分派設計的定義本身，不是複製貼上。分派臂內若真的塞了大段重複邏輯，
該邏輯自身的 `statement_block` 仍會成為候選，故偵測能力並未消失，只是不再對「表格的形狀」開罰。

1a. **候選排除規則**（皆為祖先述詞，可於 cursor 走訪時由節點堆疊直接判定）
   - 位於 `TEST_CONTEXT`（A.0.16）內的子樹一律不成為候選。表格式測試刻意保持結構一致，是被廣泛推薦的寫法。
   - 含 ERROR 節點的子樹不得成為候選（原規則保留）。
   - 完全被另一候選包含、且 `nodeCount >= 0.90 * 外層候選 nodeCount` 的內層候選跳過（避免同一段碼被巢狀容器
     重複登記數次，同時也壓住候選數量）。比較依 `(startByte asc, endByte desc)` 的全序走訪次序，故為決定性。

2. **正規化簽章 `sig`**：對子樹做 pre-order，輸出每個 **named** 節點的 token，以 U+001F 分隔串接。
   token 規則（依序判定，第一個命中者勝出）：
   - **`ID:<name>`（保留原名）** — 該識別字位於下列**具鑑別力的位置**之一時，輸出 `ID:` 加上其 NFC 正規化後、
     截斷至 24 code point 的原文：
     (a) `call_expression`（rust 另含 `macro_invocation`）之 callee 的**最左根識別字**，以及 callee 為
         `field_expression` / `member_expression` 時的**最後一段方法名**；
     (b) JSX 標籤名（`jsx_opening_element` / `jsx_self_closing_element` 的 name，含 `member_expression` 形式的全文）；
     (c) `type_identifier`（型別位置的名稱）；
     (d) enum / 變體路徑段：`match_arm` 的 pattern、`switch_case` 的 label 運算式內的識別字。
   - **`ID`** — 其餘識別字類節點（ts/js `identifier`,`property_identifier`,`shorthand_property_identifier`；
     python `identifier`；go `identifier`,`field_identifier`；rust `identifier`,`field_identifier`,`shorthand_field_identifier`）。
   - **`LIT`** — 字面量類節點。
   - 其餘 named 節點輸出其 kind 字串。
   序列長度上限 4096 個 token，**達到上限即立刻停止對該候選附加**（不得走完整棵子樹才截斷）。

   **這一改動解決了什麼**：`doCreate` 與 `doDelete` 現在落在 (a)，簽章不同，不再互判為重複；
   `render(<UserCard/>)` 與 `render(<OrderCard/>)` 因 (b) 而不同；`parse(x)` 與 `parse(y)`（真複製貼上）
   仍然相同，重複偵測的本業未被削弱。

   **單次走訪友善性**：走訪時維護一個「開啟中的候選堆疊」，每個 named 節點產生的 token 一次性附加到
   堆疊中所有尚未達 4096 上限的候選緩衝；候選關閉時即完成簽章。全程不需回頭重走任何子樹。

3. 分桶鍵 = FNV-1a 64-bit（BigInt）of `sig`；同桶內再以 `sig` 字串**完整相等**確認，杜絕碰撞。
4. **重疊消解（連通分量規則，取代原「保留 startByte 最小者」）**
   `groups` = 出現次數 `>= 2` 的簽章群組。對每個群組：
   - 以群組成員為頂點建無向圖；兩成員的閉區間 `[startLine, endLine]` 有交集則連邊。
   - 取所有**連通分量**（union-find 或等價；結果與合併順序無關）。
   - 每個連通分量**只保留一個**成員：依 `(startByte asc, endByte asc)` 最小者；分量內其餘成員一律丟棄，
     **即使它們彼此並不重疊**。
   - 消解後成員數 `< 2` 的群組不再是 clone，從 `clones` 中移除。

   **worked example**（黃金測試向量必須包含此鏈狀案例）：同一群組內 A=[0,10]、B=[8,20]、C=[15,30]。
   A–B 相交、B–C 相交、A–C 不相交 → 三者屬同一連通分量 → 只保留 A → 群組剩 1 個成員 → 整個群組被移除，
   `duplicatedLines` 對此群組的貢獻為 0。原規則的「逐對消解」讀法會保留 A 與 C 並得到不同答案，此歧義已消除。
5. `duplicatedLines` = 所有存活 clone 成員覆蓋行號跨群組的**聯集**大小。`raw = duplicatedLines / max(1, codeLines)`。

附帶記錄 `cloneGroupCount`、`largestGroupSize`、`firstGroupRanges`（依 `startByte` 升冪，取前 2 個區間）、
`candidateCount`、`excludedByTestContext`。

**正規化**：raw 愈低愈好。`score = R(100 * clamp((0.30 - raw) / 0.27, 0, 1))`。
`<=0.03 → 100`；`0.10 → 74`；`0.165 → 50`；`>=0.30 → 0`。

**正常範圍**：`<= 0.05`。理由：五分之一以下的樣板重複（例如 switch 分派）屬合理成本；超過即代表缺少抽象。

**極端情況**：空檔／純註解／`codeLines = 0` → `null / 60`。單一表達式 → 無候選子樹 → `raw = 0, score = 100`。壓縮碼 → 分母改 `pseudoLines`；證據不足量（D.3.1）生效。超大檔 → 只在截斷範圍內比對。解析錯誤 → 含 ERROR 的子樹不得作為候選（避免錯誤節點形成假重複）。

---

### A.8 `fan_out` — 外向耦合

**定義**：`raw = concernGroups + distinctUndeclaredCalleeRoots`，其中 `concernGroups` 為匯入目標依
**關注點群組鍵**去重後的數量；若本檔為**組合根**則 `raw` 再折半。單檔即可判定，不做跨檔解析、不做型別推斷。

```
concernGroups = |{ groupKey(t) : t ∈ distinctImportTargets }|
rawBase       = concernGroups + distinctUndeclaredCalleeRoots
raw           = isCompositionRoot ? R(0.5 * rawBase) : rawBase
```

**這條指標原本是自相矛盾的**：工具對 `SHA_GOD_FUNCTION` / `SHA_DEEP_NEST` 開的藥是「抽成模組」，
照做之後 `distinctImportTargets` 必然上升，直接觸發 `SHA_SPRAWL_IMPORT`——使用者聽話反而被罰。
矛盾的根源是把「依賴目標數」當成「耦合失序程度」。修法有兩層，兩層都指向同一件事：
**要量的是關注點的分散程度，不是檔案數。**
1. **關注點群組**：把一個職責拆成 5 個檔案放進 `./parsers/`，關注點數不變（仍是 1），
   `concernGroups` 因此不動——照著建議重構不再產生新煞氣。
2. **組合根豁免**：一個只負責把零件裝起來、自身複雜度全部健康的檔案，其大量匯入是**組裝清單**而非耦合網。

**匯入 node kinds**

| 語言 | 節點 / 取值 |
|---|---|
| ts/js | `import_statement` 的 `source` 字串；`call_expression` 且 callee 文字為 `require` 或 `import` 時取第一個字串引數 |
| python | `import_statement` / `import_from_statement` / `future_import_statement` 的 `dotted_name` 之**第一段** |
| go | `import_declaration` → `import_spec` 的 path 字串 |
| rust | `use_declaration` 路徑的第一段（`crate`/`self`/`super` 除外，取第二段）；`extern_crate_declaration` 的 crate 名 |

匯入目標正規化：去引號、去尾端 `/`；相對路徑（以 `.` 開頭）保留原字串。以 `Set` 收集後**排序去重再計數**
（字串 UTF-16 code unit 升冪，F.1）。

**關注點群組鍵 `groupKey(t)`**（凍結，依序判定，第一個命中者勝出）

| # | 條件 | 群組鍵 |
|---|---|---|
| 1 | `t` 以 `.` 開頭（相對路徑） | 去掉最後一段（檔名）後的目錄字串；若無 `/` 則取 `t` 本身。`./components/Header` → `./components`；`../hooks/useAuth` → `../hooks`；`./util` → `./util` |
| 2 | `t` 以 `@` 開頭（scoped 套件） | 前兩段。`@scope/pkg/sub` → `@scope/pkg` |
| 3 | `t` 含 `.`（網域形式，主要為 go） | 前三段。`github.com/x/y/z` → `github.com/x/y` |
| 4 | 其餘 | 第一段。`react-dom/client` → `react-dom`；python/rust 的匯入本來就已取第一段，故群組鍵即其本身 |

比較與排序一律以 UTF-16 code unit 序（F.8）。

**組合根判定 `isCompositionRoot`**（三條全部成立；`null` 的指標視為成立）

1. **自身複雜度全部健康**：`max_nesting_depth.raw <= 3` 且 `cyclomatic_complexity.raw <= 10`
   且 `function_length.raw <= 60` 且 `duplication_ratio.raw <= 0.10`。
2. **匯入的用途以呈現／再匯出為主**：`compositionUses >= R(0.60 * usedImportBindings)`，其中
   - `usedImportBindings` = 檔內至少被引用一次的匯入綁定名數量；
   - `compositionUses` = 這些綁定名中，其**所有**引用位置皆落在「呈現／再匯出位置」者的數量。
   - 呈現／再匯出位置（凍結）：
     ts/js — `jsx_opening_element` / `jsx_self_closing_element` 的 name、`export_statement` 的 re-export 名單、
     `export_clause` 之內、`type_annotation` 子樹之內；
     python — `__all__` 字串陣列成員、module 層 `X = Y` 且 `Y` 為匯入綁定名；
     go — `type X = Y` 型別別名、`var _ X = ...` 之外**不適用**（go 無 re-export 語意）；
     rust — `pub use` 路徑。
3. `usedImportBindings >= 5`（少量匯入不需要豁免，也避免把小檔案誤判為組合根）。

實務上 go 幾乎不可能成立第 2 條，這是刻意的：組合根是 JS/TS 生態的形態，不該硬套到不存在該概念的語言上。

附帶記錄 `importTargetCount`、`concernGroupCount`、`undeclaredRootCount`、`isCompositionRoot`、
`largestConcernGroup`（成員數最多的群組鍵；平手取 UTF-16 升冪最小者）。

**未宣告呼叫根**：對每個 `call_expression`（rust 亦含 `macro_invocation`）取其 callee 的最左根識別字（例如 `a.b.c()` → `a`；`foo()` → `foo`）。若該識別字**不在本檔宣告表**（A.5 蒐集的宣告名稱集合 ∪ 匯入綁定名 ∪ 語言內建白名單）中，則計入。內建白名單為凍結常數：ts/js `{console,Math,JSON,Object,Array,String,Number,Boolean,Promise,Date,Map,Set,Symbol,Error,RegExp,parseInt,parseFloat,isNaN,require,globalThis,process}`；python `{print,len,range,int,str,float,bool,list,dict,set,tuple,open,enumerate,zip,map,filter,sorted,sum,min,max,abs,isinstance,type,super,repr,format,any,all}`；go `{len,cap,make,new,append,copy,delete,panic,recover,print,println,close,complex,real,imag,min,max}`；rust `{println,print,eprintln,format,vec,write,writeln,assert,assert_eq,assert_ne,panic,matches,todo,unimplemented,unreachable,dbg,Some,None,Ok,Err,String,Vec,Box}`。

**正規化**：raw 愈低愈好。`score = logScore(raw, 8, 5)`（`TABLE_FANOUT` 不變，F.4）。
`<=8 → 100`；`18 → 50`；`>=40 → 0`。

門檻數字未改，但**單位改了**：現在的 8 是「八個彼此無關的關注點群組」而非「八個 import 語句」。
一個檔案同時牽動八群互不相干的概念，職責邊界確實已經模糊；而匯入 15 個 `./components/*` 只算 1 群。

**正常範圍**：`0..8` 個關注點群組。理由：單一檔案若需同時協調八群以上互不相干的外部概念，
其職責邊界幾乎必然已經破裂。

**校準例**：React 的 `FeaturePage.tsx` 匯入 `./components/Header`、`./components/Sidebar`、`./components/Footer`、
`./hooks/useAuth`、`./hooks/useFeatureFlags`、`react`、`react-router` 共 7 個目標
→ `concernGroups = 4`（`./components`、`./hooks`、`react`、`react-router`）；若再通過組合根三條件 → `raw = 2`
→ `score = 100`，不觸發 `SHA_SPRAWL_IMPORT`。反之，一個 300 行的函式同時直接呼叫 12 個未宣告的全域根、
匯入橫跨 10 個無關套件、自身 CC 30 → 不符組合根第 1 條 → `raw = 22` → `score` 約 36，仍然觸發（中）。

**極端情況**：空檔／純註解 → `raw = 0, score = 100`（無依賴確實是健康的；但證據不足量會夾擠總評，D.3）。單一表達式 → 照常。零函式 → 照常（匯入仍計）。壓縮碼 → 照常（不依賴行）。超大檔 → 截斷範圍。解析錯誤 → 跳過 ERROR 子樹內的匯入與呼叫。

---

### A.9 `error_handling_hygiene` — 錯誤處理潔淨度

**定義**：`riskSites` 與 `violations` 皆為節點計數，`raw = violations / max(1, riskSites)`（0..1，愈低愈好）。

**riskSites**

| 語言 | 計入節點 |
|---|---|
| ts/js | `catch_clause`, `throw_statement`, `await_expression`, `call_expression` 且 callee 末段為 `then`/`catch`/`finally` |
| python | `except_clause`, `raise_statement`, `with_statement`, `await` |
| go | `if_statement` 且條件為 `binary_expression`、operator `!=`/`==`、任一側為識別字 `err` 或以 `Err`/`err` 結尾、另一側為 `nil`；`defer_statement`；callee 為 `panic`/`recover` 的 `call_expression` |
| rust | `try_expression`（`?`）；`call_expression` 之 callee 為 `field_expression` 且 field ∈ {`unwrap`,`expect`,`unwrap_or`,`unwrap_or_else`,`unwrap_or_default`,`unwrap_err`}；`macro_invocation` 之 macro ∈ {`panic`,`todo`,`unimplemented`,`unreachable`}；`match_expression` 之 arm pattern 含 `Ok`/`Err` 路徑 |

**violations**
- V1 空的處理區塊：ts `catch_clause` 的 `statement_block` named child 數為 0；python `except_clause` 的 `block` 僅含 `pass_statement`；go 上述 err 判斷 `if` 的 `block` named child 數為 0；rust `Err(_) => {}` 空 arm。
- V2 過寬捕捉：python 裸 `except:`（`except_clause` 除 `block` 外無 named child）或 `except Exception` / `except BaseException`；ts `catch` 區塊內唯一語句為 `call_expression` 且 callee 末段 ∈ {`log`,`warn`,`error`,`debug`}。
  **rust 的 `unwrap` / `expect` 改依下表分級**（原本一律計為 V2，會系統性地扣掉每一份正常的並行 rust 程式碼）：

  | rust 寫法 | 是否 riskSite | 是否 violation | 理由 |
  |---|---|---|---|
  | `.expect(msg)`，`msg` 為字串字面量且 `>= 4` code point | 是 | **否** | 官方文件建議以 `expect` 取代裸 `unwrap`；訊息本身即為契約 |
  | `.expect(msg)`，`msg` 過短或非字串字面量 | 是 | 是（V2） | 沒有訊息的 `expect` 只是換個名字的 `unwrap` |
  | `.lock().unwrap()` / `.read().unwrap()` / `.write().unwrap()`（receiver 的方法名 ∈ {`lock`,`read`,`write`}） | 是 | **否** | mutex/RwLock poisoning 幾乎不可恢復，社群共識即為 `unwrap`；此處要求開發者「妥善處理」等於要求他寫死碼 |
  | 其餘裸 `.unwrap()` | 是 | 是（V2） | 沒有訊息、沒有語境的中止 |
  | `.unwrap_or` / `.unwrap_or_else` / `.unwrap_or_default` | 是 | **否** | 這些是提供退路，不是放棄處理；保留為 riskSite 只為維持分母的可比性 |
  | `.unwrap_err()` | 是 | 位於 `TEST_CONTEXT`（A.0.16）內 → 否；否則 是（V2） | 測試裡斷言錯誤是正確做法 |
- V3 硬中斷：rust `panic!`/`todo!`/`unimplemented!`/`unreachable!`；go `panic(` 呼叫；ts `throw` 的引數非 `new_expression`（丟裸字串／物件）。
  位於 `TEST_CONTEXT`（A.0.16）內者一律**不**計為 violation（測試以 panic 表達失敗是正確做法），但仍計為 riskSite。
- V4 未護衛的等待：ts `await_expression` 在其所屬函式內無 `try_statement` 祖先，且該 await 所在語句非 `.catch(` 鏈；python `await` 同理。
- V5 靜默丟棄：go `assignment_statement` / `short_var_declaration` 左側含 `_` 且右側為 `call_expression`；rust `let_declaration` pattern 為 `_` 且初值為 `call_expression` 或 `try_expression`；ts `catch` 無綁定且區塊為空（與 V1 併計一次，取一）。

同一節點最多貢獻 1 個 violation（依 V1 → V5 順序取第一個命中者）。

**正規化**：`score = R(100 * clamp((0.35 - raw) / 0.35, 0, 1))`。
`0 → 100`；`0.175 → 50`；`>=0.35 → 0`。

**正常範圍**：`<= 0.10`。理由：十處風險點中最多容忍一處便宜行事；再高即代表錯誤路徑普遍未被設計。

**極端情況**：`riskSites = 0` → `null / 60`（無風險點不等於做得好，故取中性）。空檔／純註解／單一表達式 → `null / 60`。零函式 → 照常（頂層 try 仍計）。壓縮碼 → 照常。超大檔 → 截斷範圍。解析錯誤 → 跳過 ERROR 子樹。

---

### A.10 `magic_literal_density` — 魔法字面量密度

**定義**：`raw = magicLiterals * 100 / max(1, codeLines)`（每百行個數，愈低愈好）。

**字面量 node kinds**

| 語言 | 數值 | 字串 |
|---|---|---|
| ts/js | `number` | `string`, `template_string`（無 `template_substitution` 者） |
| python | `integer`, `float` | `string`（非 docstring 位置） |
| go | `int_literal`, `float_literal`, `imaginary_literal`, `rune_literal` | `interpreted_string_literal`, `raw_string_literal` |
| rust | `integer_literal`, `float_literal`, `char_literal` | `string_literal`, `raw_string_literal` |

**magic 判定**
- 數值：三個條件**同時**成立才計為 magic，每次出現各計 1：
  1. 字面量文字正規化後（去底線分隔、去型別尾綴如 `u32`/`L`/`n`，保留前導一元 `-`）**不在** `NUM_ALLOW`；
  2. **不**位於常數宣告的初值位置（ts/js：module 層 `lexical_declaration` 且 kind 為 `const`；
     python：module 層賦值且左側符合 SCREAMING_SNAKE；go：`const_declaration`；rust：`const_item`/`static_item`），
     且**不**位於 enum 成員初值；
  3. **同一正規化文字在檔內出現 `>= 2` 次**。

  `NUM_ALLOW`（凍結，廣泛認知常數）：
  - 基本：`0 1 2 3 -1 -2 10 100 1000 0.5`
  - 時間單位：`7 12 24 30 60 365 3600 86400`
  - 二進位量級：`8 16 32 64 128 255 256 512 1024 2048 4096 65535 65536`
  - 角度：`90 180 270 360`
  - HTTP 狀態碼：`100 101 200 201 202 204 206 301 302 303 304 307 308 400 401 402 403 404 405 406 408 409 410 413 415 422 429 500 501 502 503 504`

  **為何加出現次數門檻**：原規則對字串要求 `>= 3` 次、對數值卻毫無門檻，於是一個乾淨的 REST handler
  各用一次 `404`/`500`/`201` 就被推過密度門檻。單次出現的數值多半是就地說得清楚的邊界值；
  **重複出現**的未命名數值才是「領域規則散落在實作中」的證據。門檻取 2（而非字串的 3），
  因為數值比字串更難從字面看出意圖。
- 字串：長度 `>= 2`、非匯入路徑、非 docstring、且**同一字串文字在檔內出現 `>= 3` 次**者，每次出現各計 1。
- 陣列索引為 `0`/`1` 已由 `NUM_ALLOW` 覆蓋。

**代價（明列）**：`NUM_ALLOW` 使「用 `86400` 當作某個與時間無關的常數」逃過偵測，敏感度下降；
換得的是不再對每一份正常的 HTTP 處理器、位元運算與時間計算誤判。這筆交易划算，因為誤判會直接
摧毀使用者對整份判決的信任，而漏掉一個合法的秒數常數不會。

附帶記錄 `topLiteralText`（出現次數最多者，截斷至 24 個 code point）、`topLiteralCount`、`firstOccurrenceRange`。

**正規化**：`score = band(raw, 3, 15)`。
`<=3 → 100`；`6 → 75`；`9 → 50`；`12 → 25`；`>=15 → 0`。

**正常範圍**：`0..3` / 百行。理由：每百行約可容忍三個「就地說明得清楚」的常數；再多即代表領域規則散落在實作中。

**極端情況**：`codeLines = 0`（空檔／純註解）→ `null / 60`。單一表達式 → 照常（分母至少 1）。零函式 → 照常。壓縮碼 → 分母改 `pseudoLines`；證據不足量（D.3.1）生效。超大檔 → 截斷範圍。解析錯誤 → 跳過 ERROR 子樹內字面量。

---

## 6. 五行映射公式　§B

### B.0 方向約定（全域一致，不得例外）
**五行分數皆為 0..100，且 100 = 健康、0 = 病重。** 五者同向，讀者不需記憶例外。

「旺」以 **`vigor` 旺度** 表示：`V_e = 100 - S_e`。旺度高 = 該行之氣過盛 = 病。
所謂「火旺」即 `V_fire` 高（複雜度之熱過盛），對應 `S_fire` 低。此定義使「火旺剋金」在直覺上成立，同時保持 100 = 吉。

### B.1 權重表

`S_e = R( Σ_i w[e][i] * metricScore[i] )`，`i` 依 `METRIC_ORDER`，加總順序固定為索引升冪（見 F.3）。未列出的權重為 0。

#### 木 — 生長與結構（結構是否有序地長出來）

| metric | w | 為何屬木、為何是這個量級 |
|---|---|---|
| `function_length` | 0.28 | 函式的長度就是枝條的長度；枝條徒長是木失序最直接的形貌，故為最大權重 |
| `max_nesting_depth` | 0.24 | 巢狀即分枝層級，層級失控代表主幹不明，僅次於徒長 |
| `duplication_ratio` | 0.18 | 重複是無節制的蔓生，抽象缺席時結構只會橫向擴張 |
| `cyclomatic_complexity` | 0.15 | 分支數決定枝椏總數，但它更偏「熱」而非「形」，故權重讓給火 |
| `parameter_count` | 0.08 | 參數是枝條的接點，過多代表接點雜亂，屬次要形貌 |
| `fan_out` | 0.07 | 關注點群組是根系向外延伸的方向數，影響結構但主場在水 |

合計 `0.28 + 0.24 + 0.18 + 0.15 + 0.08 + 0.07 = 1.00`

#### 火 — 熱度與複雜（讀這段碼腦子有多燙）

| metric | w | 為何屬火、為何是這個量級 |
|---|---|---|
| `cyclomatic_complexity` | 0.40 | 分支路徑數就是燃燒強度的直接度量，火之本命，獨佔最大權重 |
| `max_nesting_depth` | 0.25 | 深巢是熱量無法散出的悶燒，是第二大熱源 |
| `function_length` | 0.15 | 長度延長受熱時間，但不改變熱源強度，故權重中等 |
| `magic_literal_density` | 0.10 | 散落的魔法值使讀者必須即時心算，屬額外的認知升溫 |
| `parameter_count` | 0.10 | 參數組合數隨個數指數成長，等同狀態空間的加熱 |

合計 `0.40 + 0.25 + 0.15 + 0.10 + 0.10 = 1.00`

#### 土 — 穩定與地基（明天改它會不會塌）

| metric | w | 為何屬土、為何是這個量級 |
|---|---|---|
| `error_handling_hygiene` | 0.28 | 錯誤路徑是地基；地基被吞掉時房子在正常天氣下看不出問題，故最重 |
| `duplication_ratio` | 0.22 | 同一段地基砌了三次，修一處而漏兩處是塌陷的典型成因 |
| `doc_density` | 0.18 | 文檔是界樁，界樁不在時後人只能猜地界 |
| `magic_literal_density` | 0.14 | 魔法值是埋在土裡的浮石，改動時才踢到 |
| `naming_quality` | 0.10 | 名字是地籍圖上的地號，錯誤的地號讓維護者挖錯地方 |
| `function_length` | 0.08 | 過長函式的變更半徑大，動土範圍難以控制，屬次要 |

合計 `0.28 + 0.22 + 0.18 + 0.14 + 0.10 + 0.08 = 1.00`

#### 金 — 嚴謹與鋒利（界線是否切得乾淨）

| metric | w | 為何屬金、為何是這個量級 |
|---|---|---|
| `naming_quality` | 0.35 | 命名是刀鋒；名字準確與否直接決定概念邊界銳利度，金之本命 |
| `doc_density` | 0.25 | 契約明示是第二道鋒面，對外介面沒有契約就沒有邊界 |
| `parameter_count` | 0.15 | 簽章寬度即介面口徑，口徑失控代表未經裁切 |
| `magic_literal_density` | 0.15 | 未命名常數是未鍛之鐵，語意留在腦中而非型別中 |
| `cyclomatic_complexity` | 0.10 | 分支過多使契約難以窮舉，但主場在火，僅取小權重 |

合計 `0.35 + 0.25 + 0.15 + 0.15 + 0.10 = 1.00`

#### 水 — 流動與耦合（資料與控制往外流得多順）

| metric | w | 為何屬水、為何是這個量級 |
|---|---|---|
| `fan_out` | 0.40 | 關注點群組數就是水路條數（A.8 修訂後量的是「幾群」而非「幾條 import」），水之本命，獨佔最大權重 |
| `parameter_count` | 0.20 | 參數是流入的渠道，渠道過多代表上游未收束 |
| `error_handling_hygiene` | 0.20 | 錯誤是逆流；逆流無出口即淤積，是水患的主因之一 |
| `duplication_ratio` | 0.10 | 重複造成多條並行水路，彼此不同步 |
| `max_nesting_depth` | 0.10 | 深巢讓控制流迂迴難行，屬次要阻滯 |

合計 `0.40 + 0.20 + 0.20 + 0.10 + 0.10 = 1.00`

### B.2 相生相剋失衡訊號

**關係常數（凍結、順序固定）**
- 相生 `SHENG`：木→火→土→金→水→木
- 相剋 `KE_PAIRS`（依此順序評估，即為平手時的優先序）：
  `[木剋土, 土剋水, 水剋火, 火剋金, 金剋木]`

**離散度 `dispersion`**
`dispersion = R( stdDev([S_木, S_火, S_土, S_金, S_水]) )`（母體標準差，A.0.14）。
`dispersion >= 18` → `五行偏枯` 成立，供敘事使用，並計入 D.2 的加罰。

**剋制強度 `KE(A, B)`**
對每個 `(A, B) ∈ KE_PAIRS`：
```
KE(A,B) = max(0, V_A - 55) + max(0, 45 - S_B)
```
其中 `V_A = 100 - S_A`。
**成立條件**（三者皆須滿足）：`V_A >= 55` 且 `S_B <= 45` 且 `KE(A,B) >= 25`。
成立者中取 `KE` 最大者為 `clash`；`KE` 相同則取 `KE_PAIRS` 中索引較小者。無任何成立者 → `clash.present = false`，`aggressor = victim = null`，`intensity = 0`。

`intensity = clamp(R(KE), 0, 100)`。

**輸出去向**
1. 產生 `SHA_ELEMENTAL_CLASH`（C.15），`damagedElement = victim`。
2. 計入 D.2 的懲罰。
3. 寫入 `LlmPayload.clash`，供敘事層說「火旺剋金」而不需自行推論。

---

## 7. 煞氣清單（16 項）　§C

嚴重度權重：`輕 = 3`、`中 = 8`、`重 = 18`。
所有 template 的 slot 皆由引擎自 AST 事實填入並**在引擎端渲染成最終字串**；LLM 只收到 code、行號與有界的 slot 值，不負責填空。

| # | SHA_CODE | 中文名 | Meaning (EN) | 觸發條件（決定性） | 嚴重度 | 傷 | 建議 template |
|---|---|---|---|---|---|---|---|
| 1 | `SHA_DEEP_NEST` | 穿心煞 | Nesting so deep the logic is pierced through | 存在函式其 `nestDepth >= 5` | `5..6` 中；`>=7` 重 | 火 | `第 {startLine}-{endLine} 行的 {identifier} 巢狀達 {depth} 層；把第 {deepestLine} 行最外側的條件反轉為 early return，可直接削去 {reducible} 層。` |
| 2 | `SHA_GOD_FUNCTION` | 巨門煞 | One function swallows the whole file | `bodyLines >= 120`，或（`bodyLines >= 60` 且 `bodyLines >= 0.45 * codeLines`） | `>=120` 重；否則 中 | 木 | `第 {startLine}-{endLine} 行的 {identifier} 佔全檔 {sharePercent}% 共 {count} 行；沿第 {splitLine} 行的空行/註解分界切出 {suggestName}()。` |
| 3 | `SHA_HIGH_COMPLEXITY` | 亂麻煞 | Too many independent paths in one function | 存在函式 `CC >= 15` | `15..24` 中；`>=25` 重 | 火 | `第 {startLine}-{endLine} 行的 {identifier} 循環複雜度 {count}；把其中的條件分派改為查表或多型，目標降至 10 以下。` |
| 4 | `SHA_LONG_PARAM` | 蜈蚣煞 | A signature grown too many legs | 存在函式 `paramCount >= 6` | `6..8` 中；`>=9` 重 | 水 | `第 {startLine}-{endLine} 行的 {identifier} 有 {count} 個參數；聚合為單一 {suggestName} 參數物件，呼叫端即不需記憶順序。` |
| 5 | `SHA_COPY_PASTE` | 雙生煞 | The same shape appears more than once | 存在簽章群組經 A.7 步驟 1a 排除與步驟 4 連通分量消解後**仍有** `size >= 2`，且成員 `nodeCount >= 25` 且 `lineSpan >= 6` | `cloneGroupCount <= 3` 且 `duplication_ratio < 0.20` 中；否則 重 | 土 | `第 {startLine}-{endLine} 行與第 {secondStartLine}-{secondEndLine} 行結構完全相同（共 {count} 組重複）；抽為 {suggestName}() 並以參數吸收差異。` |
| 6 | `SHA_SILENT_CATCH` | 悶葫蘆煞 | Errors are caught and thrown away | `error_handling_hygiene` 的 V1/V2/V5 命中數 `>= 1` | `1..2` 中；`>=3` 重 | 土 | `第 {startLine}-{endLine} 行的錯誤被靜默吞掉（共 {count} 處）；至少記錄 {identifier} 或改為向上拋出，勿留空區塊。` |
| 7 | `SHA_NAKED_MAGIC` | 浮數煞 | Unnamed constants drifting in the code | `magic_literal_density.raw >= 6`，或 `topLiteralCount >= 3` | `raw < 12` 輕；`>=12` 中 | 金 | `第 {startLine} 行起的字面量 {literal} 出現 {count} 次（全檔密度 {density}/百行）；提取為具名常數 {suggestName}。` |
| 8 | `SHA_NAMING_FOG` | 迷霧煞 | Names that reveal nothing | `naming_quality.raw < 0.70`，或 `genericHits >= 3`（P3 已套用 E1–E4 豁免後的命中數） | `raw < 0.55` 重；否則 中 | 金 | `第 {startLine}-{endLine} 行的 {identifier} 屬泛稱（全檔 {count} 個可疑命名，合格率 {percent}%）；改以「動詞+領域名詞」重新命名。` |
| 9 | `SHA_NO_DOC` | 無碑煞 | Public API with no inscription | `publicUnits >= 3` 且 `doc_density.raw < 0.20` | `publicUnits < 8` 輕；`>=8` 中 | 金 | `{count} 個公開單元中僅 {documented} 個有說明；先為第 {startLine}-{endLine} 行的 {identifier} 補上一行契約（輸入、輸出、失敗條件）。` |
| 10 | `SHA_SPRAWL_IMPORT` | 蛛網煞 | The file is tied to too many places | `fan_out.raw >= 14`（raw 為關注點群組數 + 未宣告呼叫根數，且已套用組合根折半，A.8） | `14..23` 中；`>=24` 重 | 水 | `本檔牽動 {count} 群互不相干的關注點；把第 {startLine}-{endLine} 行中屬於 {identifier} 這一群的匯入收攏為單一 {suggestName} 門面模組，讓本檔只認識一個入口。` |
| 11 | `SHA_ARROW_HEAD` | 箭頭煞 | An arrow of nested single-branch ifs | 存在 `if` 鏈長 `>= 3`：每個 `if` 無 else 分支，且其 consequence 區塊的唯一 named 語句為下一個 `if` | `3..4` 中；`>=5` 重 | 火 | `第 {startLine}-{endLine} 行形成 {depth} 層箭頭；把第 {startLine} 行起的 {count} 個條件逐一反轉為 guard clause，主流程即回到最左緣。` |
| 12 | `SHA_BOOL_TANGLE` | 纏絲煞 | A condition with too many operators | 單一 `if`/`while`/`match guard` 條件內 `&&`/`\|\|`/`??`/`and`/`or` 運算子數 `>= 4` | `4..5` 中；`>=6` 重 | 火 | `第 {startLine}-{endLine} 行的條件含 {count} 個布林運算子；命名為 {suggestName} 等中介述詞，讓條件自我說明。` |
| 13 | `SHA_FLAG_PARAM` | 兩頭蛇煞 | A boolean switch that forks the function | 存在參數其預設值為布林字面量，或型別註記文字為 `boolean`/`bool`，且函式 body 內存在以該參數名為條件的 `if` | 1 個 輕；`>=2` 中 | 金 | `第 {startLine}-{endLine} 行的 {identifier} 是旗標參數，把函式劈成兩條路；拆為 {suggestName} 與其對偶兩個函式。` |
| 14 | `SHA_DEAD_COMMENT` | 殭屍煞 | Commented-out code left to rot | `codeShapedCommentLines >= 3` 且 `commentLineRatio >= 0.15` | `codeShapedCommentLines < 12` 輕；`>=12` 中 | 土 | `第 {startLine}-{endLine} 行有 {count} 行被註解掉的程式碼；直接刪除，版本控制已經替你記著了。` |
| 15 | `SHA_ELEMENTAL_CLASH` | 相剋煞 | One element overwhelms another | B.2 之成立條件（`V_A >= 55` 且 `S_B <= 45` 且 `KE >= 25`） | `KE < 45` 中；`>=45` 重 | `victim` | `{aggressorZh}旺（旺度 {vigor}）剋{victimZh}（{victimScore} 分）；先處理 {identifier} 這項指標，{victimZh}氣自復。` |
| 16 | `SHA_MULTI_EXIT` | 亂流煞 | Too many exits scattered in a complex body | 存在函式其 `exitPoints >= 5` 且 `CC >= 8`（exit = `return_statement` / `throw_statement` / `raise_statement` / go `panic(` 呼叫 / rust `return_expression`，加隱含尾出口 1） | `exitPoints < 8` 輕；`>=8` 中 | 水 | `第 {startLine}-{endLine} 行的 {identifier} 有 {count} 個出口且複雜度 {depth}；收束為單一結果變數，或把前置檢查全部提前為 guard clause。` |

**Slot 來源對照**（全部來自 AST 事實，無一需要 LLM 額外知識）

| slot | 型別 | 來源 |
|---|---|---|
| `{startLine}` `{endLine}` `{secondStartLine}` `{secondEndLine}` `{deepestLine}` `{splitLine}` | integer | 節點行號 |
| `{identifier}` | string（`<= 32` code point，超過截斷並補 `…`） | 函式/參數/變數宣告名；匿名函式取 `(anonymous)`；`SHA_ELEMENTAL_CLASH` 取該 victim 權重最大的 metric id；`SHA_SPRAWL_IMPORT` 取 `largestConcernGroup`（A.8）；`SHA_DIFF_INPUT` 取 `null` |
| `{suggestName}` | string | 由 `{identifier}` 機械推導：取其前兩個字段（camel/snake 切分）＋ 動作後綴（`extract`/`Options`/`Config`/`Gateway` 依 SHA_CODE 固定映射）。無可用來源時取 `extracted` |
| `{count}` | integer | 該煞的主計數（行數、參數數、群組數、運算子數、CC 等，見各列） |
| `{depth}` | integer | 巢狀深度或 CC |
| `{reducible}` | integer | `depth - 3` |
| `{sharePercent}` `{percent}` | integer | `R(ratio * 100)`；`SHA_PARSE_BROKEN` 取 `R(errorByteRatio * 100)` |
| `{density}` | integer | `R(magic_literal_density.raw)` |
| `{literal}` | string（`<= 24` code point） | `topLiteralText` |
| `{documented}` | integer | `documentedUnits` |
| `{vigor}` `{victimScore}` | integer | B.2 之 `V_A`、`S_B` |
| `{aggressorZh}` `{victimZh}` | string | 五行名，取自凍結對照 `{wood:"木",fire:"火",earth:"土",metal:"金",water:"水"}` |

**結構性 finding（非煞氣，不列入上表的 16 項，只在 D.4 的特殊狀態中出現）**

這兩條與煞氣共用 `ShaFinding` 型別與行號規則，因此 UI 與分享卡不需要第二套呈現路徑；
它們同樣必須帶一條可執行的動作與行號範圍，「引擎的每一條輸出都給得出下一步」這條規則沒有例外。

| SHA_CODE | 中文名 | Meaning (EN) | 出現時機 | 嚴重度 | 傷 | 建議 template |
|---|---|---|---|---|---|---|
| `SHA_PARSE_BROKEN` | 破卦 | The text could not be read as code | `混沌`（D.4） | 重 | 金 | `第 {startLine}-{endLine} 行起無法解析（全檔 {percent}% 落在錯誤節點內）；確認語言選擇是否正確，或改貼一段語法完整、可獨立編譯的片段。` |
| `SHA_DIFF_INPUT` | 殘卷 | This is a diff, not a file | `殘卷`（D.4） | 輕 | 金 | `第 {startLine} 行起是 diff 格式（偵測到 {count} 個 hunk）；羅盤要看的是變更**之後**的完整檔案，請貼上該檔全文再起卦。` |

`SHA_PARSE_BROKEN` 的 `range` 取第一個 ERROR 節點；`SHA_DIFF_INPUT` 的 `range` 取第一個 hunk header 行
（無 hunk header 時取第一個 `diff --git` 行），`{count}` = `hunkHeaders`（為 0 時取 `gitHeaders`）。
兩者的行號同樣套用 A.0.1 步驟 0c 的 `lineOffset` 位移。

**Findings 去重與排序**
- 同一 `(code, startLine, endLine)` 只保留一筆。
- 同一 `code` 最多輸出 5 筆（依排序鍵取前 5）。
- 排序鍵（全序）：`(severityWeight desc, startLine asc, endLine asc, code asc(字典序), identifier asc(字典序))`。
- 結構性 finding 只會單獨出現（特殊狀態短路返回），故不參與 D.2 的 `penalty` 計算。

---

## 8. 吉凶等級判定　§D

### D.1 基礎分 `base`

```
mean   = (S_木 + S_火 + S_土 + S_金 + S_水) / 5          // 加總順序固定：木,火,土,金,水
minS   = min(S_木, S_火, S_土, S_金, S_水)
median = 五值升冪排序後的第 3 個                          // 排序鍵 (value asc, elementIndex asc)
baseRaw = 0.55 * mean + 0.30 * minS + 0.15 * median      // 權重合計 1.00
base    = R(clamp(baseRaw, 0, 100))
```
三個統計量對每個 `S_e` 皆單調非遞減，故 `base` 對每個 `S_e` 單調非遞減。

### D.2 煞氣懲罰 `penalty`

```
perCode(c) = 該 code 的 findings 依 severityWeight desc, startLine asc 取前 2 筆之權重和
rawPenalty = Σ over distinct code c (依 SHA_CODE 字典序加總) of perCode(c)
             + (dispersion >= 18 ? 5 : 0)
penalty    = min(40, rawPenalty)
```

### D.3 總分 `overall`（連續證據夾擠）

```
scored  = clamp(base - penalty, 0, 100)
q       = evidenceDeficit / 100              // 0 = 證據充分；1 = 幾乎無證據。見 D.3.1
lo      = R(40 * q)
hi      = 100 - R(25 * q)
overall = clamp(scored, lo, hi)
```

`lo <= hi` 恆成立：`40q <= 100 - 25q ⟺ 65q <= 100`，而 `q <= 1`。
`q = 1` 時退化為原規格的 `clamp(overall, 40, 75)`；`q = 0` 時 `clamp(scored, 0, 100)` 即無夾擠。
夾擠的用意不變：證據不足時既不得斷言大吉，也不得妄言大凶——但**夾擠的力道現在隨證據連續消長，
不再由一個布林旗標在某一行程式碼上瞬間開關**。

### D.3.1 證據不足量 `evidenceDeficit`

原規格的 `lowEvidence` 是布林值，且其主要觸發條件 `codeLines < 20` 正好落在使用者「多寫一行」就會跨過的位置。
後果是：一份 19 行的爛檔算出 30 分被夾擠成 40（小凶），加一行無害的程式碼使 `codeLines = 20`、旗標翻為 false、
夾擠消失、分數掉回 30（凶）——**程式碼沒有變差，等級卻變差了**。這直接牴觸 R1 與 D.5 的承諾。
修法：把每個證據訊號改成 `[0, 1]` 的連續斜坡，取最大者，再量化為整數。

```
dLines = clamp((30 - codeLines) / 28, 0, 1)                          // codeLines >= 30 → 0；<= 2 → 1
dFuncs = clamp((3 - functionCount) / 3, 0, 1) * 0.35                 // 0 個函式 → 0.35；>= 3 個 → 0
dError = clamp(errorByteRatio / 0.50, 0, 1) * 0.60                   // A.0.8
dDense = clamp((wideLines / max(1, codeLines)) / 0.30, 0, 1) * 0.70  // wideLines 見 A.0.10
dTrunc = truncated ? 0.30 : 0                                        // A.0.11

evidenceDeficit = R(100 * clamp(max(dLines, dFuncs, dError, dDense, dTrunc), 0, 1))   // 整數 0..100
lowEvidence     = (evidenceDeficit >= 25)     // 僅供 UI 與 LlmPayload 顯示，不參與任何計算
```

取 `max` 而非加總：五個訊號說的是同一件事（「我看到的東西不足以下重話」），取最強的那個即可，
相加會讓兩個輕微訊號疊出重度夾擠。

**連續性**：`dLines` 對 `codeLines` 的斜率為 `1/28`，故 `lo` 對 `codeLines` 的斜率上界為 `40/28 < 1.5`，
取整後**單行編輯至多移動 `overall` 2 分**。原規則在 `codeLines = 19 → 20` 之際的跳動為 10 分（跨一整個等級）。
`dError` 與 `dDense` 同樣是連續斜坡。
`dTrunc` 與 `functionCount` 是離散的，但：`dTrunc` 只在 400000 節點處翻轉（單行編輯不可能跨越）；
`dFuncs` 的單步為 `0.35/3 ≈ 0.117`，換算 `lo` 的單步為 4.7 分，且新增一個函式本來就是實質的結構變更。

**校準對照**

| codeLines | `dLines` | `lo` | `hi` | 說明 |
|---|---|---|---|---|
| 0 | 1.00 | 40 | 75 | 由 `無象` 特殊狀態接手（D.4） |
| 5 | 0.89 | 36 | 78 | 五行碼，不下重判 |
| 19 | 0.39 | 16 | 90 | 舊規則此處夾擠到 40 |
| 20 | 0.36 | 14 | 91 | 舊規則此處夾擠**消失**；新規則只差 2 分 |
| 30 | 0.00 | 0 | 100 | 證據充分，完全不夾擠 |

### D.4 等級階梯（整數區間，連續且互斥，涵蓋 0..100）

| overall | grade | 語意 |
|---|---|---|
| 90 – 100 | `大吉` | 可作為範本 |
| 78 – 89 | `中吉` | 健康，僅需微調 |
| 66 – 77 | `小吉` | 可用，有明確可改處 |
| 52 – 65 | `平` | 尚可維護，債務開始累積 |
| 38 – 51 | `小凶` | 需要排程重構 |
| 20 – 37 | `凶` | 每次改動都有風險 |
| 0 – 19 | `大凶` | 建議整體重寫該檔 |

區間下界含、上界含；相鄰區間無縫無疊（19|20、37|38、51|52、65|66、77|78、89|90）。`overall` 為整數，故不存在邊界歧義。

**特殊狀態**（在數值映射**之前**判定，優先序由上而下，第一個命中者短路返回）

| # | 條件 | grade | overall | elements | 備註 |
|---|---|---|---|---|---|
| 1 | `inputShape === "diff"`（A.0.1 步驟 0b） | `殘卷` | `50` | 全部 `60` | 在**載入 grammar 之前**就判定，故排在最前。單一 finding `SHA_DIFF_INPUT`（輕、傷金）。`evidenceDeficit = 100` |
| 2 | 解析器拋出例外，或 `errorByteRatio > 0.50`，或 wasm 雜湊與 `grammarVersion` 不符 | `混沌` | `25` | 全部 `40` | 單一 finding `SHA_PARSE_BROKEN`（重、傷金、範圍為第一個 ERROR 節點）。`evidenceDeficit = 100` |
| 3 | `codeLines === 0`（空檔、僅空白、僅註解） | `無象` | `50` | 全部 `60` | 無 findings；`evidenceDeficit = 100`（`dLines = 1`），故 `lowEvidence = true` |

`殘卷` 是專門為了**不要**把 diff 誤判成 `混沌` 而存在的。一段 `git diff` 是完全正常的文字，
只是不是一份檔案；對它說「無法判讀、大凶 25 分」既不正確也沒用。`殘卷` 給出的是外殼可以據以行動的
結構化結果（`Verdict.inputShape === "diff"` + 一條說明該做什麼的 finding），
外殼據此顯示「請貼上變更後的完整檔案」而非一張紅色的羅盤。
從 markdown 圍欄剝除而來的輸入（`inputShape === "fenced"`）**不是**特殊狀態——它已被還原成正常程式碼，
照常評分，只是所有行號帶著 `lineOffset` 位移。

三者皆非錯誤：引擎永遠回傳完整 `Verdict`，永不 throw。

### D.5 單調性與平手

**M1 固定證據下的單調性**（原證明，補上第 6 點）
1. `base` 對每個 `S_e` 單調非遞減（D.1）。
2. 每個 `S_e` 對每個 `metricScore[i]` 單調非遞減（權重皆非負，B.1）。
3. 每個 `metricScore[i]` 對其 raw 單調（愈低愈好者為非遞增，愈高愈好者為非遞減）——`band`/`bandUp`/`logScore` 皆為單調函數。
   A.0.6a 的 `ceil(trivialCount / 4)` 折減亦已於該節證明「程式碼變糟時 CC 永不下降」。
4. 每個煞氣的觸發門檻方向與其所依指標的「劣化方向」一致（例如 `SHA_DEEP_NEST` 只在 depth 上升時觸發），故改善任一 raw 只可能移除 finding、不可能新增，`penalty` 隨之單調非遞增。
5. 等級為 `overall` 的單調階梯函數。
6. `clamp(x, lo, hi)` 對 `x` 單調非遞減（`lo`、`hi` 固定時）。
故：**在 `evidenceDeficit` 固定的前提下**，改善任一 raw 值（其餘不變）永不降低 grade。
實作者新增煞氣時必須維持第 4 點。

**M2 證據量變動下的行為**（原證明從未涵蓋的部分，這一節就是為了補這個洞而寫）

原規格的 `lowEvidence` 是布林旗標，它相對於 raw 值的變化**不是單調的**：`codeLines` 從 19 變 20 時，
旗標由 true 翻為 false，`overall` 從被夾擠的 40 掉回 30，等級由 `小凶` 降為 `凶`——程式碼沒有變差。
D.3.1 把旗標換成連續量之後，性質改寫如下，並且是可機械驗證的：

- **P-連續**：`overall` 對 `codeLines` 的變化率上界為 `|d lo / d codeLines| = 40/28 < 1.5`，
  取整後**單行編輯造成的 `overall` 位移至多 2 分**，且不存在任何一點的跳躍大於 2 分。
  等級表最窄的一階寬 11 分（`大吉`），故單行編輯至多跨越一個等級邊界，不可能像原規則那樣一次掉一整級後還有餘裕。
- **P-方向**：`lo` 與 `hi` 皆為 `evidenceDeficit` 的單調函數（`lo` 遞增、`hi` 遞減），
  即「證據愈少 → 判決愈往中間收」。這是刻意且可解釋的方向：**取得更多證據會讓一份爛檔的分數往下走**，
  因為那正是「原本不敢下的重話，現在敢下了」。此處不宣稱單調，而是宣稱**有界且連續**——
  這是這個夾擠機制在數學上能給出的最強保證，把它寫清楚比假裝它單調誠實。
- **P-無旗標**：`overall` 的計算式中**不得出現任何布林值**。`lowEvidence` 僅為 `evidenceDeficit >= 25` 的展示用衍生值，
  出現在 `Verdict` 與 `LlmPayload`，不得回饋進任何計算。實作違反此條即為 bug。

**必須存在的 property test**（P2 的 DoD，缺一不可）

| # | 命題 | 做法 |
|---|---|---|
| PT-1 | 固定證據下改善任一 raw 永不降級 | 對 10 個指標各取 200 組隨機 raw 向量，逐一改善單一分量，斷言 `grade` 索引不上升 |
| PT-2 | 跨越舊門檻不再有斷崖 | 合成一份分數約 30 的爛檔，令 `codeLines` 自 1 掃到 60（其餘 metricScore 固定），斷言 `abs(overall[n+1] - overall[n]) <= 2` 對所有 n 成立 |
| PT-3 | 舊缺陷的定點回歸 | 專門斷言 `codeLines = 19` 與 `codeLines = 20` 兩點的 `overall` 差 `<= 2`、且 grade 相差至多一階 |
| PT-4 | 無旗標 | `evidenceDeficit` 相同的兩份輸入，若 `base` 與 `penalty` 相同則 `overall` 必相同（含 `minified` / `truncated` 取值不同的組合） |
| PT-5 | 夾擠邊界 | `evidenceDeficit = 0` 時 `overall === scored`；`= 100` 時 `overall === clamp(scored, 40, 75)` |

**平手排序**（用於清單／比較，不影響 grade）
`(overall desc, penalty asc, minS desc, mean desc, findings.length asc, findings.map(code).join(",") asc)`。此鍵為全序。

---

## 9. 引擎資料模型　§E

```ts
// `tsx` 必須獨立：tree-sitter-typescript 出貨 typescript / tsx 兩份文法，
// 前者拒絕 JSX。`.jsx` 不獨立，因為 tree-sitter-javascript 本身即接受 JSX。見 A.0.0 / F.15。
type LangId = "typescript" | "tsx" | "javascript" | "python" | "go" | "rust";

type LangSource = "override" | "extension" | "fence" | "heuristic" | "default";

type LangConfidence = "high" | "medium" | "ambiguous" | "low";

type InputShape = "plain" | "fenced" | "diff";

type ElementId = "wood" | "fire" | "earth" | "metal" | "water";

type MetricId =
  | "max_nesting_depth"
  | "cyclomatic_complexity"
  | "function_length"
  | "parameter_count"
  | "naming_quality"
  | "doc_density"
  | "duplication_ratio"
  | "fan_out"
  | "error_handling_hygiene"
  | "magic_literal_density";

type ShaCode =
  | "SHA_DEEP_NEST"
  | "SHA_GOD_FUNCTION"
  | "SHA_HIGH_COMPLEXITY"
  | "SHA_LONG_PARAM"
  | "SHA_COPY_PASTE"
  | "SHA_SILENT_CATCH"
  | "SHA_NAKED_MAGIC"
  | "SHA_NAMING_FOG"
  | "SHA_NO_DOC"
  | "SHA_SPRAWL_IMPORT"
  | "SHA_ARROW_HEAD"
  | "SHA_BOOL_TANGLE"
  | "SHA_FLAG_PARAM"
  | "SHA_DEAD_COMMENT"
  | "SHA_ELEMENTAL_CLASH"
  | "SHA_MULTI_EXIT"
  | "SHA_PARSE_BROKEN"
  | "SHA_DIFF_INPUT";

type Severity = "light" | "medium" | "heavy";

type SeverityWeight = 3 | 8 | 18;

type GradeId =
  | "大吉" | "中吉" | "小吉" | "平" | "小凶" | "凶" | "大凶"
  | "無象" | "混沌" | "殘卷";

interface AnalysisInput {
  readonly source: string;
  readonly language: LangId;
  readonly langSource: LangSource;
  readonly langConfidence: LangConfidence;
  readonly fileName: string;
  readonly engineVersion: string;
  readonly grammarVersion: string;
  readonly grammarSha256: string;
}

interface LineRange {
  readonly startLine: number;
  readonly endLine: number;
}

interface DetailEntry {
  readonly key: string;
  readonly value: number;
}

interface MetricResult {
  readonly id: MetricId;
  readonly nameZh: string;
  readonly raw: number | null;
  readonly score: number;
  readonly applicable: boolean;
  readonly higherRawIsBetter: boolean;
  readonly healthyMin: number | null;
  readonly healthyMax: number | null;
  readonly worstRange: LineRange | null;
  readonly worstIdentifier: string | null;
  readonly details: readonly DetailEntry[];
}

interface ElementScores {
  readonly wood: number;
  readonly fire: number;
  readonly earth: number;
  readonly metal: number;
  readonly water: number;
}

interface ElementVigor {
  readonly wood: number;
  readonly fire: number;
  readonly earth: number;
  readonly metal: number;
  readonly water: number;
}

interface ClashSignal {
  readonly present: boolean;
  readonly aggressor: ElementId | null;
  readonly victim: ElementId | null;
  readonly intensity: number;
  readonly dispersion: number;
  readonly withered: boolean;
}

interface ShaSlots {
  readonly identifier: string | null;
  readonly suggestName: string | null;
  readonly literal: string | null;
  readonly count: number | null;
  readonly depth: number | null;
  readonly percent: number | null;
  readonly secondRange: LineRange | null;
  readonly deepestLine: number | null;
}

interface ShaFinding {
  readonly code: ShaCode;
  readonly nameZh: string;
  readonly meaningEn: string;
  readonly severity: Severity;
  readonly severityWeight: SeverityWeight;
  readonly damagedElement: ElementId;
  readonly range: LineRange;
  readonly slots: ShaSlots;
  readonly template: string;
  readonly suggestion: string;
  readonly evidence: readonly DetailEntry[];
}

interface FileStats {
  readonly totalLines: number;
  readonly codeLines: number;
  readonly commentLines: number;
  readonly blankLines: number;
  readonly functionCount: number;
  readonly publicUnitCount: number;
  readonly nodeCount: number;
  readonly maxLineLength: number;
  readonly medLineLength: number;   // A.0.10：codeLine 行長中位數
  readonly hugeLines: number;       // A.0.10：行長 > 1000 的 codeLine 數
  readonly wideLines: number;       // A.0.10 / D.3.1：行長 > 200 的 codeLine 數
}

interface Verdict {
  readonly specVersion: string;
  readonly engineVersion: string;
  readonly grammarVersion: string;
  readonly language: LangId;
  readonly langSource: LangSource;
  readonly langConfidence: LangConfidence;
  readonly inputShape: InputShape;
  readonly lineOffset: number;      // A.0.1 步驟 0c：所有對外行號已含此位移
  readonly grade: GradeId;
  readonly overall: number;
  readonly base: number;
  readonly penalty: number;
  readonly elements: ElementScores;
  readonly vigor: ElementVigor;
  readonly clash: ClashSignal;
  readonly metrics: readonly MetricResult[];
  readonly findings: readonly ShaFinding[];
  readonly stats: FileStats;
  readonly evidenceDeficit: number;  // D.3.1，整數 0..100
  readonly lowEvidence: boolean;     // = evidenceDeficit >= 25，僅供顯示，不得回饋進計算
  readonly minified: boolean;
  readonly truncated: boolean;
  readonly parseErrorByteRatio: number;
  readonly fingerprint: string;
}

interface LlmShaRef {
  readonly code: ShaCode;
  readonly sev: Severity;
  readonly s: number;
  readonly e: number;
  readonly n: number | null;
}

interface LlmClashRef {
  readonly a: ElementId | null;
  readonly v: ElementId | null;
  readonly i: number;
}

interface LlmPayload {
  readonly v: 1;
  readonly lang: LangId;
  readonly grade: GradeId;
  readonly overall: number;
  readonly elements: ElementScores;
  readonly clash: LlmClashRef;
  readonly weakest: readonly MetricId[];
  readonly strongest: readonly MetricId[];
  readonly sha: readonly LlmShaRef[];
  readonly codeLines: number;
  readonly funcs: number;
  readonly lowEvidence: boolean;
}
```

### E.1 `LlmPayload` 建構規則
- **不得**含任何原始碼片段、檔名、路徑、註解文字、字面量文字。
- **不得**含任何自使用者程式碼取出的識別字（函數名／變數名／型別名等）。`LlmShaRef` 只送
  煞氣代碼、嚴重度、行號區間與一個純數值 `n`（見 ADR-013）。此為可驗證規則：payload 序列化
  後的字串，除固定的列舉常數（`ShaCode`／`Severity`／`GradeId`／`LangId`／`MetricId`／`ElementId`）
  與整數外，不得出現任何來源於 `AnalysisInput.code` 的位元組。
- `weakest` = applicable 指標中 `score` 最低的前 3 名，排序鍵 `(score asc, METRIC_ORDER index asc)`。
- `strongest` = applicable 指標中 `score` 最高的前 2 名，排序鍵 `(score desc, METRIC_ORDER index asc)`。
- `sha` 至多 6 筆，取 `findings` 排序後的前 6 筆。
- 序列化採固定鍵序（見 F.10）。預算：`<= 500` tokens；下方範例約 220 tokens。
- LLM 的職責僅為改寫語氣。`suggestion` 字串已在引擎端渲染完成，不進入 payload，亦不由 LLM 生成。
- `lowEvidence` 為 `evidenceDeficit >= 25` 的衍生布林（D.3.1）。payload 不送 `evidenceDeficit` 原值：
  它對敘事沒有增益，卻多佔 token。
- `grade ∈ {"殘卷", "混沌", "無象"}` 時**不呼叫 LLM**：這三種狀態的文案是固定的一句話，
  沒有「換句話說」的空間，且省下一次出網（R3 的預設路徑本來就是模板）。

### E.2 `LlmPayload` 範例（已填值）

```json
{
  "v": 1,
  "lang": "typescript",
  "grade": "小凶",
  "overall": 44,
  "elements": { "wood": 51, "fire": 33, "earth": 58, "metal": 39, "water": 62 },
  "clash": { "a": "fire", "v": "metal", "i": 73 },
  "weakest": ["cyclomatic_complexity", "max_nesting_depth", "naming_quality"],
  "strongest": ["fan_out", "error_handling_hygiene"],
  "sha": [
    { "code": "SHA_DEEP_NEST", "sev": "heavy", "s": 42, "e": 118, "n": 7 },
    { "code": "SHA_HIGH_COMPLEXITY", "sev": "heavy", "s": 42, "e": 118, "n": 28 },
    { "code": "SHA_GOD_FUNCTION", "sev": "heavy", "s": 42, "e": 118, "n": 77 },
    { "code": "SHA_ELEMENTAL_CLASH", "sev": "heavy", "s": 1, "e": 160, "n": 73 },
    { "code": "SHA_NAMING_FOG", "sev": "medium", "s": 55, "e": 55, "n": 6 },
    { "code": "SHA_NAKED_MAGIC", "sev": "light", "s": 61, "e": 61, "n": 9 }
  ],
  "codeLines": 160,
  "funcs": 6,
  "lowEvidence": false
}
```

---

## 9B. 確定性守則　§F

每一條列出風險來源與唯一消除規則。實作違反任一條即視為 bug。

**F.1 Map / Set 走訪順序**
禁止直接迭代 `Map` / `Set` 產生輸出或參與加總。所有集合一律先 `Array.from` 再依明確 comparator 排序。已定義的排序鍵：findings（C 節末）、metrics（`METRIC_ORDER`）、匯入目標（字串 code-unit 升冪）、重複群組（`startByte` 升冪）、五行（固定 `["wood","fire","earth","metal","water"]`）。

**F.2 排序必須為全序**
任何 comparator 都必須在所有欄位相等時仍有決定性結果。故每個排序鍵最後一欄一律附加 `startByte asc, endByte asc`（節點類）或 `id asc`（列舉類）。禁止依賴 `Array.prototype.sort` 的穩定性以外的行為（規範保證穩定，但仍要求鍵本身全序）。

**F.3 浮點加總順序**
所有加權和一律依 `METRIC_ORDER` 索引升冪累加；五行加總依 `["wood","fire","earth","metal","water"]` 順序。不得使用平行歸約或先分組再合併。全程 float64，僅在階段末做一次取整。

**F.4 對數與超越函數漂移**
`Math.log10` / `Math.log` 在不同 JS 引擎不保證正確捨入，故**執行期一律禁用**。
`logScore` 使用的三張表在建置期產生並凍結為整數陣列：
`TABLE_CC[0..512]`（base 10, ratio 4）、`TABLE_FLEN[0..512]`（base 30, ratio 4）、`TABLE_FANOUT[0..512]`（base 8, ratio 5）。
raw 為非負整數；`raw > 512` 一律取 `score = 0`（三張表在 512 之前皆已達 0）。表格內容以 round-half-up 產生並隨原始碼一起 commit，任何重新產表都必須 bump `engineVersion`。

**F.4a 查表的正確性驗證（決定性 ≠ 正確性）**

凍結查表保證了「同輸入同輸出」，但保證不了「輸出是對的」：一張被手動改錯一格的表跑起來一樣完全決定性，
卻一樣完全錯誤。因此下列兩層檢查為**規格要求**，缺任一層即視為未完成：

1. **重算比對**（抓手動竄改）：必須存在建置期腳本 `scripts/gen-log-tables.ts`，
   以 `logScore` 的原始公式（此處**允許**呼叫 `Math.log10`，因為它是建置期程式碼而非引擎執行期程式碼）
   重新產生三張表，並與 commit 進版控的表格**逐格**比對。任一格不符即以非零 exit code 中止 build。
   此檢查掛在 CI 的 `build` 關卡上，不得只掛在 `test`。
2. **錨點斷言**（抓「腳本與表一起錯」）：第 1 層只證明表與腳本一致，若腳本本身寫錯公式，兩者會一起錯。
   故另需一組**由本規格正文獨立抄寫**、不經腳本產生的錨點值斷言：

   | 斷言 | 出處 |
   |---|---|
   | `TABLE_CC[10] === 100`、`TABLE_CC[20] === 50`、`TABLE_CC[40] === 0` | A.2 正規化 |
   | `TABLE_FLEN[30] === 100`、`TABLE_FLEN[60] === 50`、`TABLE_FLEN[120] === 0` | A.3 正規化 |
   | `TABLE_FANOUT[8] === 100`、`TABLE_FANOUT[18] === 50`、`TABLE_FANOUT[40] === 0` | A.8 正規化 |
   | 三張表皆單調非遞增，且 `table[0] === 100`、`table[512] === 0` | logScore 的定義域性質 |

3. 腳本另輸出 `TABLES_SHA256`（三張表串接後的 SHA-256），與 `engineVersion` 一併 commit。
   表格內容變更而 `engineVersion` 未 bump 時，build 同樣失敗——避免分數在無人察覺下改變（R-03）。

**F.5 取整規則**
唯一取整函數為 `R(x) = floor(x + 0.5)`，且僅接受 `x >= 0`（呼叫前先 `clamp(x, 0, ...)`）。禁用 `Math.round`（負數行為為 half-up-toward-+∞，與本規格不一致）、禁用 `toFixed`（實作間捨入差異）。每個階段只取整一次：metric score → 一次；element score → 一次；base → 一次；overall → 一次。中間值不得預先取整。

**F.6 雜湊碰撞**
重複偵測的分桶鍵為 FNV-1a 64-bit（以 `BigInt` 運算，`offset = 14695981039346656037n`、`prime = 1099511628211n`，逐 UTF-16 code unit）。同桶內**必須**再做簽章字串完整相等比較才認定為重複。簽章長度上限 4096 個 kind，超過即截斷（截斷本身為決定性）。禁止以雜湊值直接作為相等判準。

**F.7 tree-sitter 版本漂移**
`AnalysisInput.grammarSha256` 必須與載入的 wasm 實測 SHA-256 相符，否則直接進入 `混沌`（D.4）。`NODE_KIND_TABLE` 與 `NODE_KIND_ALIAS` 以 `grammarVersion` 為鍵凍結（A.0.12）。未知 kind 一律忽略且不計入任何計數；升級 grammar 必須同時 bump `engineVersion` 並重跑黃金測試向量。

**F.8 文字與 Unicode**
CRLF/BOM 正規化見 A.0.1。識別字比較前一律 NFC，長度以 code point 計。所有正則使用明確字元類（禁 `\w` `\d` `\b`），flag 固定為空字串或 `g`（不得使用 `u`/`v`/`i` 以外的 flag；需要不分大小寫時明確標註 `i` 並僅用於 ASCII 字元類）。字串比較一律使用 `<`/`>` 的 UTF-16 code unit 序，**禁用** `localeCompare`、`Intl`、`toLocaleLowerCase`。大小寫轉換僅對 ASCII `A-Za-z` 手動映射。

**F.9 百分位與中位數**
nearest-rank，索引 `ceil(p * n) - 1`；排序鍵 `(value asc, startByte asc, endByte asc)`。中位數為排序後第 `ceil(n/2)` 個（n=5 時即第 3 個）。禁止使用內插式百分位。

**F.10 序列化鍵序**
`LlmPayload` 與 `Verdict` 的 JSON 序列化採固定鍵序清單（順序即 E 節 interface 中的宣告順序），透過明確的欄位列舉輸出，不得依賴 `JSON.stringify` 的物件屬性順序。數值一律為整數（`clash.i`、`overall`、所有 score）；唯一允許的非整數欄位為 `parseErrorByteRatio`，且必須先 `R(x * 1000) / 1000` 量化為三位小數。

**F.11 環境相依來源**
全域禁用：`Date`、`performance.now`、`Math.random`、`crypto.getRandomValues`、`navigator`、`Intl`、任何 locale 相關 API、任何網路存取。Worker 與主執行緒之間只傳遞已排序完成的結果，findings 於 pre-order 走訪中收集後**再統一排序**，不得依完成順序寫入。

**F.12 走訪順序**
唯一允許的走訪為 tree-sitter cursor 的 pre-order（`gotoFirstChild` → `gotoNextSibling` → `gotoParent`），僅走 named 節點除非該指標明確要求 anonymous 節點（例如 operator token）。禁止使用 query 的結果順序作為輸出順序（query capture 順序可能隨 grammar 版本變動）；query 結果必須先收集再排序。

**F.13 門檻比較**
所有門檻比較的兩側皆為整數或已量化的定點數。`raw` 為比率者（`naming_quality`、`doc_density`、`duplication_ratio`、`error_handling_hygiene`）在**門檻比較前**先量化為 `R(raw * 1000) / 1000`，避免 `0.6999999999999999 < 0.70` 這類邊界翻轉。分數計算仍使用未量化的 float64（單調性不受影響，因量化只發生在布林判定端）。

**F.14 指紋**
`fingerprint = SHA-256( engineVersion + U+001F + specVersion + U+001F + grammarSha256 + U+001F + normalizedSource )`，小寫十六進位。用於快取鍵與回歸驗證：同 fingerprint 必得同 `Verdict`，是唯一的決定性驗收條件。黃金測試向量以 `(fingerprint, Verdict JSON)` 對存放。
`grammarSha256` 隨語言而異，故 `language` 已隱含在指紋輸入中；`normalizedSource` 為 A.0.1 全部步驟
（含圍欄剝除）之後的文字，故「貼上時帶 markdown 圍欄」與「貼上時不帶圍欄」得到相同的指紋與相同的分數，
只有 `lineOffset` 不同。

**F.15 Grammar 對照與 JSX**

| LangId | wasm | 備註 |
|---|---|---|
| `typescript` | `tree-sitter-typescript`（`typescript` 文法） | **不接受 JSX**。內容含 JSX 卻走到這裡，整份檔案會落進 ERROR 節點並被 A.0.8 判為 `混沌` |
| `tsx` | `tree-sitter-typescript`（`tsx` 文法） | 與 `typescript` 共用同一顆 wasm 檔的兩個 language 匯出，故 lazy load 只多一次 `Language.load`，不多一次下載 |
| `javascript` | `tree-sitter-javascript` | 本身即含 JSX，`.jsx` 一律映射到此 |
| `python` / `go` / `rust` | 各自的 grammar | — |

`typescript` 與 `tsx` 的 `grammarSha256` **必須各自獨立記錄**（即使來自同一個 wasm 檔），
否則 F.14 的指紋無法區分兩者。A.0.0 的 JSX 升級規則存在的唯一理由就是不讓正常的 React 程式碼掉進 `混沌`。

**F.16 本次新增之集合與排序的全序 comparator**

| 集合 / 選擇 | 出處 | comparator（全序） |
|---|---|---|
| 匯入目標 → 關注點群組鍵 | A.8 | 群組鍵字串 UTF-16 code unit 升冪 |
| `largestConcernGroup` 的選擇 | A.8 | `(成員數 desc, 群組鍵 UTF-16 asc)` |
| 重複候選的堆疊與關閉序 | A.7 步驟 1a / 2 | cursor pre-order；候選比較用 `(startByte asc, endByte desc)` |
| 連通分量的代表成員 | A.7 步驟 4 | `(startByte asc, endByte asc)` |
| 語言偵測 argmax | A.0.0 | `(score desc, ["typescript","javascript","python","go","rust"] 索引 asc)` |
| `NUM_ALLOW` / `GENERIC_*` / `TEST_CONTEXT` 名單 | A.10 / A.5 / A.0.16 | 一律為凍結陣列，只做成員判定，**不得**被迭代產生輸出 |
| 證據訊號取 max | D.3.1 | 固定順序 `[dLines, dFuncs, dError, dDense, dTrunc]` 逐一比較，相等時取先出現者（值相同故結果無差） |

---

## 10. 分享卡與 OG image 規格

完整視覺規格見 `docs/BRAND.md` §7。工程約束摘要：

| 項目 | 規格 | 為什麼 |
|------|------|--------|
| 尺寸 | 1200 × 630 | OG / Twitter summary_large_image 標準 |
| 產生方式 | 瀏覽器端 `OffscreenCanvas` → `toBlob` → 下載 | R2：不經伺服器（ADR-006） |
| 字型 | `await document.fonts.load()` 全字重完成才 draw | 未載入會畫成方框，是分享卡最常見的失敗模式 |
| 內容 | 靜態定盤羅盤 480px ／ 總分 + 吉凶等級 ／ 最重一條批語（≤40 字）／ 三條化解之法標題 | 一眼看懂 + 有具體資訊才有人願意貼 |
| 浮水印 | 左下產品字標 + 網址，`paper-dim` 14px；右下 30% 金箔同心圓 | 每張分享卡都是持續曝光 |
| 檔名 | `code-fengshui-{grade}-{score}.png` | 使用者在下載資料夾裡認得出來 |
| 站台 OG | 靜態單張，羅盤定在「凶」且有紅光 | 那張最好看也最引人點擊；不做動態 OG（ADR-006） |
| DPR | 固定 2×（實際畫布 2400×1260，輸出縮至 1200×630） | 避免不同裝置產出不同結果，維持確定性 |

---

## 11. 關鍵技術決策與被否決的替代方案

每則決策的完整 5 行 ADR 見 `DECISIONS.md`。此處列出**被否決的方案與否決理由**。

### 11.1 分數由誰算

| 方案 | 否決理由 |
|------|----------|
| LLM 直接讀原始碼給分 | 違反 R1 與 R2。不可重現，同一份碼兩次結果不同；且必須上傳原始碼。 |
| LLM 讀指標後給分 | 仍不可重現，且分數會隨模型版本漂移。「同一輸入永遠同一分數」是這個產品可信度的地基。 |
| **採用：程式碼算分，LLM 只換句話說** | — |

### 11.2 怎麼解析

| 方案 | 否決理由 |
|------|----------|
| 後端解析（Node + 各語言 parser） | 直接違反 R2。此路不需要討論。 |
| 各語言各挑 JS parser（ts-morph / filbert / …） | 四套完全不同的 AST 模型，指標實作量 ×4，且沒有共用的巡訪與 query 層。維護成本在第二個語言就爆掉。 |
| Babel + 只支援 JS/TS | 語言覆蓋是分享動機的一部分（Go/Rust 使用者不會分享一個不支援自己語言的東西）。 |
| **採用：web-tree-sitter WASM，grammar lazy load** | — |

### 11.3 引擎放哪

| 方案 | 否決理由 |
|------|----------|
| 先寫在 `src/`，之後再抽成套件 | 「之後再抽」實務上等於不會抽。一旦 `document` 滲進評分邏輯，回頭清理的成本遠高於一開始就擋。 |
| 直接發 npm 套件 | MVP 階段沒有外部消費者，發版負擔純浪費。 |
| **採用：monorepo 內 `packages/engine`，tsconfig 移除 `dom` lib + lint import 邊界** | — |

### 11.4 主題

| 方案 | 否決理由 |
|------|----------|
| 深淺雙主題 | 宣紙底會讓硃砂紅光變成髒粉色、金箔變土黃，羅盤的記憶點歸零。花雙倍時間毀掉一半。 |
| 深色 + 淺色僅套用於文字頁 | 兩套 token 的維護成本換來幾乎沒人看的頁面。 |
| **採用：只做深色，`prefers-color-scheme: light` 照樣渲染深色** | — |

### 11.5 分享卡怎麼產

| 方案 | 否決理由 |
|------|----------|
| Cloudflare Worker + Satori 動態產 OG | 需把分數（間接反映程式碼特徵）送上伺服器並存成 URL 參數。那是 R2 的灰色地帶，不值得為社群預覽圖去動隱私承諾。 |
| html2canvas 截 DOM | 中文字型與 SVG 濾鏡在各瀏覽器結果不一致，且輸出不可控。 |
| **採用：端側 Canvas 手繪 + 靜態站台 OG** | — |

### 11.6 LLM 文案怎麼快取

| 方案 | 否決理由 |
|------|----------|
| 每次都呼叫 | 成本與延遲都白花。相近的爛程式碼值得共用同一段批語骨架。 |
| 以完整 payload hash 為鍵 | 幾乎不會命中——行號一定不同。 |
| **採用：分數量化到 10 分一階 + 煞氣代碼集合為鍵；行號與識別字一律由本地填入** | — |

### 11.7 效能怎麼守

| 方案 | 否決理由 |
|------|----------|
| 主執行緒解析 + requestIdleCallback 分片 | 500KB 檔案仍會掉幀，且分片讓確定性測試變難寫。 |
| WASM 全部預載 | 四個 grammar 約 4MB，首屏直接毀掉 Lighthouse。 |
| **採用：Web Worker + grammar 按語言 lazy load + 單次 cursor walk** | — |

---

## 12. 風險清單

| # | 風險 | 觸發訊號 | 對策 |
|---|------|----------|------|
| **R-01** | **指標準確但無趣，或有趣但不準** — 玄學包裝蓋不住薄弱的分析，使用者笑一次就走 | 分享率高但回訪率為零；社群留言集中在「這只是換皮的 linter」 | 每條煞氣**必須**綁一條含行號的可執行建議（P2-T07 DoD 強制）。P2 Gate 由 critic 專門挑戰「這個指標真的量到維護性嗎」，不只看程式碼風格。fixtures 的病態樣本預先標註預期煞氣，分數對不上就是指標設計錯了。 |
| **R-02** | **中文字型體積壓垮效能預算** — Noto Serif TC 全集 > 8MB，會同時打掉 R5 與 Lighthouse | build 後 woff2 總量 > 300KB；LCP > 2.5s | `unicode-range` 子集化，只切常用字 + 批語詞庫用字（P3-T02 DoD）。`font-display: swap` + 本機明體 fallback stack（**不得 fallback 到無襯線**，會毀掉第一印象）。字型總量進 CI 預算。 |
| **R-03** | **tree-sitter grammar 的 node kind 跨版本漂移** — 升級後分數靜默改變，違反 R1 | fixtures 快照測試在無關 PR 中變紅 | grammar 版本在 `package.json` 精確鎖定（非 `^`）。8 個 fixtures 的完整 verdict 快照進版控，任何分數變動都必須是有意識的、且在 DECISIONS.md 留紀錄。Dependabot 對 grammar 的 PR 一律人工審。 |
| **R-04** | **LLM 偷渡事實** — 模型自行編造行號、函數名或不存在的問題，摧毀 R1 的可信度 | golden case 中出現輸入 JSON 沒有的識別字或行號 | 結構化輸出 + **後處理硬過濾**：LLM 回應中的所有數字與行號一律丟棄，改用本地 verdict 回填（P3-T08 DoD 有測試）。golden case ≥ 5 組鎖定格式。任何無法對應到 `ShaFinding` 的段落直接丟棄並降級為模板。 |
| **R-05** | **玄學語彙讓人反感或被誤解為不專業** — 尤其在企業或英文語境 | HN 留言出現「cute but I'd never show this to my team」 | R4 正經模式是這條風險的正面回應，且**兩模式的可執行建議逐字等價**（P3-T06 DoD 有測試）——這句話本身就是最好的反駁。英文版重寫而非直譯（BRAND §6.3）。README 首屏同時展示兩種模式的截圖。 |
| **R-06** | **Worker 被濫用刷爆 LLM 帳單** — 沒有帳號體系，rate limit 是唯一防線 | Worker 請求量異常；LLM 費用曲線陡升 | 每 IP rate limit + 全域每日上限，超限一律回 429 讓前端走模板（使用者感受不到中斷，這是 R3 的紅利）。payload 白名單校驗，非預期欄位直接 400。CF Worker 層設硬性日預算，撞到就整天走模板。 |
| **R-07** | **羅盤吃掉 Phase 3 一半時間然後不好看** — signature 失敗等於產品失敗 | P3 中段羅盤仍在調參數，其他元件未動 | 時間盒：羅盤限 P3 前 40% 的時間，到點無論如何先做完其他元件再回頭。先做**靜態定盤終態**（reduced-motion 路徑）再加動畫——這樣最壞情況下仍有一個能看的畫面，且動畫本來就必須可降級。 |
| **R-08** | **範圍蠕變回到「掃整個 repo」** — 這是最容易被說服的方向，也是最快毀掉 MVP 的方向 | 我自己或 PO 開始說「順手支援多檔應該不難」 | Out of Scope 明列且 `TASKS.yaml` 有 `future_work` 區塊接住。改為用**等待名單表單**（P5-T07）驗證需求是否真實存在，用資料而不是直覺決定要不要做。 |
| **R-09** | **看起來像 AI 生成的樣板專案** — 對目的 (b) 是致命傷，而且做的人自己看不出來 | critic 在 Gate 說得出「這像 shadcn 預設」 | BRAND.md §8 列出明確要避開的長相，並轉成 P3/P5 的可檢查條件（無預設圓角、無陰影、自訂 focus ring、無 emoji 圖示）。**每個 Phase 的 critic 都被明確要求回答這一題並舉證。** |

---

## 13. Phase Gate 條件

| Phase | Gate（全部可驗證） |
|-------|-------------------|
| **P0** 規格 | PO 批准 SPEC.md / TASKS.yaml / 風險清單 / 設計提案 |
| **P1** 骨架 | `npm run dev` 一鍵起；`npm test` 綠燈；CI 四關（lint/typecheck/test/build）全過；`fixtures/` 有 4 語言各 2 個真實樣本；存在一條**會失敗**的 e2e |
| **P2** 引擎 | 同輸入必同輸出（200 次 property test 證明）；10 指標各 3 測試（正常/極端/空）；引擎 build 產物不含 `document`/`window`；coverage ≥ 85% |
| **P3** 介面 | 能錄一支 30 秒 demo，全程不用說「這裡之後會…」；斷網情境完整輸出（有測試證據） |
| **P4** 硬化 | Lighthouse 四項 > 90；鍵盤可完整操作；`prefers-reduced-motion` 有降級；500KB 檔案 < 2s（CI 內斷言）；Worker 有 rate limit 且 repo 內 grep 不到 key |
| **P5** 發射 | README 首屏有動圖、30 秒內看懂價值；`docs/ARCHITECTURE.md` 完成且有圖；發射素材齊全 |

每個 Phase 結束：更新 `STATE.md` → inspector 對 DoD 逐條打勾 → critic 全量挑戰
→ 回報 PO → **等 approved 才進下一階段**。

---

## 14. Tech Lead 審核註記

architect 的評分模型已通過我的審核：五行權重五組皆精確加總為 1.00、吉凶等級
0–100 連續無缺口無重疊、16 條煞氣皆有數值門檻與可機械填空的模板、§F 的確定性
守則覆蓋了 Map 走訪序、浮點加總序、`Math.log10` 漂移、雜湊碰撞與 grammar 版本漂移。
以下是我審出的四點，前兩點需要處理才能進 P2。

### 14.1 【已決 A，見 ADR-013】`LlmPayload.sha[].id` 會把使用者的識別字送出瀏覽器

> **PO 決定（2026-08-01）**：採 **A** — 移除 `LlmShaRef.id`。§9E interface、E.1 建構規則、
> E.2 範例已同步；`LlmPayload` 型別上不再可能攜帶任何使用者識別字。理由與代價見 ADR-013。
> 下方原始三選項分析保留作為決策脈絡。

`E.2` 範例（決策前）中 `"id": "handleRequest"`、`"id": "tmp"` 是**從使用者程式碼取出的字串**。
payload 確實不含原始碼片段，但函數名、變數名本身仍是程式碼的一部分。
R2 寫的是「程式碼永不上傳伺服器」——這一條踩在字面的邊緣上。

三個選項：

| 選項 | 效果 | 代價 |
|------|------|------|
| **A（建議）** 移除 `id`，payload 只送代碼、分數、行號 | R2 守得絕對乾淨，首頁那句話 100% 為真 | LLM 批語不能點名函數；但**點名的工作本來就由本地模板做**（`suggestion` 已在引擎端渲染完成，不進 payload），所以實際損失接近零 |
| B 保留 `id`，在隱私說明中明確揭露「識別字會送出」 | 批語可點名 | 首頁最大的一句話需要加註腳，那句話就不再是最大的一句話 |
| C 保留 `id` 但由使用者選擇開關 | 兩者兼得 | 多一個沒人會看的設定，且預設值仍要選邊站 |

我建議 **A**。理由：R2 的價值來自它沒有例外。`suggestion` 字串已由引擎在本地
渲染完畢並直接顯示，LLM 只負責改寫語域——它不需要知道函數叫什麼。
用一個幾乎沒有損失的取捨換一句可以毫無保留說出口的隱私承諾，這筆交易划算。

### 14.2 【已決，見 ADR-008】`fingerprint` 的 SHA-256 不能用 `crypto.subtle`

`F.14` 要求引擎輸出 `fingerprint = SHA-256(...)`。但 `crypto.subtle` 是 Web API
且為非同步——引擎一旦碰它，ADR-002 的「零 DOM、純同步函數」邊界就破了，
未來的 CLI / GitHub Action 殼也會被拖下水。

**決定**：在 `packages/engine` 內以純 TypeScript 實作 SHA-256（約 60 行，無相依、
同步、跨執行環境位元相同）。`grammarSha256` 仍由外殼算好後當作 `AnalysisInput`
的輸入欄位傳入——那部分 architect 的設計是對的。

### 14.3 【實作規則補充】findings 數量上限與 UI 呈現

§C 允許同一 code 最多 5 筆、16 種 code，最壞情況 80 筆 finding。
範圍定義的是「**3 條化解之法**」。兩者不衝突，但必須寫死規則：

- **引擎**回傳全部 findings（排序後），供未來 CLI / CI 殼使用。
- **UI** 只呈現排序後的前 **3** 筆為「化解之法」主卡；其餘收在「其他 {n} 項」的
  次級清單，預設收合，且**不使用展開動效**（動效額度已用在羅盤與煞氣卡滑入）。
- **分享卡**只放最重的 1 條批語 + 3 條化解之法標題（見 §10）。

### 14.4 【實作註記】`混沌` 路徑的優先序

`A.0.8` 說 `errorByteRatio > 0.50` 時十項指標 `score = 60`，`D.4` 說 `混沌` 時
`elements` 全部為 `40`、`overall = 25`。兩者不矛盾——`D.4` 的特殊狀態在數值映射
**之前**判定並直接覆寫——但實作時極易寫成先算五行再覆寫，導致快照測試出現
不該存在的中間值。**規則**：特殊狀態一經判定即短路返回，不得執行 §B 的加權計算。
P2-T08 的 DoD 需包含這條的測試。

**補充（P0 critic 修訂後）**：D.4 現有三個特殊狀態，優先序為 `殘卷` → `混沌` → `無象`，
其中 `殘卷` 在**載入 grammar 之前**就已由 A.0.1 步驟 0b 判定，因此它甚至不會走到解析那一步。
上述短路規則對三者一體適用：一經判定即返回固定的 `overall` / `elements` / 單一結構性 finding，
不得執行 §B 的加權計算，也不得執行 D.3 的證據夾擠（該三態的 `evidenceDeficit` 直接寫死為 100）。

---

## 15. 評分模型修訂紀錄 (P0 critic 後)

僅涵蓋 §5–§9B（§A–§F）。每行格式：**改了什麼** — 回應哪一條 critic 意見 — 刻意改變的行為。

1. **A.5 P3 黑名單改為 `GENERIC_BASE ∪ GENERIC_EXTRA[lang] \ GENERIC_EXEMPT[lang]`，並新增 E1–E4 語境豁免（語言慣例、具體型別註記、領域型別一致、解構繼承名）** — 回應「黑名單詞多為特定領域的正確用語」。刻意差異：go 的 `handler`/`data`/`node`/`flag`/`list`、ts/js 的 `node`/`element` 從此無條件不罰；`data: UserProfile`、`const { data } = useQuery()` 不罰而 `const data = await res.json()` 仍罰。**敏感度換精確度**：以「有型別註記就不罰」為代價，換掉整類對慣用寫法的系統性誤判。
2. **A.5 新增 `GENERIC_EXTRA`，把「遮蔽內建型別／預宣告識別字」納入偵測（python `list`/`dict`/`type`、go `len`/`make`、ts `string`/`object`）** — 回應同上，補回因豁免而流失的偵測力。刻意差異：python 的 `list = [...]` 現在會被罰，先前不會。
3. **A.7 步驟 2 的簽章改為部分保留識別字：callee 根與方法名、JSX 標籤名、`type_identifier`、match/case 的 pattern 識別字輸出 `ID:<name>`，其餘仍為 `ID`** — 回應「無法區分同形不同義與真複製」。刻意差異：`doCreate(p)` 與 `doDelete(p)`、`render(<UserCard/>)` 與 `render(<OrderCard/>)` 不再互判重複；真正的複製貼上（呼叫同一批函式）仍然命中。
4. **A.7 `DUP_ROOT_KINDS` 移除 `switch_case` / `case_clause` / `expression_case` / `match_arm`；新增步驟 1a：`TEST_CONTEXT` 內的子樹與高度重疊的內層候選不成為候選** — 回應同上與「表格式測試被大量判為雙生煞」。**敏感度換精確度**：分派臂與測試檔內的真重複若未自成 block 就會漏掉，換取不再對「分派表的形狀」與「刻意一致的測試風格」開罰。
5. **A.8 `raw` 由 `distinctImportTargets` 改為 `concernGroups`（關注點群組鍵，相對路徑取目錄、scoped 套件取前兩段、網域形式取前三段、其餘取第一段）** — 回應「懲罰組合根，與工具自己的建藥矛盾」。矛盾消失的機制：把一個職責拆成 5 個檔案放進同一目錄，關注點數不變，故照著 `SHA_GOD_FUNCTION` 的建議重構不再產生新煞氣。
6. **A.8 新增組合根豁免 `isCompositionRoot`（自身複雜度全健康 + 匯入用途以呈現／再匯出為主 + `usedImportBindings >= 5`），成立時 `raw` 折半** — 回應同上。刻意差異：`FeaturePage.tsx` 匯入 15 個小元件從觸發 `SHA_SPRAWL_IMPORT` 變成滿分；go 幾乎不可能成立第 2 條，這是刻意的。
7. **C.10 `SHA_SPRAWL_IMPORT` 門檻由 `raw >= 20`（20..29 中 / >=30 重）改為 `raw >= 14`（14..23 中 / >=24 重），模板改寫為「關注點群組」語彙** — 回應同上；因 raw 的單位由「import 數」變成「群組數」，門檻必須跟著重新校準，否則指標形同關閉。`logScore(raw, 8, 5)` 與 `TABLE_FANOUT` 未動。
8. **A.2 `CC(f)` 改為 `1 + fullBranchCount + ceil(trivialBranchCount / 4)`，並在 A.0.6a 定義 `trivialBranch`（分派型：body 無分支、named 節點 <= 12、lineSpan <= 2；JSX 呈現型：`jsx_expression` 後代的三元／`&&` 等）** — 回應「平坦的 enum 分派與真正的糾結邏輯同罰」。刻意差異：rust 20 臂 enum→字串對照 CC 由 20 降為 6，不再觸發 `SHA_HIGH_COMPLEXITY`；20 臂各含迴圈者仍為 20。折減方向性已在 A.0.6a 證明不破壞 D.5。
9. **A.10 數值魔法值新增「同一正規化文字檔內出現 `>= 2` 次」門檻，並大幅擴充 `NUM_ALLOW`（HTTP 狀態碼全集、時間單位 7/12/24/30/60/365/3600/86400、二進位量級、角度）** — 回應「數值字面量沒有出現次數門檻」。**敏感度換精確度**：單次出現的領域數值從此漏檢，換取乾淨的 REST handler、位元運算與時間計算不再被誤判為浮數煞。
10. **A.9 V2 把 rust 的 `unwrap` / `expect` 分級：帶 >= 4 code point 訊息的 `.expect()` 不罰、`.lock()/.read()/.write()` 後的 `.unwrap()` 不罰、`unwrap_or*` 不罰、裸 `.unwrap()` 仍罰；V3 硬中斷在 `TEST_CONTEXT` 內不罰** — 回應「一律罰 Rust unwrap/expect，不分語境」。刻意差異：使用 `Mutex`/`RwLock` 的正常並行 rust 程式碼不再被系統性扣分；rust 測試碼的 `panic!` 不再算 violation（仍算 riskSite）。
11. **D.3 的 `lowEvidence` 布林夾擠改為連續夾擠：`lo = R(40q)`、`hi = 100 - R(25q)`，`q = evidenceDeficit / 100`；D.3.1 新定義 `evidenceDeficit = R(100 * max(dLines, dFuncs, dError, dDense, dTrunc))`，各訊號皆為連續斜坡** — 回應「`lowEvidence` 夾擠打破 §D.5 的單調性證明」（最嚴重的一條）。刻意差異：`codeLines = 19 → 20` 的 10 分斷崖（小凶 → 凶）消失，改為至多 2 分位移；20..29 行的檔案現在會受到輕度夾擠（先前完全不受）；`errorByteRatio` 極小時不再一律觸發夾擠。
12. **D.3.1 明訂 `lowEvidence` 降格為 `evidenceDeficit >= 25` 的展示用衍生值，且 `overall` 的計算式中不得出現任何布林值（P-無旗標）** — 回應同上。刻意差異：`minified` / `truncated` 不再直接參與夾擠，改由 `dDense` / `dTrunc` 以量的形式參與。
13. **D.5 重寫為 M1（固定證據下的單調性，補第 6 點 clamp 單調）與 M2（證據量變動下的有界連續性），並列出 PT-1..PT-5 五條必須存在的 property test** — 回應同上。刻意差異：規格不再宣稱跨證據量的單調性（那在數學上不成立），改為宣稱「單行編輯至多移動 2 分、至多跨一個等級邊界」，並用 PT-3 對 19/20 這個具體缺陷做定點回歸。
14. **A.7 步驟 4 改為連通分量規則：以行區間相交建圖，每個連通分量只保留 `(startByte asc, endByte asc)` 最小者，其餘全丟；消解後成員 < 2 的群組移除** — 回應「重疊消解規則對三個以上互相重疊的候選是模糊的」。附 A=[0,10]/B=[8,20]/C=[15,30] 的 worked example 與黃金測試向量要求。刻意差異：舊文字的「逐對消解」讀法會同時保留 A 與 C，新規則只保留 A。
15. **A.3 `raw` 由 `P90(bodyLines)` 改為 `max(bodyLines)`，`p90BodyLines` 降為僅供顯示的附帶記錄** — 回應「P90 對 <10 個函式的檔案等同於 max」。刻意差異：函式數 >= 10 的檔案評分變嚴；`n = 9 → 10` 的階躍消失；四個函式級指標統一取最劣者。**敏感度換精確度的反向**：這一條是主動提高敏感度，並在正文明列代價。
16. **F.4a 新增查表正確性驗證：建置期腳本重算逐格比對（掛在 CI build 關卡，允許用 `Math.log10`）＋ 由規格正文獨立抄寫的錨點斷言 ＋ `TABLES_SHA256` 與 `engineVersion` 連動** — 回應「凍結對數查表的決定性與正確性被混為一談」。錨點斷言存在的理由是第一層只證明「表與腳本一致」，抓不到「腳本與表一起錯」。
17. **§9E `LangId` 新增 `tsx`；A.0.0 與 F.15 明訂 `.tsx` 載入 `tree-sitter-typescript` 的 `tsx` 文法、`.jsx` 一律映射為 `javascript`（該文法本身即接受 JSX），`typescript` 與 `tsx` 的 `grammarSha256` 各自獨立記錄** — 回應「`LangId` 沒有 TSX/JSX 變體」。刻意差異：貼上 `.tsx` 元件不再整份落進 ERROR 節點而被判 `混沌`。
18. **A.0.5 明訂 JSX 節點族一律不計入 `NEST_NODES`；A.0.6a 明訂 JSX 呈現型條件運算為 trivial 分支** — 回應同上的「JSX 節點不得被誤計為分支或巢狀」。刻意差異：排版正常的 React 元件不再因 6–8 層標籤而被判穿心煞。
19. **A.0.1 新增步驟 0a markdown 圍欄剝除（含 `fenceInfoString` 回饋給語言偵測、`fenceBlocksDropped`）與步驟 0c 行號位移 `lineOffset`** — 回應「從 AI 對話或部落格複製的含 markdown fence 的程式碼未被處理」。刻意差異：帶圍欄與不帶圍欄的同一段碼得到相同指紋與相同分數，只有 `lineOffset` 不同；所有對外行號一律對得上使用者眼前的貼上文字。
20. **A.0.1 新增步驟 0b diff 形態偵測（`@@` hunk header 或 `diff --git`），D.4 新增 `殘卷` 特殊狀態（優先序最高，overall 50、elements 全 60），§C 新增結構性 finding `SHA_DIFF_INPUT`** — 回應「Git diff 格式貼上未被處理」。刻意差異：貼上 diff 不再被判 `混沌`／25 分，而是得到外殼可據以行動的結構化結果與一條說明該做什麼的建議。只偵測、不修復。
21. **A.0.10 `minified` 判定改為三選一：中位行長 > 200、`hugeLines >= 2` 且佔比 >= 20%、或 `codeLines <= 3` 且 `maxLineLength > 1000`。單一長行不再構成條件** — 回應「`minified` 啟發式會誤傷含單一長字面量的正常檔案」。刻意差異：內嵌一條長 regex／SVG path／SQL／JSON 的正常檔案不再被切到 `pseudoLines` 分母。
22. **新增 A.0.0 語言偵測與輸入形態：副檔名優先 → fence 標籤 → 內容啟發式 signal 表（凍結、行錨定正則、加權）→ 預設 `typescript`；定義 JSX 升級、`langConfidence` 四級、ambiguity 時的外殼行為、使用者覆寫必須整份重跑、非 UTF-8 的 `TextDecoder` 非致命解碼** — 回應「語言偵測演算法與非 UTF-8 解碼策略在 SPEC 中完全未定義」（§4 資料流圖畫了方框但無定義）。
23. **新增 A.0.16 `TEST_CONTEXT` 共用祖先述詞（四語言各自定義）** — 支撐第 4 與第 10 條，避免兩處各寫一份定義而漂移。
24. **新增 F.15（grammar 對照）與 F.16（本次新增之集合與排序的全序 comparator：關注點群組鍵、`largestConcernGroup`、候選堆疊、連通分量代表、語言偵測 argmax、證據訊號取 max）** — 維持 §F「任何新集合或排序都必須有明確全序 comparator」的規則不被本次修訂破壞。
25. **未變更的部分（明記）**：五行權重五組仍各自精確加總為 1.00（B.1 未動任何數字，僅改兩格 `fan_out` 的說明文字）；吉凶等級七階仍連續涵蓋 0..100 無縫無疊；`TABLE_CC` / `TABLE_FLEN` / `TABLE_FANOUT` 三張凍結查表的公式與內容未動；D.1 的 `0.55 / 0.30 / 0.15` 與 D.2 的 `min(40, ...)` 未動；引擎仍永不 throw，對任何輸入皆回傳完整 `Verdict`。

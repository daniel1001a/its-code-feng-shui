# CLAUDE.md — 專案憲法

> 新 session 從這裡開始。讀完這份 + `STATE.md` + `TASKS.yaml`，就能接手。

## 這是什麼

**Code Feng-Shui 代碼風水學** — 把 AST 靜態指標翻譯成風水羅盤與五行批命，
讓工程師願意主動分享自己的 code review 結果。

核心洞察：**玄學是糖衣，藥是真的 code review。**
每一條批語後面必須附一行具體可執行的重構建議，含行號範圍。
沒有藥的糖衣是笑話；有藥的糖衣是產品。

## 五條鐵則（違反即打回，不需討論）

| # | 鐵則 | 具體含義 |
|---|------|----------|
| **R1** | **分層** | 所有數值、等級、煞氣判定由確定性程式碼算出。LLM 只把 JSON 換句話說，不得產生任何未出現在輸入 JSON 中的事實。同一輸入永遠得到同一組分數。 |
| **R2** | **隱私** | 100% 瀏覽器端解析，程式碼永不上傳伺服器。這是首頁最大的一句話。任何違反此點的設計直接否決。 |
| **R3** | **韌性** | 斷網、LLM 失敗或超預算時，走本地模板文案輸出完整結果。不得報錯、不得空白。 |
| **R4** | **雙模式** | 「正經模式」切換：同一份數據改用標準工程術語輸出。 |
| **R5** | **效能** | 500KB 以內檔案，貼上到出結果 < 2 秒。解析跑在 Web Worker。 |

R1 的可執行檢查：`packages/engine` 不得 import 任何 DOM / React / 網路 API。
R2 的可執行檢查：CI 中 grep 確認 Worker 送出的 payload 型別不含原始碼欄位。

## 技術棧（已鎖定，不要重新提案）

- Vite + React 19 + TypeScript (strict)
- web-tree-sitter (WASM)，grammar 按語言 lazy load
- Vitest + Testing Library / Playwright（僅 1 條 e2e smoke）
- Cloudflare Pages 靜態部署 + 一支 Cloudflare Worker 代理 LLM（藏 key + rate limit）
- Tailwind 可用，但視覺必須自訂，不准看起來像 shadcn 預設

**不用**：Next.js、後端資料庫、使用者帳號、UI 元件庫。

## 專案結構（目標型態）

```
packages/engine/     純 TypeScript 評分引擎。零 DOM、零 React、零網路。
                     ← 未來 CLI / GitHub Action / VS Code 三個殼直接吃這包
src/                 React 應用殼
  worker/            tree-sitter 解析 Worker
  components/        羅盤、雷達圖、煞氣卡、分享卡
  copy/              本地模板文案（zh-Hant / en，玄學 / 正經 四組）
worker/              Cloudflare Worker（LLM 代理）
fixtures/            4 語言 × 2 真實樣本
docs/                ARCHITECTURE.md / BRAND.md
```

## 指令

```bash
npm run dev        # Vite dev server
npm test           # Vitest
npm run test:e2e   # Playwright smoke
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm run build      # 產出 + bundle size 預算檢查
```

CI 四關：lint / typecheck / test / build。四關全綠才算數。

## 風格

- Conventional Commits。一個 PR < 400 行。
- 引擎層全是純函數，輸入輸出皆為 plain object。
- 文案語氣見 `docs/BRAND.md`。冷面笑匠，不是諧星。禁止 emoji 濫用、驚嘆號濫用、
  「讓我們一起…」句型。
- 視覺見 `docs/BRAND.md`。全站唯一的大膽之處是羅盤，其餘一律安靜克制。

## 大腦檔案

| 檔案 | 用途 |
|------|------|
| `CLAUDE.md` | 本檔。憲法。 |
| `SPEC.md` | 規格。變更需 PO 批准並在 DECISIONS.md 留紀錄。 |
| `STATE.md` | 目前 Phase、進度、已知問題、下一步、成本摘要。 |
| `DECISIONS.md` | 每個非顯而易見決策的 5 行 ADR。 |
| `TASKS.yaml` | 任務 DAG。 |
| `docs/ARCHITECTURE.md` | 給面試官看的。要有圖。 |
| `docs/BRAND.md` | 語氣、色票、字體、素材規格。 |

## 團隊分派規則

**Tech Lead 是大腦（Opus 5），不是手。** 大腦的產能花在拆解、審核、整合與判斷上，
不花在打字上。預設答案是「派給 worker」，自己動手需要理由。

### 我只做這五件事（不外包）

1. **拆解** — 把需求切成有 DoD、有禁止事項、輸入 ≤ 5 檔的 task
2. **寫 task 規格** — worker 的產出品質等於我給的規格品質，這是最高槓桿的一步
3. **審核與整合** — 接收 worker 產出、驗、改、合。Gate 的最終判斷在我
4. **決策與 ADR** — 架構岔路、取捨、以及推翻 worker 的設計
5. **對 PO 回報** — 包含反駁 PO

### 其餘一律外包

| 等級 | 誰做 | 適用 |
|------|------|------|
| **L0** | grunt / Haiku 4.5 / low | boilerplate、型別、測試骨架、文案搬運、README 表格、fixtures |
| **L1** | builder / Sonnet 5 / medium | 規格清楚、1–3 檔案的標準實作 |
| **L2** | **我寫規格 → builder 實作 → 我審核**（不是我自己寫） | 跨層整合、核心演算法、視覺調校。難的是規格，不是打字 |
| **L3** | architect / Opus 5 / high | 架構岔路、資料模型、評分公式。全案預期 ≤ 3 次 |
| — | critic / Sonnet 5 / high | 每 Phase 結束全量挑戰，有權打回。不改程式碼 |
| — | inspector / Haiku 4.5 / low | 對 DoD 逐條打勾、跑測試、列缺件。不改程式碼 |

判不出等級 → 當 L2 處理（我寫規格、worker 實作），**不是**自己動手。

### 硬規則

- 同時最多 3 個並行 subagent，且不得修改同一檔案。
- 每個 task 的 prompt 必須含：目標／輸入檔案清單／輸出檔案清單／DoD（可驗證）／
  禁止事項。**缺一項就是我沒拆好，退回重寫，不要送出去。**
- 一個 task 的輸入檔案超過 5 個 → task 切太粗，退回重切。
- 同一 task 失敗 2 次自動升一級；升到我手上還失敗 2 次 → 停下來問 PO
  （那通常代表規格有問題，不是模型不夠強）。
- 我親手改 worker 產出的程式碼超過 30% → 代表規格沒寫好，
  下次同類 task 先修規格再派。這條要在 STATE.md 記錄。
- **每個 Phase 結束一定要跑 critic + inspector**，不得因為「我自己看過了」而跳過。

## 流程

六個 Phase，每個 Phase 結束：更新 STATE.md → inspector 驗收 → critic 挑戰 →
回報 PO → **等 approved 才進下一階段**。Gate 條件見 `SPEC.md` §12。

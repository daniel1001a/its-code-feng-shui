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

L0→grunt (Haiku 4.5/low)、L1→builder (Sonnet 5/medium)、L2→Tech Lead 自己、
L3→architect (Opus 5/high)。判不出來就當 L2 自己做。
同時最多 3 個並行 subagent，且不得修改同一檔案。
同一 task 失敗 2 次自動升一級；升到 Tech Lead 還失敗 2 次 → 停下來問 PO
（那通常代表規格有問題，不是模型不夠強）。

## 流程

六個 Phase，每個 Phase 結束：更新 STATE.md → inspector 驗收 → critic 挑戰 →
回報 PO → **等 approved 才進下一階段**。Gate 條件見 `SPEC.md` §12。

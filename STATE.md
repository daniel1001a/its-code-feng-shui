# STATE.md

> 每次 session 開始先讀這份 + `TASKS.yaml`，再決定要做什麼。

**最後更新**：2026-07-30
**目前 Phase**：**P1 骨架 — Gate 已過（Tech Lead 判定，見 `.scratch/p1-gate-final.md`），等 PO 批准進 P2**
**分支**：`claude/code-feng-shui-kickoff-kokju3`（本地 13 個 commit，push 被 403 擋住，見下方【阻斷】）

---

## 已完成

### Phase 0（規格）— 全數完成，PO 尚未明確說「批准」但已指示繼續

見前次更新；`SPEC.md`／`docs/BRAND.md`／`CLAUDE.md`／`DECISIONS.md`／`TASKS.yaml` 皆已通過
inspector（33/33）與 critic（30 條發現，13 項進 SPEC、9 項進 TASKS、5 項進 BRAND）。

### Phase 1（骨架）— 全數完成，Gate 已過

| Task | 產出 | 備註 |
|------|------|------|
| P1-T01 | Vite+React19+TS strict npm workspaces | tsc/dev/install 皆獨立複驗通過 |
| P1-T02 | ESLint 邊界規則 | 初版 + critic 後補強（globalThis/動態 import/Node builtin 三類繞路） |
| P1-T03 | Vitest+Playwright+coverage | 初版 + critic 後接通 85% 門檻（ADR-012 自動到期豁免） |
| P1-T04 | CI 四關 + bundle 預算 | 初版 + critic 後改遞迴掃描、Node 版本對齊 |
| P1-T05 | fixtures 8 檔 | 初版 + 兩輪複驗修正共 4 處行號/深度誤差 |
| P1-T06 | 失敗的 e2e | 路徑修正為 `e2e/`（跟隨實際 playwright.config.ts），data-testid 契約已寫入 P3-T09 |
| P1-T07 | 信任檔案 | LICENSE/SECURITY/CONTRIBUTING/CODE_OF_CONDUCT，無編造聯絡資訊 |
| P1-G | Gate 判定 | inspector 17/17 PASS；critic 20 條發現、3 阻斷已修復並複驗；Tech Lead 最終判定 PASS（附兩項誠實揭露） |

## 進行中

無。P1 已收工，等 PO 批准進 P2。

## 待辦（批准後）

P2（引擎，確定性層）第一個任務 `P2-T01` 目前被 `P1-T08` 擋住——`P1-T08` 要求 PO 對
`LlmPayload.sha[].id` 是否送出識別字（SPEC §14.1）拍板。這是 P2 唯一的硬阻塞。

---

## 已知問題 / 待 PO 拍板

| # | 問題 | 狀態 |
|---|------|------|
| **A** | **push 403** — git proxy 與 GitHub App API 兩條路徑皆拒絕寫入（已測試空 repo 與已有內容兩種狀態，結果相同） | **阻斷。** 已交付 git bundle（含 13 個 commit）供人工於本機推送；需 PO 開 GitHub App 權限才能讓本 session 自動推 |
| **Q1** | `LlmPayload.sha[].id` 是否送出識別字 | **阻斷 P2。** `P1-T08` 已把門關上 |
| Q2–Q8 | 色票擴充／網域／LLM 供應商／grammar 託管／README 雙截圖／大腦檔案公開範圍／冷啟動效能目標 | 詳見前次回報，皆不阻塞 P1→P2，可邊做邊定 |

### 技術債（不阻斷，記錄供之後處理）

- ESLint 邊界規則仍有 ESLint 靜態分析原理上做不到的殘留繞路（字串拼接動態求值、中介變數別名引用、`Function` 建構函式繞過 import/global 限制）。這類需要「執行環境本身就不提供該能力」才能根本解決——長期解法是 Worker 沙箱本身的能力隔離，不是加更多 lint 規則。P3-T01（Worker 實作）開工時應重新檢視。
- `SECURITY.md` 語氣偏通用範本，與專案其餘文件（CLAUDE.md/SPEC.md 的具體量化風格）不一致，下次修訂可補上 R2 隱私承諾與 Worker 代理只轉發 JSON 分數的具體細節。
- CI 四個 job 互相獨立無 `needs:` 依賴，lint/typecheck 失敗時 test/build 仍會排程執行，浪費 runner 分鐘數。非阻斷，留給 P4/P5 CI 優化。
- e2e smoke 目前只驗證吉凶等級文字落在合法七選一集合，不驗證「已知輸入應得已知等級」。P3/P4 應補一條這樣的斷言，否則假實作也能讓它變綠。
- **「CI 四關全過」這條 Gate 條件從未在真正的 GitHub Actions runner 上跑過**——這個 session 因 push 403 無法觸發真實 CI run，目前的驗證全部基於本地指令執行（含一次乾淨 `rm -rf node_modules && npm ci` 驗證）。PO 用 git bundle 推上去之後，**第一次真實 CI run 的結果應該回頭核對**，不能假設本地綠燈與 GitHub Actions 行為完全等價。
- 五行權重表（30 個權重）與 `SHA_SPRAWL_IMPORT` 門檻（14/24）仍是推理所得，未經真實樣本驗證——P2 引擎完成後應用 8 個 fixtures 反推驗證，該調就調並記入 DECISIONS.md。

---

## 成本摘要

| Phase | 角色 | 次數 | 規模 |
|-------|------|------|------|
| P0 | architect (opus-5/high) | 2 | 74k + 187k tokens |
| P0 | critic (sonnet-5/high) | 1 | 144k tokens，30 條發現 |
| P0 | inspector (haiku-4.5/low) | 1 | 94k tokens，33 項檢核 |
| P0 | builder (sonnet-5/medium) | 2 | 81k + 79k tokens |
| **P1** | builder (sonnet-5/medium) | 7 | 骨架/lint/測試框架/CI 各一次，critic 後修復輪 2 次（ESLint 補強、coverage+CI），約 35k–48k tokens/次 |
| **P1** | grunt (haiku-4.5/low) | 4 | fixtures、失敗的 e2e、信任檔案、README 行號修正，約 30k–92k tokens/次 |
| **P1** | inspector (haiku-4.5/low) | 1 | 41k tokens，17 項檢核，全數 PASS |
| **P1** | critic (sonnet-5/high) | 1 | 77k tokens，20 條發現，3 條標阻斷 |
| tech-lead | — | — | P0：6 份文件撰寫＋審核整合；P1：任務拆解、13 份 task 規格、每輪產出獨立複驗（含 3 次抓到 worker 回報與實測不符）、ADR-012、Gate 最終判定、P1-G 誠實揭露撰寫 |

**P1 合計**：13 個 subagent 呼叫，約 600k tokens。

### 分派紀律追蹤（ADR-010 護欄）

| 項目 | 數值 |
|------|------|
| Tech Lead 親手修改 worker 產出的比例 | < 2%（fixtures README 兩處行號修正、SPEC.md 一處引用筆誤） |
| 規格失敗次數（改動 > 30%） | 0 |
| task 失敗需升級的次數 | 0 |
| 獨立複驗抓到 worker 回報與實測不符的次數 | 3（rust BOOL_TANGLE 行號、TS/rust fixtures 行號深度、以及 critic 自己抽查也抓到同類問題） |

**驗收原則持續**：worker 宣稱的「數字型結論」一律獨立複算/重跑後才收，這條紀律在 P1 抓到了
真實問題（fixtures 行號兩輪都有錯，且錯誤模式一致——機械可數的欄位準、需跨行累加的欄位是估計值）。

---

## 決策紀錄索引

`DECISIONS.md`：001 分層 ／ 002 引擎獨立 ／ 003 tree-sitter ／ 004 只做深色 ／
005 色階擴充 ／ 006 分享卡端側渲染 ／ 007 文案快取鍵 ／ 008 純 TS SHA-256（已修訂）／
009 findings 全量回傳 UI 取 3 ／ 010 Tech Lead 不親手寫實作 ／ 011 效能預算拆冷熱 ／
012 coverage 門檻自動到期豁免

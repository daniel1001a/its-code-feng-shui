# STATE.md

> 每次 session 開始先讀這份 + `TASKS.yaml`，再決定要做什麼。

**最後更新**：2026-07-29
**目前 Phase**：**P0 規格 — 已完成，等 PO 批准**
**分支**：`claude/code-feng-shui-kickoff-kokju3`

---

## 已完成（Phase 0 全數）

| Task | 產出 | 重點 |
|------|------|------|
| P0-T01 | `SPEC.md` §5–§9B | architect (opus-5/high) 產出評分模型：10 指標（含四語言 node kind）、五行權重表、16 條煞氣、吉凶七階、引擎資料模型、14 條確定性守則 |
| P0-T02 | `SPEC.md` §1–§4、§10–§14 | 定位、範圍、ASCII 資料流圖、分享卡規格、7 組被否決的替代方案、9 條風險、Gate 條件、Tech Lead 審核註記 |
| P0-T03 | `docs/BRAND.md` | 色票（含 WCAG 對比實測）、字體、羅盤三段定盤動態、兩張 wireframe、5 條範例批語 |
| P0-T04 | `CLAUDE.md` `DECISIONS.md` `TASKS.yaml` `STATE.md` `.gitignore` | 憲法、ADR-001~009、六 Phase 43-task DAG |

## 進行中

無。**等 PO 批准 Phase 0。**

## 待辦（批准後的執行順序）

1. `P1-T01` 骨架（builder）— 阻塞其餘所有 P1 任務
2. 骨架完成後三路並行（不同檔案，符合並行規則）：
   `P1-T02` lint／`P1-T03` 測試框架／`P1-T07` 信任檔案
3. `P1-T05` fixtures（grunt，可即刻與 1 並行，只依賴 SPEC）
4. `P1-T04` CI → `P1-T06` 失敗的 e2e → `P1-G` Gate

---

## 已知問題 / 待確認

| # | 問題 | 狀態 |
|---|------|------|
| 1 | `LlmPayload.sha[].id` 會把使用者的識別字送出瀏覽器，踩在 R2 字面邊緣 | **需 PO 拍板**（SPEC §14.1，建議移除 `id`） |
| 2 | 引擎的 `fingerprint` 不能用 `crypto.subtle` | 已決：純 TS SHA-256（ADR-008） |
| 3 | 最壞情況 80 筆 finding vs 範圍定義的「3 條化解之法」 | 已決：引擎全量、UI 前 3（ADR-009） |
| 4 | 硃砂紅／青瓷未達 WCAG AA 內文對比 | 已決：新增 `*-lit` 色階（ADR-005），需 PO 確認可接受 |
| 5 | 網域未定（暫用 `codefengshui.dev`） | 需 PO 拍板，影響分享卡浮水印與 OG meta |
| 6 | LLM 供應商與預算上限未定 | 需 PO 拍板，影響 P3-T07 的 rate limit 參數 |
| 7 | grammar WASM 的託管方式（自託管 vs unpkg）未定 | 影響 R2 的完整性論述與離線能力，P3-T01 開工前需決定 |

---

## 成本摘要

| Phase | 角色 | 呼叫次數 | 規模 |
|-------|------|----------|------|
| **P0** | architect (opus-5 / high) | 1 | 74k tokens，11 次工具呼叫，~11.5 分鐘。單一輸出檔 838 行 |
| **P0** | tech-lead | — | 直接撰寫 6 份文件 + 審核整合，無額外 subagent 開銷 |
| **P0** | builder / grunt / critic / inspector | 0 | Phase 0 不需要 |

**紀律備註**：Phase 0 刻意只開 1 個 subagent，且只給它槓桿最高的一段（評分模型）。
其餘五份文件的上下文已完整存在於本 session，再開 agent 只會冷啟動重推導，
是這個方案上最貴的一條路。architect 與 tech-lead 並行執行，無等待浪費。

**下個 Phase 預估**：P1 約 4 次 builder + 3 次 grunt + 1 次 inspector + 1 次 critic。

---

## 決策紀錄索引

`DECISIONS.md`：ADR-001 分層 ／ 002 引擎獨立 ／ 003 tree-sitter ／ 004 只做深色 ／
005 色階擴充 ／ 006 分享卡端側渲染 ／ 007 文案快取鍵 ／ 008 純 TS SHA-256 ／
009 findings 全量回傳 UI 取 3

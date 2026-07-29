# STATE.md

> 每次 session 開始先讀這份 + `TASKS.yaml`，再決定要做什麼。

**最後更新**：2026-07-29
**目前 Phase**：**P0 規格 — 已完成並通過 inspector / critic，等 PO 批准**
**分支**：`claude/code-feng-shui-kickoff-kokju3`（5 個 commit 待推，push 被 403 擋住）

---

## 已完成（Phase 0 全數）

| Task | 產出 | 重點 |
|------|------|------|
| P0-T01 | `SPEC.md` §5–§9B | architect 產出評分模型；critic 後由 architect 二度修訂（+645 −59 行） |
| P0-T02 | `SPEC.md` §1–§4、§10–§15 | 定位、範圍、資料流圖、分享卡規格、被否決方案、風險、Gate、審核註記、修訂紀錄 |
| P0-T03 | `docs/BRAND.md` | 色票（對比全實測）、字體、羅盤動態、wireframe、批語；critic 後補 §2.2.1 / §2.2.2 / §4.4 / §5.3 / §5.4 |
| P0-T04 | `CLAUDE.md` `DECISIONS.md` `TASKS.yaml` `STATE.md` | 憲法、ADR-001~011、48-task DAG |
| P0-G | `.scratch/p0-inspect.md`、`.scratch/p0-critic.md` | inspector 33/33 PASS；critic 30 條，全數處置 |

## 進行中

無。**等 PO 批准 Phase 0。**

## 待辦（批准後）

P1 相依波次（已算過，剛好卡滿 3 並行上限）：

```
wave 1  P1-T01 骨架 (builder)   ‖ P1-T05 fixtures (grunt)
wave 2  P1-T02 lint (builder)   ‖ P1-T03 測試框架 (builder) ‖ P1-T07 信任檔案 (grunt)
wave 3  P1-T04 CI (builder)     ‖ P1-T06 失敗的 e2e (grunt)
wave 4  P1-G Gate (inspector + critic)
wave 5  P1-T08 PO 拍板 §14.1 ← P2 全部 10 個任務皆被此任務阻擋（已驗證無旁路）
```

---

## 已知問題 / 待 PO 拍板

| # | 問題 | 狀態 |
|---|------|------|
| **A** | **push 403** — git proxy 與 GitHub MCP 皆拒絕寫入 | **阻斷。** 需 PO 在 GitHub App 開寫入權 |
| **Q1** | `LlmPayload.sha[].id` 是否送出識別字 | **阻斷 P2。** `P1-T08` 已把門關上 |
| Q2 | 色票擴充為 9 token（ADR-005） | 建議接受 |
| Q3 | 網域（暫用 `codefengshui.dev`） | 影響分享卡浮水印與 OG meta |
| Q4 | LLM 供應商與月預算上限 | 影響 P3-T07 rate limit 參數 |
| Q5 | grammar WASM 自託管 vs CDN | 建議自託管；影響 R2 敘事完整性 |
| Q6 | README 是否並列玄學／正經兩張截圖 | 建議要 |
| Q7 | 大腦檔案是否進公開 repo | 建議公開並寫進技術文章 |
| Q8 | 冷啟動效能目標（已暫訂 Slow 4G < 5s，ADR-011） | 建議確認 |

### 未解但已排程的技術債

- 五行權重表 30 個權重目前全為推理所得，**未經真實樣本驗證**。P1-T05 的 8 個
  fixtures 到位後必須反推驗證，該調就調並在 DECISIONS.md 留紀錄。
  （critic 指出權重論證過於工整；正解是去驗，不是在文件裡假裝猶豫。）
- `SHA_SPRAWL_IMPORT` 門檻因 `fan_out` 單位改變而重新校準為 14/24，
  同樣需要 fixtures 驗證。

---

## 成本摘要

| Phase | 角色 | 次數 | 規模 |
|-------|------|------|------|
| P0 | architect (opus-5/high) | 2 | 74k + 187k tokens。第二次為 critic 後修訂 13 項缺陷 |
| P0 | critic (sonnet-5/high) | 1 | 144k tokens，30 條發現 |
| P0 | inspector (haiku-4.5/low) | 1 | 94k tokens，33 項檢核 |
| P0 | builder (sonnet-5/medium) | 2 | 81k + 79k tokens（TASKS.yaml DoD 收緊、BRAND.md 無障礙） |
| P0 | tech-lead | — | 拆解、寫 6 份 task 規格、審核整合、11 則 ADR、對 PO 回報 |

**合計 7 個 subagent，約 659k tokens。**

### 分派紀律追蹤（ADR-010 護欄）

| 項目 | 數值 |
|------|------|
| Tech Lead 親手修改 worker 產出的比例 | **< 1%**（SPEC.md 一處交叉引用筆誤 `D.7` → `D.3.1`） |
| 規格失敗次數（改動 > 30%） | 0 |
| task 失敗需升級的次數 | 0 |

**驗收原則**：worker 宣稱的「數字型結論」一律獨立複算後才收。本 Phase 複算了
BRAND.md 的 14 個 WCAG 對比值（全數相符）、五行 5 組權重和、吉凶 7 階邊界、
48 個 task 的欄位完整性與相依圖、60 個 §A–§F 交叉引用。**複算不計入上述修改比例**，
因為那是審核成本不是規格失敗。

---

## 決策紀錄索引

`DECISIONS.md`：001 分層 ／ 002 引擎獨立 ／ 003 tree-sitter ／ 004 只做深色 ／
005 色階擴充 ／ 006 分享卡端側渲染 ／ 007 文案快取鍵 ／ 008 純 TS SHA-256（已修訂）／
009 findings 全量回傳 UI 取 3 ／ 010 Tech Lead 不親手寫實作 ／ 011 效能預算拆冷熱

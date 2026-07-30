import { test, expect } from "@playwright/test";

/**
 * 完整使用者路徑 E2E Smoke Test
 *
 * 使用者流程：
 * 1. 訪問首頁
 * 2. 在程式碼輸入區貼上一段 JavaScript 程式碼
 * 3. 點擊「起卦」按鈕提交
 * 4. 頁面顯示吉凶等級結果（大吉、中吉、小吉、平、小凶、凶、大凶其中之一）
 *
 * 當前狀態：此功能尚未實作，測試應執行失敗（因為 UI 元素不存在）。
 * 這是刻意的「紅燈」測試，待 P3 功能完成時將變綠。
 */
test("complete user flow: paste code → submit → see divination grade", async ({
  page,
}) => {
  // 步驟 1：前往首頁
  await page.goto("/");

  // 步驟 2：找到程式碼輸入區並貼上範例程式碼
  const codeInput = page.locator('[data-testid="code-input"]');
  await expect(codeInput).toBeVisible();

  const sampleCode = `function hello() {
  console.log("Hello, 風水");
  return 42;
}`;

  await codeInput.fill(sampleCode);

  // 步驟 3：點擊「起卦」按鈕
  const submitButton = page.locator('button:has-text("起卦")');
  await expect(submitButton).toBeVisible();
  await submitButton.click();

  // 步驟 4：等待並驗證吉凶等級結果出現
  // 期望畫面上出現以下吉凶等級之一
  const verdictGrade = page.locator('[data-testid="verdict-grade"]');

  await expect(verdictGrade).toBeVisible();

  // 獲取結果文字，確保它是有效的吉凶等級
  const gradeText = await verdictGrade.textContent();
  const validGrades = ["大吉", "中吉", "小吉", "平", "小凶", "凶", "大凶"];

  expect(validGrades).toContain(gradeText?.trim());
});

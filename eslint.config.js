// ESLint flat config — 專案憲法 R1 的可執行護欄。
//
// `packages/engine/**` 是未來要被 CLI / GitHub Action / VS Code 三個殼共用的
// 純 TypeScript 評分引擎（ADR-002）。這裡對它套用比 app shell 更嚴格的規則子集：
// 禁止 import React / react-dom，禁止觸碰 DOM 全域（document/window/...），
// 禁止網路 API（fetch/XMLHttpRequest/...）。
//
// app shell（`src/**`）不受這些限制 —— 那裡本來就該用 React 與 DOM。

import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import eslintConfigPrettier from "eslint-config-prettier";
import globals from "globals";

// packages/engine 禁止使用的全域（DOM / BOM / 網路 API）。
// 這些名稱在 tsconfig 的 lib（只有 ES2022，不含 DOM）之下本來就不該存在型別，
// 但 lint 規則能在編輯器裡「當下」標紅，比 tsc 編譯期才發現更快、更直覺。
const engineRestrictedGlobals = [
  "document",
  "window",
  "navigator",
  "localStorage",
  "sessionStorage",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "alert",
  "confirm",
  "prompt",
  "location",
  "history",
].map((name) => ({
  name,
  message:
    `packages/engine 是零 DOM、零 React、零網路的純 TypeScript 評分引擎（ADR-002）。` +
    `禁止使用全域 \`${name}\`。`,
}));

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/node_modules/**",
      "**/*.config.js",
      "**/*.config.ts",
      // fixtures 是 4 語言 × 2 樣本的評測資料（含刻意寫壞的 pathological 樣本），
      // 不屬於任何 tsconfig project，也不受本專案的程式碼風格規範約束。
      "fixtures/**",
    ],
  },

  // 基礎規則：全站通用（app shell + engine）
  js.configs.recommended,
  ...tseslint.configs.recommended,
  eslintConfigPrettier,

  {
    // 只對實際被某個 tsconfig `include` 涵蓋的目錄開啟 type-aware linting，
    // 避免 typescript-eslint 的 project service 對不屬於任何 tsconfig project
    // 的散落 .ts 檔（例如未來的工具腳本）丟出 parsing error。
    files: ["src/**/*.{ts,tsx}", "packages/engine/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // R1 的一部分：型別要盡量誠實。禁止關閉此規則。
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      // 即使沒有 type-aware linting，仍保留這條規則的開啟狀態。
      "@typescript-eslint/no-explicit-any": "error",
    },
  },

  // app shell：允許 React / DOM
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },

  // packages/engine：R1 架構護欄 —— 零 DOM、零 React、零網路
  {
    files: ["packages/engine/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": ["error", ...engineRestrictedGlobals],
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              message:
                "packages/engine 不得 import React（ADR-002：零 DOM、零 React、零網路）。",
            },
            {
              name: "react-dom",
              message:
                "packages/engine 不得 import react-dom（ADR-002：零 DOM、零 React、零網路）。",
            },
            {
              name: "react-dom/client",
              message:
                "packages/engine 不得 import react-dom（ADR-002：零 DOM、零 React、零網路）。",
            },
          ],
          patterns: [
            {
              group: [
                "fs",
                "node:fs",
                "fs/*",
                "node:fs/*",
                "fs/promises",
                "node:fs/promises",
                "path",
                "node:path",
                "path/*",
                "node:path/*",
                "os",
                "node:os",
                "child_process",
                "node:child_process",
                "net",
                "node:net",
                "http",
                "node:http",
                "https",
                "node:https",
              ],
              message:
                "packages/engine 是零 DOM、零 React、零網路的純 TypeScript 評分引擎（ADR-002），不得 import Node.js-only 模組（fs/path/os/child_process/net/http/https）。",
            },
          ],
        },
      ],
      // no-restricted-globals 只攔裸識別字，`globalThis.document` 這種屬性存取
      // 完全不受它約束；no-restricted-imports 的 paths/patterns 也只掃靜態
      // ImportDeclaration，不掃 import() 表達式。這裡用 no-restricted-syntax
      // 搭配 AST selector 補上這兩個繞路（ADR-002）。
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[property.name=/^(document|window|navigator|fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket|alert|confirm|prompt|location|history)$/]:matches([object.name='globalThis'], [object.type='TSAsExpression'][object.expression.name='globalThis'], [object.type='TSNonNullExpression'][object.expression.name='globalThis'], [object.type='TSNonNullExpression'][object.expression.type='TSAsExpression'][object.expression.expression.name='globalThis'])",
          message:
            "packages/engine 是零 DOM、零 React、零網路的純 TypeScript 評分引擎（ADR-002）。禁止透過 `globalThis.xxx`（含型別斷言包裹）繞路存取 DOM/BOM/網路全域。",
        },
        {
          selector:
            "MemberExpression[computed=true][property.value=/^(document|window|navigator|fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket|alert|confirm|prompt|location|history)$/]:matches([object.name='globalThis'], [object.type='TSAsExpression'][object.expression.name='globalThis'], [object.type='TSNonNullExpression'][object.expression.name='globalThis'])",
          message:
            "packages/engine 是零 DOM、零 React、零網路的純 TypeScript 評分引擎（ADR-002）。禁止透過 `globalThis[\"xxx\"]`（含型別斷言包裹）繞路存取 DOM/BOM/網路全域。",
        },
        {
          selector:
            "ImportExpression[source.value=/^(react|react-dom|fs|node:fs|path|node:path|os|node:os|child_process|node:child_process|net|node:net|http|node:http|https|node:https)(\\/.*)?$/]",
          message:
            "packages/engine 是零 DOM、零 React、零網路的純 TypeScript 評分引擎（ADR-002）。禁止動態 import() React 或 Node.js-only 模組。",
        },
      ],
    },
  },
);

import js from "@eslint/js";
import tseslint from "typescript-eslint";

const globals = {
  process: "readonly",
  Buffer: "readonly",
  URL: "readonly",
  URLSearchParams: "readonly",
  Headers: "readonly",
  Request: "readonly",
  Response: "readonly",
  fetch: "readonly",
  AbortSignal: "readonly",
  console: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  structuredClone: "readonly",
};

export default [
  { ignores: ["dist/**", "website/dist/**", "node_modules/**", ".generated/**"] },
  ...tseslint.configs.recommended,
  {
    files: ["scripts/**/*.mjs", "tests/**/*.mjs"],
    ...js.configs.recommended,
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals,
    },
    rules: {
      "no-unused-vars": ["error", { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }],
      "no-constant-binary-expression": "error"
    }
  },
  {
    files: ["scripts/**/*.ts", "tests/**/*.ts", "website/src/lib/**/*.ts"],
    languageOptions: { globals },
    rules: {
      "no-undef": "off",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_", "varsIgnorePattern": "^_" }],
      "@typescript-eslint/no-explicit-any": "off",
      "no-constant-binary-expression": "error"
    }
  }
];

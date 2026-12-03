import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["eslint.config.mjs", "node_modules/**"] },
  {
    ignores: ["node_modules/**", "eslint.config.mjs"],
  },
  js.configs.recommended,
  {
    files: ["index.js", "src/**/*.js", "tests/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        ...globals.node,
      },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["frontend/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        bootstrap: "readonly",
      },
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
];
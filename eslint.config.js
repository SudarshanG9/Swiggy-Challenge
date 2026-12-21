import parser from "@typescript-eslint/parser";
import ts from "@typescript-eslint/eslint-plugin";
import a11y from "eslint-plugin-jsx-a11y";
export default [
  { ignores: ["dist/**", "node_modules/**"] },
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: { "@typescript-eslint": ts, "jsx-a11y": a11y },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      ...a11y.configs.recommended.rules,
    },
  },
];

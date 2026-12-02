import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import eslintComments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import promise from "eslint-plugin-promise";
import tseslint from "typescript-eslint";

// The size and structure rules are docs/standards.md section 5, "Size, state and structure" (ADR 0017).
const reExportRule =
  "No re-exports (docs/standards.md section 5): import from the file that defines the thing, and rename it there if it needs another name.";

// `export { a as b }` renames at the export, and `import { a } …; export { a };` passes an import on.
// ESLint selectors can't compare two names or see where a name comes from, so this one check is code.
const noReExport = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    ExportSpecifier(node) {
      if (node.parent.source) return; // `export { a } from` is caught by no-restricted-syntax.
      const renamed = node.local.name !== node.exported.name;
      const variable = context.sourceCode.getScope(node).set.get(node.local.name);
      const imported = variable?.defs[0]?.type === "ImportBinding";
      if (renamed || imported) context.report({ node, message: reExportRule });
    },
  }),
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Strict, type-aware TypeScript rules (docs/standards.md section 2, ADR 0017).
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
  })),
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": "allow-with-description" }],
      // node:test runs and awaits its own test() and describe() calls; nothing is left floating.
      "@typescript-eslint/no-floating-promises": [
        "error",
        { allowForKnownSafeCalls: [{ from: "package", package: "node:test", name: ["test", "describe", "it", "suite"] }] },
      ],
      // `onClick={() => setOpen(true)}` returns nothing anyone reads.
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      // A number in a template string is always readable text.
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },
  // async/await with try / catch / finally, never .then(), .catch() or .finally() (docs/standards.md section 1).
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    plugins: { promise },
    rules: { "promise/prefer-await-to-then": ["error", { strict: true }] },
  },
  // Every disable names its rule and says why, and a disable that no longer does anything fails.
  eslintComments.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: { "@eslint-community/eslint-comments/require-description": "error" },
  },
  {
    files: ["src/**/*.ts"],
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["src/components/**/*.tsx", "src/app/**/*.tsx"],
    rules: {
      "max-lines": ["error", { max: 200, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: {
      "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    plugins: { standards: { rules: { "no-re-export": noReExport } } },
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "ExportAllDeclaration", message: reExportRule },
        { selector: "ExportNamedDeclaration[source]", message: reExportRule },
      ],
      "standards/no-re-export": "error",
      // React Compiler rules (eslint-plugin-react-hooks 7), kept as errors whatever eslint-config-next defaults to.
      "react-hooks/set-state-in-effect": "error",
      "react-hooks/set-state-in-render": "error",
      "react-hooks/refs": "error",
      "react-hooks/purity": "error",
      "react-hooks/immutability": "error",
      "react-hooks/static-components": "error",
    },
  },
  {
    // Data files: long by nature, exempt from the size limit (docs/standards.md section 5).
    files: ["src/i18n/strings.ts", "src/server/schema.ts", "src/packs/schema.ts"],
    rules: { "max-lines": "off" },
  },
  // Grandfather list: over a size limit before the rule existed. Shrink only; remove a file once it fits. Never add one.
  {
    // Files over the file limit.
    files: [
      "src/components/AccountCorner.tsx",
      "src/components/LearnScreen.tsx",
      "src/components/VersusArea.tsx",
      "src/components/VersusScreen.tsx",
      "src/components/WordbookScreen.tsx",
    ],
    rules: { "max-lines": "off" },
  },
  {
    // Files with a component function over the function limit.
    files: [
      "src/app/privacy/page.tsx",
      "src/components/AccountCorner.tsx",
      "src/components/FeedbackBand.tsx",
      "src/components/LearnScreen.tsx",
      "src/components/MinigameCards.tsx",
      "src/components/MinigameSettings.tsx",
      "src/components/PromptBoard.tsx",
      "src/components/VersusArea.tsx",
      "src/components/VersusScreen.tsx",
      "src/components/WordbookScreen.tsx",
      "src/game/minigames/MatchingPairs.tsx",
    ],
    rules: { "max-lines-per-function": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;

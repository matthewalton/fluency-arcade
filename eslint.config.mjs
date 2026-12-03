import path from "node:path";

import eslintComments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import stylistic from "@stylistic/eslint-plugin";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";
import jsxA11y from "eslint-plugin-jsx-a11y";
import promise from "eslint-plugin-promise";
import simpleImportSort from "eslint-plugin-simple-import-sort";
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
      if (node.parent.source) {
        return;
      } // `export { a } from` is caught by no-restricted-syntax.

      const renamed = node.local.name !== node.exported.name;
      const variable = context.sourceCode
        .getScope(node)
        .set.get(node.local.name);
      const imported = variable?.defs[0]?.type === "ImportBinding";

      if (renamed || imported) {
        context.report({ node, message: reExportRule });
      }
    },
  }),
};

// The Next.js and React rules are docs/standards.md section 10.
const isClientFile = (sourceCode) =>
  sourceCode.ast.body.some((node) => node.directive === "use client");

// Hooks, stores and helpers become client code when a client file imports them; the directive
// belongs on the component that starts the client subtree.
const noClientDirective = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    Program(program) {
      for (const node of program.body) {
        if (node.directive === "use client") {
          context.report({
            node,
            message:
              'No "use client" in hooks, stores or helpers (docs/standards.md section 10): only the component that starts the client subtree is marked. A browser-only module imports "client-only".',
          });
        }
      }
    },
  }),
};

// `src/server/data/` reads the database on the server; a client file gets its data as props.
// A type-only import is erased at build time, so it is allowed.
const SERVER_DATA =
  path.join(import.meta.dirname, "src/server/data") + path.sep;
const noServerDataInClient = {
  meta: { type: "problem", schema: [] },
  create: (context) => {
    if (!isClientFile(context.sourceCode)) {
      return {};
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        const target = source.startsWith("@/")
          ? path.join(import.meta.dirname, "src", source.slice(2))
          : source.startsWith(".")
            ? path.resolve(path.dirname(context.filename), source)
            : null;
        const typeOnly =
          node.importKind === "type" ||
          (node.specifiers.length > 0 &&
            node.specifiers.every((spec) => spec.importKind === "type"));

        if (target?.startsWith(SERVER_DATA) && !typeOnly) {
          context.report({
            node,
            message:
              'A "use client" file never imports src/server/data/ (docs/standards.md section 10): read it in a server component and pass the result as props.',
          });
        }
      },
    };
  },
};

// Statements that get a blank line before and after them.
const BLOCKS = [
  "if",
  "for",
  "while",
  "do",
  "switch",
  "try",
  "multiline-block-like",
];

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
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-expect-error": "allow-with-description" },
      ],
      // node:test runs and awaits its own test() and describe() calls; nothing is left floating.
      "@typescript-eslint/no-floating-promises": [
        "error",
        {
          allowForKnownSafeCalls: [
            {
              from: "package",
              package: "node:test",
              name: ["test", "describe", "it", "suite"],
            },
          ],
        },
      ],
      // `onClick={() => setOpen(true)}` returns nothing anyone reads.
      "@typescript-eslint/no-confusing-void-expression": [
        "error",
        { ignoreArrowShorthand: true },
      ],
      // A number in a template string is always readable text.
      "@typescript-eslint/restrict-template-expressions": [
        "error",
        { allowNumber: true },
      ],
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
      "max-lines": [
        "error",
        { max: 300, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/components/**/*.tsx", "src/app/**/*.tsx"],
    rules: {
      "max-lines": [
        "error",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ["src/**/*.tsx"],
    rules: {
      "max-lines-per-function": [
        "error",
        { max: 80, skipBlankLines: true, skipComments: true, IIFEs: true },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    plugins: {
      standards: {
        rules: {
          "no-re-export": noReExport,
          "no-client-directive": noClientDirective,
          "no-server-data-in-client": noServerDataInClient,
        },
      },
    },
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "ExportAllDeclaration", message: reExportRule },
        { selector: "ExportNamedDeclaration[source]", message: reExportRule },
      ],
      "standards/no-re-export": "error",
      "standards/no-server-data-in-client": "error",
      // next/router is the Pages Router; the App Router navigates with next/navigation.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/router",
              message:
                "next/router is the Pages Router (docs/standards.md section 10): use next/navigation or Link.",
            },
          ],
        },
      ],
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
    files: [
      "src/i18n/strings.ts",
      "src/server/schema.ts",
      "src/packs/schema.ts",
    ],
    rules: { "max-lines": "off" },
  },
  // Grandfather list: over a size limit before the rule existed. Shrink only; remove a file once it fits. Never add one.
  {
    // Files over the file limit.
    files: [
      "src/components/AccountCorner.tsx",
      "src/components/VersusScreen.tsx",
    ],
    rules: { "max-lines": "off" },
  },
  {
    // Files with a component function over the function limit.
    files: [
      "src/components/AccountCorner.tsx",
      "src/components/FeedbackBand.tsx",
      "src/components/PromptBoard.tsx",
      "src/components/VersusScreen.tsx",
    ],
    rules: { "max-lines-per-function": "off" },
  },
  // Pushed over the limit by the one-off Prettier reformat (#253). Shrink only; remove a file once it fits.
  {
    // Files over the file limit.
    files: [
      "src/components/PracticeMissed.tsx",
      "src/components/SoloScreen.tsx",
      "src/components/StudyArea.tsx",
      "src/game/duel.ts",
      "src/server/versusRoom.ts",
      "src/server/wordbook.ts",
    ],
    rules: { "max-lines": "off" },
  },
  {
    // Files with a component function over the function limit.
    files: [
      "src/app/terms/page.tsx",
      "src/components/DailyCard.tsx",
      "src/components/Hub.tsx",
      "src/components/SoloScreen.tsx",
      "src/components/StudyArea.tsx",
      "src/components/VersusRecordDialog.tsx",
    ],
    rules: { "max-lines-per-function": "off" },
  },
  // Server components by default (docs/standards.md section 10): no "use client" in hooks, stores or helpers.
  {
    files: ["src/lib/**/*.{ts,tsx}", "src/**/use[A-Z]*.ts"],
    rules: { "standards/no-client-directive": "error" },
  },
  // Grandfather list: "use client" in a hook or helper before the rule existed; #249 removes them.
  // Shrink only; remove a file once its directive is gone. Never add one.
  {
    files: [
      "src/components/useCardFocus.ts",
      "src/components/useCoachPhase.ts",
      "src/components/useRoomChoice.ts",
      "src/game/minigames/useSpokenWord.ts",
      "src/game/useDuel.ts",
      "src/game/useVersusDuel.ts",
      "src/game/useVersusRoom.ts",
      "src/lib/authClient.ts",
      "src/lib/history.ts",
      "src/lib/practiceLink.ts",
      "src/lib/progress.ts",
      "src/lib/randomGames.ts",
      "src/lib/soloSettings.ts",
      "src/lib/sound.ts",
      "src/lib/soundSetting.ts",
      "src/lib/storedSetting.ts",
      "src/lib/useAccount.ts",
      "src/lib/useDailyStatus.ts",
      "src/lib/useDuelSounds.ts",
      "src/lib/useFitText.ts",
      "src/lib/useLastMissed.ts",
      "src/lib/useMissTotals.ts",
      "src/lib/usePackContent.ts",
      "src/lib/useRoomActions.ts",
      "src/lib/useSwipe.ts",
      "src/lib/useUtcDay.ts",
      "src/lib/useViewportHeight.ts",
      "src/lib/useVoices.ts",
    ],
    rules: { "standards/no-client-directive": "off" },
  },
  // Consistency (docs/standards.md section 8): one way to write each thing.
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      // `x == null` stays: it is the one check for both null and undefined.
      eqeqeq: ["error", "always", { null: "ignore" }],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "prefer-const": "error",
      "object-shorthand": "error",
      "react/self-closing-comp": "error",
      "react/jsx-curly-brace-presence": [
        "error",
        { props: "never", children: "never" },
      ],
      // Node built-ins, packages, `@/` paths, relative imports, then styles: shared ones before the
      // file's own, so the file's own rules still come later in the cascade.
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^node:"],
            ["^@?\\w"],
            ["^@/"],
            ["^\\."],
            ["^@/.*\\.css$"],
            ["^\\..*\\.css$"],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
    },
  },
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": "error",
      // Components and types PascalCase, everything else camelCase, constants may be UPPER_CASE.
      // Hooks are camelCase `useX`, which react-hooks/rules-of-hooks already requires.
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "default",
          format: ["camelCase"],
          leadingUnderscore: "allow",
        },
        {
          selector: "variable",
          format: ["camelCase", "UPPER_CASE", "PascalCase"],
        },
        { selector: "function", format: ["camelCase", "PascalCase"] },
        {
          selector: "parameter",
          format: ["camelCase", "PascalCase"],
          leadingUnderscore: "allow",
        },
        { selector: "typeLike", format: ["PascalCase"] },
        { selector: "enumMember", format: ["PascalCase", "UPPER_CASE"] },
        // Keys are often data: pack JSON fields, HTTP headers, aria-* props, CSS class names.
        { selector: "property", format: null },
        { selector: "method", format: ["camelCase", "PascalCase"] },
        // A quoted key is data too, such as a minigame id (`"word-strike": …`).
        { selector: "method", modifiers: ["requiresQuotes"], format: null },
        { selector: "import", format: null },
        { selector: "variable", modifiers: ["destructured"], format: null },
      ],
    },
  },
  {
    // Command-line scripts print their progress.
    files: ["scripts/**/*.{ts,mts}"],
    rules: { "no-console": "off" },
  },
  // File names (docs/standards.md section 8): components PascalCase.tsx, other modules camelCase.ts,
  // Next.js route files as Next.js names them.
  {
    files: ["src/**/*.{ts,tsx,mts}", "scripts/**/*.{ts,mts}"],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        {
          "src/app/**/*.{ts,tsx}":
            "+(page|layout|route|loading|error|global-error|not-found|template|default|manifest|robots|sitemap|icon|apple-icon|opengraph-image|twitter-image)",
          "src/!(app)/**/*.tsx": "PASCAL_CASE",
          "src/!(app)/**/*.{ts,mts}": "CAMEL_CASE",
          "scripts/**/*.{ts,mts}": "CAMEL_CASE",
        },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  // Accessibility (docs/standards.md section 6): jsx-a11y's strict preset on top of eslint-config-next.
  { files: ["src/**/*.tsx"], rules: jsxA11y.flatConfigs.strict.rules },
  // Turns off every ESLint style rule Prettier owns; after every other block so none turns one back on.
  prettier,
  // eslint-config-prettier turns curly off, but "all" never conflicts with Prettier (its docs say so).
  { rules: { curly: ["error", "all"] } },
  // Blank lines between statements (docs/standards.md section 8): Prettier keeps them but never adds them.
  {
    plugins: { "@stylistic": stylistic },
    rules: {
      "@stylistic/padding-line-between-statements": [
        "error",
        // Around every if, loop, switch, try and multi-line block.
        { blankLine: "always", prev: "*", next: BLOCKS },
        { blankLine: "always", prev: BLOCKS, next: "*" },
        // Before every return; the rule skips a return that opens its block.
        { blankLine: "always", prev: "*", next: "return" },
        // After a group of declarations; consecutive declarations stay together.
        { blankLine: "always", prev: ["const", "let", "var"], next: "*" },
        {
          blankLine: "any",
          prev: ["const", "let", "var"],
          next: ["const", "let", "var"],
        },
      ],
    },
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

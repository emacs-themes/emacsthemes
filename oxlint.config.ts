import cloudflare from "@cloudflare/oxlint-config";

const antiSlopRules = [
  "no-array-filter-map",
  "no-reduce-accumulator-copy",
  "no-chained-type-assertions",
  "no-conditional-empty-object-spread",
  "no-known-value-widening",
  "no-module-mocking",
  "no-object-parameters",
  "no-reflect-apply",
  "no-reflect-get",
  "no-runtime-typeof",
  "no-shape-in-symbol-names",
  "no-unknown-parameters",
  "no-unknown-returns",
  "no-unknown-type-aliases",
  "no-unsafe-dictionary-type",
  "no-widen-then-assert",
  "require-readable-spacing",
  "require-safety-comment-for-type-assertion",
] as const;

const antiSlopRuleEntries = antiSlopRules.map((rule) => [`anti-slop/${rule}`, "error"] as const);

export default {
  ...cloudflare,
  globals: {
    posthog: "readonly",
  },
  options: {
    ...cloudflare.options,
    // `bun check` reports type errors; lint only runs type-aware rules.
    typeCheck: false,
  },
  ignorePatterns: [
    ...(cloudflare.ignorePatterns ?? []),
    ".agent/**",
    ".agents/**",
    ".claude/**",
    ".codex/**",
    ".continue/**",
    ".cursor/**",
    ".gemini/**",
    ".opencode/**",
    ".pi/**",
    ".roo/**",
    ".windsurf/**",
    "tools/oxlint/anti-slop/**",
    "build/**",
    "functions/**",
    "oxlint.config.ts",
  ],
  jsPlugins: [
    ...(cloudflare.jsPlugins ?? []),
    {
      name: "anti-slop",
      specifier: import.meta.resolve("./tools/oxlint/anti-slop/index.ts"),
    },
  ],
  overrides: [
    ...(cloudflare.overrides ?? []),
    {
      files: [
        "src/cloudflare/**",
        "src/core/**",
        "src/scripts/**",
        "src/elisp/modes/sample.js",
        "src/templates/build.ts",
        "src/templates/fetch-popular-themes.ts",
        "src/templates/core/popular-themes.ts",
        "src/templates/core/search-sort.ts",
        "src/templates/core/theme-source-links.ts",
        "src/templates/popular/**",
        "src/templates/html/partials/search-script.js",
      ],
      rules: {
        "no-console": "off",
      },
    },
    {
      files: ["tests/popular-themes.test.ts", "tests/search-sort.test.ts"],
      rules: {
        "no-console": "off",
      },
    },
    {
      // PostHog's loader snippet is vendored verbatim and uses legacy JS constructs.
      files: ["src/templates/html/partials/posthog-script.js"],
      rules: {
        "anti-slop/require-readable-spacing": "off",
        curly: "off",
        eqeqeq: "off",
        "no-unused-expressions": "off",
        "no-var": "off",
        "oxc/number-arg-out-of-range": "off",
        "unicorn/consistent-function-scoping": "off",
      },
    },
  ],
  rules: {
    ...cloudflare.rules,
    // Bun's built-in linter ships oxlint 1.87, which rejects the newer option
    // `allowMixedPromiseArrays`.
    "@typescript-eslint/await-thenable": "error",
    // @cloudflare/workers-types redeclares Element.append with the HTMLRewriter
    // signature, so DOM appendChild is required for type safety.
    "unicorn/prefer-dom-node-append": "off",
    ...Object.fromEntries(antiSlopRuleEntries),
    "anti-slop/no-runtime-typeof": ["error", { allowInTypeGuards: true }],
  },
};

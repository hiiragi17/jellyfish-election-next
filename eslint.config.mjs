import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // 親 2 階層以上の相対 import は禁止(`@/*` エイリアスを使う)
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["../../*", "../../**"],
              message: "親2階層以上の相対 import は禁止です。`@/*` エイリアスを使ってください。",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    // デザインモック(ビルド・lint の対象外)
    "design/**",
  ]),
]);

export default eslintConfig;

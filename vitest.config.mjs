// Vitest config: jsdom stands in for the browser, and every mock and stubbed global is reset after
// each test so tests never share state.

import { transformWithOxc } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Next.js pages and layouts are .js files containing JSX (page.js, layout.js), which Vite only
// parses as JSX in .jsx files. This parses JSX in our own .js files for the tests; Next.js's
// own build is unaffected.
const jsxInJs = {
  name: "jsx-in-js",
  enforce: "pre",
  transform(code, id) {
    if (!/\/src\/.*\.js$/.test(id)) return null;
    return transformWithOxc(code, id, {
      lang: "jsx",
      jsx: { runtime: "automatic" },
    });
  },
};

export default defineConfig({
  plugins: [jsxInJs, react()],
  test: {
    environment: "jsdom",
    // The app's tests and the lint config's: .claude/hooks/guard.test.js is a node:test file, run
    // by `node --test` in npm test.
    include: ["src/**/*.test.{js,jsx}", "eslint.config.test.mjs"],
    setupFiles: ["./src/test/setup.js"],
    // A test runs about ten times slower on a busy machine (a CI runner, or suites side by side)
    // than the 1 s the slowest take on a quiet one, so the 5 s default fails them under load.
    testTimeout: 20000,
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
  },
});

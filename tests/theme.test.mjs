import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {
  DEFAULT_THEME,
  THEME_KEY,
  resolveInitialTheme,
  themeInitScript,
} from "../src/lib/theme.js";

test("light is the default theme", () => {
  assert.equal(DEFAULT_THEME, "light");
});

test("resolveInitialTheme falls back to light", () => {
  assert.equal(resolveInitialTheme(undefined), "light");
  assert.equal(resolveInitialTheme(null), "light");
  assert.equal(resolveInitialTheme(""), "light");
  assert.equal(resolveInitialTheme("garbage"), "light");
  assert.equal(resolveInitialTheme("DARK"), "light");
});

test("resolveInitialTheme keeps a valid stored choice", () => {
  assert.equal(resolveInitialTheme("dark"), "dark");
  assert.equal(resolveInitialTheme("light"), "light");
});

/** Runs the pre-paint script against a fake document and storage. */
function runInitScript({ stored, storageThrows = false, prefersDark = false } = {}) {
  const attributes = {};
  const bodyClasses = new Set();
  const context = {
    window: {
      localStorage: {
        getItem(key) {
          if (storageThrows) throw new Error("blocked");
          return key === THEME_KEY ? stored ?? null : null;
        },
      },
      matchMedia: () => ({ matches: prefersDark }),
    },
    document: {
      documentElement: {
        style: {},
        setAttribute(name, value) {
          attributes[name] = value;
        },
      },
      body: {
        classList: {
          toggle(name, force) {
            if (force) bodyClasses.add(name);
            else bodyClasses.delete(name);
          },
        },
      },
    },
  };
  vm.runInNewContext(themeInitScript, context);
  return {
    theme: attributes["data-theme"],
    colorScheme: context.document.documentElement.style.colorScheme,
    bodyDark: bodyClasses.has("dark"),
  };
}

test("pre-paint script applies light for first-time visitors, even if the OS prefers dark", () => {
  assert.deepEqual(runInitScript({ prefersDark: true }), {
    theme: "light",
    colorScheme: "light",
    bodyDark: false,
  });
});

test("pre-paint script applies a saved dark choice", () => {
  assert.deepEqual(runInitScript({ stored: "dark" }), {
    theme: "dark",
    colorScheme: "dark",
    bodyDark: true,
  });
});

test("pre-paint script ignores invalid values and blocked storage", () => {
  assert.equal(runInitScript({ stored: "purple" }).theme, "light");
  assert.equal(runInitScript({ storageThrows: true }).theme, "light");
});

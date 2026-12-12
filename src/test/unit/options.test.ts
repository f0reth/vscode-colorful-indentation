import * as assert from "node:assert";

import {
  buildDecorationsOptions,
  DEFAULT_TAB_SIZE,
  isLanguageEnabled,
  resolveTabSize,
  shouldSkipErrors,
} from "../../options";

suite("isLanguageEnabled", () => {
  test("empty lists enable every language", () => {
    assert.ok(isLanguageEnabled("python", { includedLanguages: [], excludedLanguages: [] }));
  });

  test("includedLanguages restricts to the listed languages", () => {
    const cfg = { includedLanguages: ["python"], excludedLanguages: [] };
    assert.ok(isLanguageEnabled("python", cfg));
    assert.ok(!isLanguageEnabled("go", cfg));
  });

  test("excludedLanguages disables the listed languages", () => {
    const cfg = { includedLanguages: [], excludedLanguages: ["plaintext"] };
    assert.ok(!isLanguageEnabled("plaintext", cfg));
    assert.ok(isLanguageEnabled("go", cfg));
  });

  test("exclusion wins over inclusion", () => {
    const cfg = { includedLanguages: ["go"], excludedLanguages: ["go"] };
    assert.ok(!isLanguageEnabled("go", cfg));
  });
});

suite("shouldSkipErrors", () => {
  test("listed language is skipped", () => {
    assert.ok(shouldSkipErrors("markdown", ["markdown"]));
    assert.ok(!shouldSkipErrors("go", ["markdown"]));
  });

  test('"*" skips every language', () => {
    assert.ok(shouldSkipErrors("go", ["*"]));
  });
});

suite("resolveTabSize", () => {
  test("numbers pass through", () => {
    assert.strictEqual(resolveTabSize(2), 2);
  });

  test("numeric strings are parsed", () => {
    assert.strictEqual(resolveTabSize("8"), 8);
  });

  for (const raw of [undefined, "auto", 0, -1, 2.5, Number.NaN]) {
    test(`${String(raw)} falls back to ${DEFAULT_TAB_SIZE}`, () => {
      assert.strictEqual(resolveTabSize(raw), DEFAULT_TAB_SIZE);
    });
  }
});

suite("buildDecorationsOptions", () => {
  test("derives options from config and language", () => {
    const patterns = [/x/g];
    const opts = buildDecorationsOptions(
      {
        colors: ["a", "b", "c"],
        colorOnWhiteSpaceOnly: true,
        ignoreErrorLanguages: ["markdown"],
        ignoreLinePatterns: patterns,
      },
      "markdown",
      2,
      true,
    );
    assert.deepStrictEqual(opts, {
      tabSize: 2,
      colorCount: 3,
      colorOnWhiteSpaceOnly: true,
      skipAllErrors: true,
      ignoreLinePatterns: patterns,
      hasTabmix: true,
    });
  });
});

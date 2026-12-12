import * as assert from "node:assert";

import pkg from "../../../package.json";
import { CONFIG_SECTION, DEFAULTS, logger, parseIgnoreLinePatterns } from "../../config";

suite("parseIgnoreLinePatterns", () => {
  test("empty array returns empty array", () => {
    assert.deepStrictEqual(parseIgnoreLinePatterns([]), []);
  });

  test("slash-delimited string becomes a global RegExp", () => {
    const [re] = parseIgnoreLinePatterns(["/abc/"]);
    assert.ok(re instanceof RegExp);
    assert.strictEqual(re.source, "abc");
    assert.strictEqual(re.flags, "g");
  });

  test("flags are preserved", () => {
    const [re] = parseIgnoreLinePatterns(["/abc/gi"]);
    assert.strictEqual(re.source, "abc");
    assert.strictEqual(re.flags, "gi");
  });

  test("m flag is preserved and g is added", () => {
    const [re] = parseIgnoreLinePatterns(["/ /m"]);
    assert.strictEqual(re.source, " ");
    assert.strictEqual(re.flags, "gm");
  });

  test("plain string without slashes becomes a global RegExp", () => {
    const [re] = parseIgnoreLinePatterns(["abc"]);
    assert.strictEqual(re.source, "abc");
    assert.strictEqual(re.flags, "g");
  });

  test("surrounding spaces in the pattern are preserved", () => {
    const [re] = parseIgnoreLinePatterns(["/  a  /"]);
    assert.strictEqual(re.source, "  a  ");
  });

  test("invalid pattern is excluded and a warning is logged", () => {
    const warnings: string[] = [];
    const origWarn = logger.warn;
    logger.warn = (msg: string) => warnings.push(msg);
    try {
      assert.deepStrictEqual(parseIgnoreLinePatterns(["[invalid", "/ok/"]).length, 1);
      assert.strictEqual(warnings.length, 1);
    } finally {
      logger.warn = origWarn;
    }
  });

  test("default patterns parse", () => {
    assert.strictEqual(
      parseIgnoreLinePatterns(DEFAULTS.ignoreLinePatterns).length,
      DEFAULTS.ignoreLinePatterns.length,
    );
  });
});

suite("DEFAULTS", () => {
  const { properties }: { properties: Record<string, { default: unknown }> } =
    pkg.contributes.configuration;

  test("match the defaults declared in package.json", () => {
    for (const [key, value] of Object.entries(DEFAULTS)) {
      const property = properties[`${CONFIG_SECTION}.${key}`];
      assert.ok(property, `${key} is not declared in package.json`);
      assert.deepStrictEqual(property.default, value, key);
    }
  });

  test("cover every setting declared in package.json", () => {
    const declared = Object.keys(properties).map((k) => k.slice(CONFIG_SECTION.length + 1));
    assert.deepStrictEqual(declared.toSorted(), Object.keys(DEFAULTS).toSorted());
  });
});

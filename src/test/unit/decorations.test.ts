import * as assert from "node:assert";

import type * as vscode from "vscode";

import { computeDecorations } from "../../decorations";
import type { DecorationsOptions, DecorationsResult } from "../../types";
import { makeDoc } from "../helpers/make-doc";

const BASE_OPTS: DecorationsOptions = {
  tabSize: 4,
  colorCount: 4,
  skipAllErrors: false,
  ignoreLinePatterns: [],
  colorOnWhiteSpaceOnly: false,
  hasTabmix: false,
};

function compute(content: string, overrides: Partial<DecorationsOptions> = {}): DecorationsResult {
  return computeDecorations(makeDoc(content), { ...BASE_OPTS, ...overrides });
}

/** Number of decorations per color. */
function lengths(r: DecorationsResult): number[] {
  return r.decorators.map((d) => d.length);
}

/** [startLine, startChar, endLine, endChar] */
function span(d: vscode.DecorationOptions): [number, number, number, number] {
  const { start, end } = d.range;
  return [start.line, start.character, end.line, end.character];
}

suite("computeDecorations — no indent / empty", () => {
  for (const [name, content] of [
    ["empty string", ""],
    ["single line", "hello"],
    ["multiple lines", "a\nb\nc"],
  ]) {
    test(`${name} produces no decorations`, () => {
      const r = compute(content);
      assert.deepStrictEqual(lengths(r), [0, 0, 0, 0]);
      assert.strictEqual(r.errorDecorator.length, 0);
      assert.strictEqual(r.tabmixDecorator.length, 0);
    });
  }
});

suite("computeDecorations — space indent", () => {
  test("4 spaces → color 0", () => {
    const r = compute("    a");
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
    assert.strictEqual(r.errorDecorator.length, 0);
  });

  test("8 spaces → colors 0, 1", () => {
    assert.deepStrictEqual(lengths(compute("        a")), [1, 1, 0, 0]);
  });

  test("12 spaces → colors 0, 1, 2", () => {
    assert.deepStrictEqual(lengths(compute("            a")), [1, 1, 1, 0]);
  });

  test("16 spaces → every color once", () => {
    assert.deepStrictEqual(lengths(compute("                a")), [1, 1, 1, 1]);
  });

  test("20 spaces → wraps back to color 0", () => {
    assert.deepStrictEqual(lengths(compute("                    a")), [2, 1, 1, 1]);
  });

  test("2 spaces tabSize=2 → color 0", () => {
    assert.deepStrictEqual(lengths(compute("  a", { tabSize: 2 })), [1, 0, 0, 0]);
  });

  test("4 spaces tabSize=2 → colors 0, 1", () => {
    assert.deepStrictEqual(lengths(compute("    a", { tabSize: 2 })), [1, 1, 0, 0]);
  });
});

suite("computeDecorations — tab indent", () => {
  test("1 tab → color 0", () => {
    assert.deepStrictEqual(lengths(compute("\ta")), [1, 0, 0, 0]);
  });

  test("2 tabs → colors 0, 1", () => {
    assert.deepStrictEqual(lengths(compute("\t\ta")), [1, 1, 0, 0]);
  });

  test("3 tabs → colors 0, 1, 2", () => {
    assert.deepStrictEqual(lengths(compute("\t\t\ta")), [1, 1, 1, 0]);
  });

  test("each tab is one character wide", () => {
    const r = compute("\t\ta");
    assert.deepStrictEqual(span(r.decorators[0][0]), [0, 0, 0, 1]);
    assert.deepStrictEqual(span(r.decorators[1][0]), [0, 1, 0, 2]);
  });
});

suite("computeDecorations — error detection", () => {
  for (const spaces of [1, 3, 5]) {
    test(`${spaces} spaces tabSize=4 → error, no colors`, () => {
      const r = compute(`${" ".repeat(spaces)}a`);
      assert.strictEqual(r.errorDecorator.length, 1);
      assert.deepStrictEqual(lengths(r), [0, 0, 0, 0]);
    });
  }

  test("error range covers the whole indent", () => {
    const r = compute("x\n   a");
    assert.deepStrictEqual(span(r.errorDecorator[0]), [1, 0, 1, 3]);
  });

  test("4sp OK + 3sp error → one of each", () => {
    const r = compute("    a\n   b");
    assert.strictEqual(r.errorDecorator.length, 1);
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
  });

  test("tabs do not misalign: tab + 4 spaces is not an error", () => {
    const r = compute("\t    a");
    assert.strictEqual(r.errorDecorator.length, 0);
    assert.deepStrictEqual(lengths(r), [1, 1, 0, 0]);
  });

  test("skipAllErrors=true, 3 spaces → no error, color 0", () => {
    const r = compute("   a", { skipAllErrors: true });
    assert.strictEqual(r.errorDecorator.length, 0);
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
  });

  test("skipAllErrors=true, deep indent → no error, colors", () => {
    const r = compute("   a\n      b", { skipAllErrors: true });
    assert.strictEqual(r.errorDecorator.length, 0);
    assert.ok(r.decorators.some((d) => d.length > 0));
  });
});

suite("computeDecorations — ignoreLinePatterns", () => {
  test("matching pattern suppresses error on that line", () => {
    const r = compute("   /* comment", { ignoreLinePatterns: [/\/\*/g] });
    assert.strictEqual(r.errorDecorator.length, 0);
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
  });

  test("non-matching pattern still reports error", () => {
    const r = compute("   normal", { ignoreLinePatterns: [/\/\*/g] });
    assert.strictEqual(r.errorDecorator.length, 1);
  });

  test("only the matching line is ignored", () => {
    const r = compute("   /* comment\n   normal", { ignoreLinePatterns: [/\/\*/g] });
    assert.strictEqual(r.errorDecorator.length, 1);
    assert.strictEqual(r.errorDecorator[0].range.start.line, 1);
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
  });

  test("non-global pattern terminates and ignores only matching lines", () => {
    const r = compute("   * a\n   b", { ignoreLinePatterns: [/ \*/] });
    assert.strictEqual(r.errorDecorator.length, 1);
    assert.strictEqual(r.errorDecorator[0].range.start.line, 1);
  });

  test("zero-length global pattern terminates", () => {
    const r = compute("   a\n   b", { ignoreLinePatterns: [/^/gm] });
    assert.strictEqual(r.errorDecorator.length, 0);
  });

  test("global pattern can be reused across calls", () => {
    const pattern = / \*/g;
    const first = compute("   * a", { ignoreLinePatterns: [pattern] });
    const second = compute("   * a", { ignoreLinePatterns: [pattern] });
    assert.strictEqual(first.errorDecorator.length, 0);
    assert.strictEqual(second.errorDecorator.length, 0);
  });
});

suite("computeDecorations — tabmix", () => {
  test("tab+spaces hasTabmix=false → no tabmix", () => {
    assert.strictEqual(compute("\t   a", { hasTabmix: false }).tabmixDecorator.length, 0);
  });

  test("tab+spaces hasTabmix=true → one tabmix range over the indent, no colors", () => {
    const r = compute("\t   a", { hasTabmix: true });
    assert.strictEqual(r.tabmixDecorator.length, 1);
    assert.deepStrictEqual(span(r.tabmixDecorator[0]), [0, 0, 0, 4]);
    assert.deepStrictEqual(lengths(r), [0, 0, 0, 0]);
  });

  test("pure tabs hasTabmix=true → no tabmix, colors", () => {
    const r = compute("\t\ta", { hasTabmix: true });
    assert.strictEqual(r.tabmixDecorator.length, 0);
    assert.ok(r.decorators.some((d) => d.length > 0));
  });

  test("pure spaces hasTabmix=true → no tabmix, colors", () => {
    const r = compute("    a", { hasTabmix: true });
    assert.strictEqual(r.tabmixDecorator.length, 0);
    assert.ok(r.decorators.some((d) => d.length > 0));
  });

  test("tab+spaces + skipAllErrors=true → no tabmix, colors", () => {
    const r = compute("\t   a", { hasTabmix: true, skipAllErrors: true });
    assert.strictEqual(r.tabmixDecorator.length, 0);
    assert.ok(r.decorators.some((d) => d.length > 0));
  });

  test("tab+spaces + matching ignorePattern → no tabmix", () => {
    const r = compute("\t   /* comment", { hasTabmix: true, ignoreLinePatterns: [/\/\*/g] });
    assert.strictEqual(r.tabmixDecorator.length, 0);
  });
});

suite("computeDecorations — colorOnWhiteSpaceOnly", () => {
  test("4 spaces → range [0,0]-[0,4]", () => {
    const r = compute("    a", { colorOnWhiteSpaceOnly: false });
    assert.deepStrictEqual(lengths(r), [1, 0, 0, 0]);
    assert.deepStrictEqual(span(r.decorators[0][0]), [0, 0, 0, 4]);
  });

  test("2 spaces tabSize=4, false → full tab width (end col 4)", () => {
    const r = compute("  a", { colorOnWhiteSpaceOnly: false, skipAllErrors: true });
    assert.deepStrictEqual(span(r.decorators[0][0]), [0, 0, 0, 4]);
  });

  test("2 spaces tabSize=4, true → actual whitespace (end col 2)", () => {
    const r = compute("  a", { colorOnWhiteSpaceOnly: true, skipAllErrors: true });
    assert.deepStrictEqual(span(r.decorators[0][0]), [0, 0, 0, 2]);
  });
});

suite("computeDecorations — colorCount", () => {
  test("colorCount=1, 20 spaces → 5 in color 0", () => {
    assert.deepStrictEqual(lengths(compute("                    a", { colorCount: 1 })), [5]);
  });

  test("colorCount=2, 20 spaces → 3 and 2", () => {
    assert.deepStrictEqual(lengths(compute("                    a", { colorCount: 2 })), [3, 2]);
  });

  test("colorCount=0 does not throw and still reports errors", () => {
    const r = compute("    a\n   b", { colorCount: 0 });
    assert.deepStrictEqual(lengths(r), []);
    assert.strictEqual(r.errorDecorator.length, 1);
  });
});

suite("computeDecorations — multi-line range accuracy", () => {
  test("2 lines with indent → colors per line", () => {
    assert.deepStrictEqual(lengths(compute("    a\n        b")), [2, 1, 0, 0]);
  });

  test("blank line in middle is not decorated", () => {
    assert.deepStrictEqual(lengths(compute("    a\n\n    b")), [2, 0, 0, 0]);
  });

  test("CRLF line endings", () => {
    const r = compute("    a\r\n    b");
    assert.deepStrictEqual(r.decorators[0].map(span), [
      [0, 0, 0, 4],
      [1, 0, 1, 4],
    ]);
  });

  test("8 spaces → consecutive ranges [0,4] and [4,8]", () => {
    const r = compute("        a");
    assert.deepStrictEqual(span(r.decorators[0][0]), [0, 0, 0, 4]);
    assert.deepStrictEqual(span(r.decorators[1][0]), [0, 4, 0, 8]);
  });

  test("second line ranges start at column 0 of line 1", () => {
    const r = compute("    a\n    b");
    const second = r.decorators[0].filter((d) => d.range.start.line === 1);
    assert.deepStrictEqual(second.map(span), [[1, 0, 1, 4]]);
  });
});

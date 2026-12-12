// Benchmark input documents with hand-computed expectations (TAB_SIZE,
// default ignoreLinePatterns). The bench asserts against these so that a
// broken computeDecorations cannot show up as a "speedup".

import type { DecorationsResult } from "../../types";

export const LANGUAGE_ID = "typescript";
export const TAB_SIZE = 4;

export interface Counts {
  decorations: number;
  errors: number;
  tabmix: number;
}

interface LineSpec {
  text: string;
  /** expected counts when tabmixColor is empty (default) */
  plain: Counts;
  /** expected counts when tabmixColor is set */
  withTabmix: Counts;
}

export function countsOf(r: DecorationsResult): Counts {
  return {
    decorations: r.decorators.reduce((s, d) => s + d.length, 0),
    errors: r.errorDecorator.length,
    tabmix: r.tabmixDecorator.length,
  };
}

function same(decorations: number, errors = 0): Pick<LineSpec, "plain" | "withTabmix"> {
  const c = { decorations, errors, tabmix: 0 };
  return { plain: c, withTabmix: c };
}

// Only spaces, always aligned, at most 3 levels: the easy path.
const UNIFORM: LineSpec[] = [
  { text: "code", ...same(0) },
  { text: "    code", ...same(1) },
  { text: "    code", ...same(1) },
  { text: "    code", ...same(1) },
  { text: "        code", ...same(2) },
  { text: "        code", ...same(2) },
  { text: "        code", ...same(2) },
  { text: "            code", ...same(3) },
  { text: "            code", ...same(3) },
  { text: "            code", ...same(3) },
];

// Closer to real source: comments hit by the default ignoreLinePatterns,
// misaligned lines, tabs, tab/space mixes, deep indents and long lines.
const MIXED: LineSpec[] = [
  { text: "function process(items) {", ...same(0) },
  { text: "    const total = items.reduce((sum, item) => sum + item.value, 0);", ...same(1) },
  { text: "    if (total > 0) {", ...same(1) },
  { text: "        return items.map((x) => x * 2).filter(Boolean);", ...same(2) },
  { text: "            // deeply nested comment", ...same(3) },
  {
    text: "        const message = `${prefix}: processed ${items.length} items with a combined total of ${total} units at ${new Date().toISOString()}`;",
    ...same(2),
  },
  { text: "                        deeplyNested();", ...same(6) },
  { text: "    /**", ...same(1) },
  // 5 spaces, but matched by the default "/[ \t]* [*]/g" → not an error, 2 indent blocks
  { text: "     * JSDoc continuation line", ...same(2) },
  { text: "     */", ...same(2) },
  { text: "   misaligned();", ...same(0, 1) },
  { text: "\tconst tabbed = 1;", ...same(1) },
  { text: "\t\treturn tabbed;", ...same(2) },
  {
    text: "\t  mixed();",
    plain: { decorations: 0, errors: 1, tabmix: 0 },
    withTabmix: { decorations: 0, errors: 0, tabmix: 1 },
  },
  {
    text: "  \tmixedReverse();",
    plain: { decorations: 0, errors: 1, tabmix: 0 },
    withTabmix: { decorations: 0, errors: 0, tabmix: 1 },
  },
  {
    text: "\t    alignedMix();",
    plain: { decorations: 2, errors: 0, tabmix: 0 },
    withTabmix: { decorations: 0, errors: 0, tabmix: 1 },
  },
  { text: "", ...same(0) },
  { text: "}", ...same(0) },
];

export type FixtureKind = "uniform" | "mixed";

export interface Fixture {
  content: string;
  expected: (hasTabmix: boolean) => Counts;
}

export function buildFixture(kind: FixtureKind, lineCount: number): Fixture {
  const specs = kind === "uniform" ? UNIFORM : MIXED;
  const lines: string[] = [];
  const plain: Counts = { decorations: 0, errors: 0, tabmix: 0 };
  const withTabmix: Counts = { decorations: 0, errors: 0, tabmix: 0 };
  for (let i = 0; i < lineCount; i++) {
    const spec = specs[i % specs.length];
    lines.push(spec.text);
    for (const [acc, c] of [
      [plain, spec.plain],
      [withTabmix, spec.withTabmix],
    ] as const) {
      acc.decorations += c.decorations;
      acc.errors += c.errors;
      acc.tabmix += c.tabmix;
    }
  }
  return {
    content: lines.join("\n"),
    expected: (hasTabmix) => (hasTabmix ? withTabmix : plain),
  };
}

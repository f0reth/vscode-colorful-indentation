import * as assert from "node:assert";

import * as vscode from "vscode";

import { loadConfig } from "../../config";
import { computeDecorations } from "../../decorations";
import { buildDecorationsOptions } from "../../options";
import { buildFixture, countsOf, type FixtureKind, LANGUAGE_ID, TAB_SIZE } from "./fixtures";
import { type BenchResult, measure } from "./utils";

interface Scenario {
  kind: FixtureKind;
  /** tabmixColor is empty by default; "on" mimics a user who sets it */
  hasTabmix: boolean;
}

const SCENARIOS: Scenario[] = [
  { kind: "uniform", hasTabmix: false },
  { kind: "mixed", hasTabmix: false },
  { kind: "mixed", hasTabmix: true },
];

export async function runDecorationsBench(): Promise<BenchResult[]> {
  // Real defaults from package.json (contributes.configuration), including
  // the two ignoreLinePatterns that scan the whole text on every update.
  const cfg = loadConfig();
  assert.ok(cfg.ignoreLinePatterns.length > 0, "default ignoreLinePatterns were not loaded");

  const results: BenchResult[] = [];
  for (const lineCount of [1000, 10000]) {
    for (const { kind, hasTabmix } of SCENARIOS) {
      const fixture = buildFixture(kind, lineCount);
      const doc = await vscode.workspace.openTextDocument({
        content: fixture.content,
        language: LANGUAGE_ID,
      });
      const opts = buildDecorationsOptions(cfg, LANGUAGE_ID, TAB_SIZE, hasTabmix);
      const label = `compute ${kind}${hasTabmix ? " +tabmix" : ""} (${lineCount} lines)`;

      assert.deepStrictEqual(
        countsOf(computeDecorations(doc, opts)),
        fixture.expected(hasTabmix),
        `${label}: unexpected decoration counts`,
      );
      results.push(await measure(label, () => computeDecorations(doc, opts)));
    }
  }
  return results;
}

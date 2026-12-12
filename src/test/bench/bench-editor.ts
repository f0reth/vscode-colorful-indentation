import * as assert from "node:assert";

import * as vscode from "vscode";

import { loadConfig } from "../../config";
import {
  applyDecorations,
  createDecorationTypes,
  decorationTypeList,
} from "../../decoration-types";
import { computeDecorations } from "../../decorations";
import { buildDecorationsOptions } from "../../options";
import { buildFixture, countsOf, LANGUAGE_ID, TAB_SIZE } from "./fixtures";
import { type BenchResult, measure } from "./utils";

const LINE_COUNT = 10000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Ordered RPC round trip to the main thread. setContext is a main-thread
 * command, so it is processed after any setDecorations sent before it; the
 * renderer's paint on the next animation frame is not included.
 */
let tick = 0;
function roundTrip(): Thenable<unknown> {
  return vscode.commands.executeCommand("setContext", "colorfulIndentation.benchTick", tick++);
}

/**
 * The work one debounced update does in a real editor: computeDecorations,
 * setDecorations for every decoration type, until the main thread has applied
 * them. The 'updateDelay' debounce itself is a fixed wait and is not measured.
 */
export async function runEditorBench(): Promise<BenchResult[]> {
  const cfg = loadConfig();
  const fixture = buildFixture("mixed", LINE_COUNT);
  const doc = await vscode.workspace.openTextDocument({
    content: fixture.content,
    language: LANGUAGE_ID,
  });
  const editor = await vscode.window.showTextDocument(doc);
  editor.options = { tabSize: TAB_SIZE, insertSpaces: true };

  const types = createDecorationTypes(cfg);
  const hasTabmix = types.tabmix !== null;
  const opts = buildDecorationsOptions(cfg, LANGUAGE_ID, TAB_SIZE, hasTabmix);

  try {
    // Let the extension's own debounced update for this editor finish first.
    await sleep(cfg.updateDelay * 3);
    assert.deepStrictEqual(countsOf(computeDecorations(doc, opts)), fixture.expected(hasTabmix));

    const baseline = await measure(`main-thread round trip only (baseline)`, roundTrip, {
      iterations: 50,
      warmup: 5,
    });
    const update = await measure(
      `editor update: compute + setDecorations (${LINE_COUNT} lines)`,
      async () => {
        const r = computeDecorations(editor.document, opts);
        applyDecorations(editor, types, r);
        await roundTrip();
        return r;
      },
      { iterations: 50, warmup: 5 },
    );
    return [baseline, update];
  } finally {
    for (const type of decorationTypeList(types)) {
      type.dispose();
    }
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  }
}

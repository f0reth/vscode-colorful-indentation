import * as assert from "node:assert";

import * as vscode from "vscode";

import pkg from "../../../package.json";

const EXTENSION_ID = `${pkg.publisher}.${pkg.name}`;

suite("Extension lifecycle", () => {
  test("extension is present", () => {
    assert.ok(vscode.extensions.getExtension(EXTENSION_ID));
  });

  test("extension activates", async () => {
    const ext = vscode.extensions.getExtension(EXTENSION_ID);
    assert.ok(ext);
    await ext.activate();
    assert.ok(ext.isActive);
  });

  test("opening and showing an empty text document does not throw", async () => {
    const doc = await vscode.workspace.openTextDocument({ content: "" });
    await vscode.window.showTextDocument(doc);
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  });
});

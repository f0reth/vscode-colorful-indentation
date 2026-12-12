import * as vscode from "vscode";

import { CONFIG_SECTION, loadConfig } from "./config";
import {
  applyDecorations,
  clearDecorations,
  createDecorationTypes,
  decorationTypeList,
} from "./decoration-types";
import { computeDecorations } from "./decorations";
import { buildDecorationsOptions, isLanguageEnabled, resolveTabSize } from "./options";

const RELOAD_MESSAGE =
  "The VSCode window needs to reload for the changes to take effect. Would you like to reload the window now?";

async function promptReload(): Promise<void> {
  const reload = "Reload now";
  const action = await vscode.window.showInformationMessage(RELOAD_MESSAGE, reload, "Later");
  if (action === reload) {
    await vscode.commands.executeCommand("workbench.action.reloadWindow");
  }
}

export function activate(context: vscode.ExtensionContext) {
  const cfg = loadConfig();
  const types = createDecorationTypes(cfg);
  context.subscriptions.push(...decorationTypeList(types));

  // Whether an editor may still show decorations, so that typing in a
  // disabled language does not clear them on every keystroke.
  let decorated = false;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  context.subscriptions.push({ dispose: () => clearTimeout(timeout) });

  function updateDecorations(editor: vscode.TextEditor) {
    // The editor may have been closed during the debounce.
    if (!vscode.window.visibleTextEditors.includes(editor)) {
      return;
    }
    const { document } = editor;
    const opts = buildDecorationsOptions(
      cfg,
      document.languageId,
      resolveTabSize(editor.options.tabSize),
      types.tabmix !== null,
    );
    applyDecorations(editor, types, computeDecorations(document, opts));
    decorated = true;
  }

  function refresh(editor: vscode.TextEditor) {
    if (isLanguageEnabled(editor.document.languageId, cfg)) {
      clearTimeout(timeout);
      timeout = setTimeout(() => updateDecorations(editor), cfg.updateDelay);
    } else if (decorated) {
      // The language of this editor's document changed away from an enabled one.
      clearDecorations(editor, types);
      decorated = false;
    }
  }

  if (vscode.window.activeTextEditor) {
    refresh(vscode.window.activeTextEditor);
  }

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      if (editor) {
        refresh(editor);
      }
    }),
    vscode.workspace.onDidChangeTextDocument((event) => {
      const editor = vscode.window.activeTextEditor;
      if (editor && event.document === editor.document) {
        refresh(editor);
      }
    }),
    // Decoration types are created once at activation, so settings changes
    // take effect after a window reload.
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration(CONFIG_SECTION)) {
        void promptReload();
      }
    }),
  );
}

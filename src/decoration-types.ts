import * as vscode from "vscode";

import type { Config, DecorationsResult } from "./types";

export interface DecorationTypes {
  colors: vscode.TextEditorDecorationType[];
  error: vscode.TextEditorDecorationType;
  /** null when tabmixColor is empty, which turns tab/space mix detection off */
  tabmix: vscode.TextEditorDecorationType | null;
}

function background(color: string): vscode.TextEditorDecorationType {
  return vscode.window.createTextEditorDecorationType({ backgroundColor: color });
}

export function createDecorationTypes(
  cfg: Pick<
    Config,
    "colors" | "indicatorStyle" | "lightIndicatorStyleLineWidth" | "errorColor" | "tabmixColor"
  >,
): DecorationTypes {
  return {
    colors: cfg.colors.map((color) =>
      cfg.indicatorStyle === "light"
        ? vscode.window.createTextEditorDecorationType({
            borderStyle: "solid",
            borderColor: color,
            borderWidth: `0 0 0 ${cfg.lightIndicatorStyleLineWidth}px`,
          })
        : background(color),
    ),
    error: background(cfg.errorColor),
    tabmix: cfg.tabmixColor === "" ? null : background(cfg.tabmixColor),
  };
}

export function decorationTypeList(types: DecorationTypes): vscode.TextEditorDecorationType[] {
  return types.tabmix
    ? [...types.colors, types.error, types.tabmix]
    : [...types.colors, types.error];
}

export function applyDecorations(
  editor: vscode.TextEditor,
  types: DecorationTypes,
  result: DecorationsResult,
): void {
  types.colors.forEach((type, i) => editor.setDecorations(type, result.decorators[i]));
  editor.setDecorations(types.error, result.errorDecorator);
  if (types.tabmix) {
    editor.setDecorations(types.tabmix, result.tabmixDecorator);
  }
}

export function clearDecorations(editor: vscode.TextEditor, types: DecorationTypes): void {
  for (const type of decorationTypeList(types)) {
    editor.setDecorations(type, []);
  }
}

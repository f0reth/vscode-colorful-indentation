import * as vscode from "vscode";

/** Minimal TextDocument: only what computeDecorations uses. */
export function makeDoc(content: string): vscode.TextDocument {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return {
    getText: () => content,
    positionAt: (offset: number) => {
      const lines = content.slice(0, offset).split("\n");
      return new vscode.Position(lines.length - 1, lines[lines.length - 1].length);
    },
  } as unknown as vscode.TextDocument;
}

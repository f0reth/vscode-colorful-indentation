import * as vscode from "vscode";

import type { DecorationsOptions, DecorationsResult } from "./types";

// matchAll copies the regex, so this shared instance keeps no state between calls.
const INDENT_RE = /^[\t ]+/gm;
const TAB = 9;

function countTabs(s: string): number {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) === TAB) {
      count++;
    }
  }
  return count;
}

/** matchAll requires the g flag; patterns such as /foo/ may lack it. */
export function toGlobal(re: RegExp): RegExp {
  return re.global ? re : new RegExp(re.source, `${re.flags}g`);
}

function collectIgnoredLines(
  document: vscode.TextDocument,
  text: string,
  patterns: RegExp[],
): Set<number> {
  const lines = new Set<number>();
  // matchAll (unlike a manual exec loop) terminates for non-global patterns
  // and advances past zero-length matches such as /^/gm.
  for (const pattern of patterns) {
    for (const match of text.matchAll(toGlobal(pattern))) {
      lines.add(document.positionAt(match.index).line);
    }
  }
  return lines;
}

function pushIndentDecorations(
  start: vscode.Position,
  indent: string,
  opts: DecorationsOptions,
  decorators: vscode.DecorationOptions[][],
): void {
  const { tabSize, colorCount, colorOnWhiteSpaceOnly } = opts;
  const { line, character } = start;
  const { length } = indent;
  let colorIndex = 0;
  let pos = 0;
  while (pos < length) {
    const from = pos;
    pos += indent[pos] === "\t" ? 1 : tabSize;
    const to = colorOnWhiteSpaceOnly ? Math.min(pos, length) : pos;
    decorators[colorIndex % colorCount].push({
      range: new vscode.Range(line, character + from, line, character + to),
    });
    colorIndex++;
  }
}

function wholeIndent(start: vscode.Position, indent: string): vscode.Range {
  return new vscode.Range(start, start.translate(0, indent.length));
}

export function computeDecorations(
  document: vscode.TextDocument,
  opts: DecorationsOptions,
): DecorationsResult {
  const { tabSize, colorCount, skipAllErrors, ignoreLinePatterns, hasTabmix } = opts;
  const text = document.getText();
  const errorDecorator: vscode.DecorationOptions[] = [];
  const tabmixDecorator: vscode.DecorationOptions[] = [];
  const decorators: vscode.DecorationOptions[][] = Array.from({ length: colorCount }, () => []);
  const ignoredLines = skipAllErrors
    ? new Set<number>()
    : collectIgnoredLines(document, text, ignoreLinePatterns);

  for (const match of text.matchAll(INDENT_RE)) {
    const [indent] = match;
    const start = document.positionAt(match.index);
    const checkErrors = !skipAllErrors && !ignoredLines.has(start.line);
    const tabCount = countTabs(indent);
    const spaceCount = indent.length - tabCount;

    if (checkErrors && hasTabmix && tabCount > 0 && spaceCount > 0) {
      tabmixDecorator.push({ range: wholeIndent(start, indent) });
    } else if (checkErrors && spaceCount % tabSize !== 0) {
      // Measured width is tabCount * tabSize + spaceCount; tabs never misalign it.
      errorDecorator.push({ range: wholeIndent(start, indent) });
    } else if (colorCount > 0) {
      pushIndentDecorations(start, indent, opts, decorators);
    }
  }

  return { decorators, errorDecorator, tabmixDecorator };
}

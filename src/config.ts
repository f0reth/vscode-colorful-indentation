import * as vscode from "vscode";

import { toGlobal } from "./decorations";
import type { Config, IndicatorStyle } from "./types";

export const CONFIG_SECTION = "colorfulIndentation";

export const logger = {
  warn: (msg: string) => console.warn(msg),
};

/** Raw setting values, as stored in settings.json. */
export interface Settings {
  errorColor: string;
  tabmixColor: string;
  colorOnWhiteSpaceOnly: boolean;
  indicatorStyle: string;
  lightIndicatorStyleLineWidth: number;
  colors: string[];
  ignoreLinePatterns: string[];
  updateDelay: number;
  includedLanguages: string[];
  excludedLanguages: string[];
  ignoreErrorLanguages: string[];
}

/** Must match contributes.configuration in package.json (checked by config.test.ts). */
export const DEFAULTS: Readonly<Settings> = {
  errorColor: "rgba(128,32,32,0.3)",
  tabmixColor: "",
  colorOnWhiteSpaceOnly: false,
  indicatorStyle: "classic",
  lightIndicatorStyleLineWidth: 1,
  colors: [
    "rgba(255,255,64,0.07)",
    "rgba(127,255,127,0.07)",
    "rgba(255,127,255,0.07)",
    "rgba(79,236,236,0.07)",
  ],
  ignoreLinePatterns: ["/[ \t]* [*]/g", "/[ \t]+[/]{2}/g"],
  updateDelay: 100,
  includedLanguages: [],
  excludedLanguages: ["plaintext"],
  ignoreErrorLanguages: ["markdown"],
};

/**
 * Turns "/source/flags" or a bare source string into a RegExp. Every result
 * carries the g flag, so computeDecorations can use it with matchAll as is.
 */
export function parseIgnoreLinePatterns(patterns: string[]): RegExp[] {
  return patterns
    .map((pattern): RegExp | null => {
      const regParts = pattern.match(/^\/(.*?)\/([gim]*)$/);
      try {
        return toGlobal(regParts ? new RegExp(regParts[1], regParts[2]) : new RegExp(pattern));
      } catch {
        logger.warn(`[colorful-indentation] Invalid ignoreLinePattern: ${pattern}`);
        return null;
      }
    })
    .filter((x): x is RegExp => x !== null);
}

function toIndicatorStyle(raw: string): IndicatorStyle {
  return raw === "light" ? "light" : "classic";
}

export function loadConfig(): Config {
  const cfg = vscode.workspace.getConfiguration(CONFIG_SECTION);
  const get = <K extends keyof Settings>(key: K): Settings[K] =>
    cfg.get<Settings[K]>(key, DEFAULTS[key]);

  return {
    errorColor: get("errorColor"),
    tabmixColor: get("tabmixColor"),
    colorOnWhiteSpaceOnly: get("colorOnWhiteSpaceOnly"),
    indicatorStyle: toIndicatorStyle(get("indicatorStyle")),
    lightIndicatorStyleLineWidth: get("lightIndicatorStyleLineWidth"),
    colors: get("colors"),
    ignoreLinePatterns: parseIgnoreLinePatterns(get("ignoreLinePatterns")),
    updateDelay: get("updateDelay"),
    includedLanguages: get("includedLanguages"),
    excludedLanguages: get("excludedLanguages"),
    ignoreErrorLanguages: get("ignoreErrorLanguages"),
  };
}

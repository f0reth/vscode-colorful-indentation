import type { Config, DecorationsOptions } from "./types";

export const DEFAULT_TAB_SIZE = 4;

export function isLanguageEnabled(
  languageId: string,
  cfg: Pick<Config, "includedLanguages" | "excludedLanguages">,
): boolean {
  const { includedLanguages, excludedLanguages } = cfg;
  if (includedLanguages.length > 0 && !includedLanguages.includes(languageId)) {
    return false;
  }
  return !excludedLanguages.includes(languageId);
}

export function shouldSkipErrors(languageId: string, ignoreErrorLanguages: string[]): boolean {
  return ignoreErrorLanguages.includes("*") || ignoreErrorLanguages.includes(languageId);
}

/** TextEditorOptions.tabSize as a usable width: "auto", missing or invalid values fall back. */
export function resolveTabSize(raw: number | string | undefined): number {
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_TAB_SIZE;
}

export function buildDecorationsOptions(
  cfg: Pick<
    Config,
    "colors" | "colorOnWhiteSpaceOnly" | "ignoreErrorLanguages" | "ignoreLinePatterns"
  >,
  languageId: string,
  tabSize: number,
  hasTabmix: boolean,
): DecorationsOptions {
  return {
    tabSize,
    colorCount: cfg.colors.length,
    colorOnWhiteSpaceOnly: cfg.colorOnWhiteSpaceOnly,
    skipAllErrors: shouldSkipErrors(languageId, cfg.ignoreErrorLanguages),
    ignoreLinePatterns: cfg.ignoreLinePatterns,
    hasTabmix,
  };
}

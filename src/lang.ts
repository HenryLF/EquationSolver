// Language detection. Kept apart from i18n.ts (which re-exports everything
// here) so that store.ts and i18n.ts do not import each other.

export type Lang = "en" | "fr";
export const LANG_STORAGE_KEY = "solver.lang";

export function pickLang(languages: readonly string[]): Lang {
  for (const language of languages) {
    const lower = language.toLowerCase();
    if (lower.startsWith("fr")) return "fr";
    if (lower.startsWith("en")) return "en";
  }
  return "en";
}

export function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "en" || saved === "fr") return saved;
  } catch {
    // No storage (private browsing, tests): fall through to the browser.
  }
  if (typeof navigator === "undefined") return "en";
  const languages = navigator.languages;
  if (languages && languages.length > 0) return pickLang(languages);
  return pickLang(navigator.language ? [navigator.language] : []);
}

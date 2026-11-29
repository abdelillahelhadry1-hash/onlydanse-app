// The languages OnlyDanse supports. English is the default everywhere:
// place names, search and new profiles all start in English, and the user
// can switch to one of these at onboarding or from dashboard settings.
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
  { code: "es", label: "Español" },
  { code: "zh", label: "中文 (Chinese)" },
  { code: "ja", label: "日本語 (Japanese)" },
  { code: "ko", label: "한국어 (Korean)" },
  { code: "de", label: "Deutsch (German)" },
] as const;

export const DEFAULT_LANGUAGE = "en";

// Accepts stored values like "en-GB", "English" or "pt" and returns a
// supported language code, defaulting to English.
export function normalizeLanguage(code: string | null | undefined): string {
  const raw = (code ?? "").trim().toLowerCase();
  if (!raw) return DEFAULT_LANGUAGE;
  const byLabel = SUPPORTED_LANGUAGES.find(
    (l) => l.label.toLowerCase() === raw || l.label.toLowerCase().startsWith(raw + " ")
  );
  if (byLabel) return byLabel.code;
  const c = raw.split("-")[0];
  return SUPPORTED_LANGUAGES.some((l) => l.code === c) ? c : DEFAULT_LANGUAGE;
}

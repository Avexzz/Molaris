import { useCallback } from "react";
import { usePreferences, type Language } from "@/lib/preferences";
import { en, type Dictionary } from "./en";
import { pt } from "./pt";

export type { Language };

export const DICTIONARIES: Record<Language, Dictionary> = { en, pt };

export function useTranslation() {
  const [prefs, setPrefs] = usePreferences();
  const dict = DICTIONARIES[prefs.language];

  const t = useCallback(<T>(selector: (d: Dictionary) => T): T => selector(dict), [dict]);

  const setLanguage = useCallback((language: Language) => setPrefs({ language }), [setPrefs]);

  return { t, lang: prefs.language, setLanguage };
}

export type { Dictionary };

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Appearance, useColorScheme } from "react-native";
import { storage } from "@/src/utils/storage";
import { ThemeColors, ThemeMode, lightColors, darkColors } from "@/src/theme/tokens";

type ThemePreference = "system" | "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  preference: ThemePreference;
  colors: ThemeColors;
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_KEY = "ff_theme_pref_v1";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      const raw = await storage.getItem<string>(THEME_KEY, "system");
      if (raw === "light" || raw === "dark" || raw === "system") {
        setPreferenceState(raw);
      }
      setHydrated(true);
    })();
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    storage.setItem(THEME_KEY, p);
  }, []);

  const mode: ThemeMode =
    preference === "system" ? (system === "light" ? "light" : "dark") : preference;
  const colors = mode === "dark" ? darkColors : lightColors;

  if (!hydrated) return null;

  return (
    <ThemeContext.Provider value={{ mode, preference, colors, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

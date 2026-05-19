export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  error: string;
  success: string;
  warning: string;
  info: string;
  accent: string;
  overlay: string;
}

export const lightColors: ThemeColors = {
  background: "#F6F7F5",
  surface: "#FFFFFF",
  surfaceAlt: "#F0F2EE",
  primary: "#00674F",
  primarySoft: "#D7EFE2",
  secondary: "#E8F5E9",
  textPrimary: "#0A0A0A",
  textSecondary: "#52525B",
  textMuted: "#9CA3AF",
  border: "#E4E4E7",
  error: "#EF4444",
  success: "#10B981",
  warning: "#F59E0B",
  info: "#3B82F6",
  accent: "#50C878",
  overlay: "rgba(0,0,0,0.45)",
};

export const darkColors: ThemeColors = {
  background: "#09090B",
  surface: "#141416",
  surfaceAlt: "#1C1C1F",
  primary: "#50C878",
  primarySoft: "#0F3F2C",
  secondary: "#064E3B",
  textPrimary: "#FAFAFA",
  textSecondary: "#A1A1AA",
  textMuted: "#71717A",
  border: "#27272A",
  error: "#F87171",
  success: "#34D399",
  warning: "#FBBF24",
  info: "#60A5FA",
  accent: "#50C878",
  overlay: "rgba(0,0,0,0.65)",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
};

export const typography = {
  h1: { fontSize: 32, fontWeight: "800" as const, letterSpacing: -0.5 },
  h2: { fontSize: 26, fontWeight: "700" as const, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontWeight: "700" as const, letterSpacing: -0.2 },
  h4: { fontSize: 17, fontWeight: "600" as const },
  body: { fontSize: 15, fontWeight: "400" as const },
  small: { fontSize: 13, fontWeight: "400" as const },
  tiny: { fontSize: 11, fontWeight: "500" as const, letterSpacing: 0.6 },
  overline: { fontSize: 11, fontWeight: "700" as const, letterSpacing: 1.4 },
};

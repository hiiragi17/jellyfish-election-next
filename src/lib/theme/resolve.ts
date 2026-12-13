/** 昼・夕方・夜の判定(元: design/mock/theme.js)。 */
export type ThemeName = "day" | "dusk" | "night";
export type ThemeMode = "auto" | ThemeName;

export const THEME_MODES: readonly ThemeMode[] = ["auto", "day", "dusk", "night"];
export const THEME_STORAGE_KEY = "jf-theme-mode";

/** 6:00–15:59 昼、16:00–18:59 夕方、それ以外 夜。 */
export function themeFromHour(hour: number): ThemeName {
  if (hour >= 6 && hour < 16) return "day";
  if (hour >= 16 && hour < 19) return "dusk";
  return "night";
}

export function resolveTheme(mode: ThemeMode, now: Date = new Date()): ThemeName {
  return mode === "auto" ? themeFromHour(now.getHours()) : mode;
}

/** 手動切り替えの順番: 自動 → 昼 → 夕方 → 夜 → 自動 */
export function nextMode(mode: ThemeMode): ThemeMode {
  return THEME_MODES[(THEME_MODES.indexOf(mode) + 1) % THEME_MODES.length];
}

export function isThemeMode(value: unknown): value is ThemeMode {
  return typeof value === "string" && (THEME_MODES as readonly string[]).includes(value);
}

/**
 * 手で選んだテーマが効くのは管理画面(`/admin` 以下)だけ(#73)。公開側はいつも時刻で決める。
 * 判定は init-script.ts と同じ(テストで一致を確認している)。
 */
export function isAdminPath(pathname: string | null | undefined): boolean {
  return pathname === "/admin" || (pathname ?? "").startsWith("/admin/");
}

export const THEME_LABELS: Record<ThemeName, string> = {
  day: "昼",
  dusk: "夕方",
  night: "夜",
};

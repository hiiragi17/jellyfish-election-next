"use client";

import { useTheme } from "./ThemeProvider";
import { THEME_LABELS, nextMode, type ThemeMode } from "@/lib/theme/resolve";

function modeLabel(mode: ThemeMode, theme: keyof typeof THEME_LABELS | null) {
  if (mode === "auto") return theme ? `自動(${THEME_LABELS[theme]})` : "自動";
  return THEME_LABELS[mode];
}

/** 自動 → 昼 → 夕方 → 夜 の順に切り替えるボタン。 */
export function ThemeToggle() {
  const { mode, theme, cycleMode } = useTheme();
  const current = modeLabel(mode, theme);
  const next = modeLabel(nextMode(mode), null);
  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={cycleMode}
      aria-label={`表示の時間帯: ${current}。押すと${next}に切り替え`}
    >
      <span aria-hidden="true">{current}</span>
    </button>
  );
}

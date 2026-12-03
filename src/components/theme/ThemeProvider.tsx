"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  THEME_STORAGE_KEY,
  isThemeMode,
  nextMode,
  resolveTheme,
  type ThemeMode,
  type ThemeName,
} from "@/lib/theme/resolve";

type ThemeContextValue = {
  mode: ThemeMode;
  /** 実際に表示しているテーマ(自動のときは時刻で決まった結果)。マウント前は null */
  theme: ThemeName | null;
  cycleMode: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return isThemeMode(stored) ? stored : "auto";
  } catch {
    return "auto";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // サーバーと最初の描画を揃えるため、保存値はマウント後に読む(<html data-theme> は init-script が先に設定済み)
  const [mode, setMode] = useState<ThemeMode>("auto");
  const [theme, setTheme] = useState<ThemeName | null>(null);
  // 保存値を読み終えるまで data-theme を触らない(読む前の "auto" で上書きすると、手動で選んだテーマが一瞬ちらつく)
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 外部(localStorage)の値をマウント後に反映する
    setMode(readStoredMode());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const apply = () => {
      const next = resolveTheme(mode);
      document.documentElement.setAttribute("data-theme", next);
      setTheme(next);
    };
    apply();
    const id = window.setInterval(apply, 60_000);
    return () => window.clearInterval(id);
  }, [mode, ready]);

  const cycleMode = useCallback(() => {
    setMode((current) => {
      const next = nextMode(current);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // 保存できなくても切り替えは動く
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ mode, theme, cycleMode }), [mode, theme, cycleMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme は ThemeProvider の中で使ってください");
  return ctx;
}

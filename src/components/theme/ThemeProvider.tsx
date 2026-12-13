"use client";

import { usePathname } from "next/navigation";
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
  isAdminPath,
  isThemeMode,
  nextMode,
  resolveTheme,
  type ThemeMode,
  type ThemeName,
} from "@/lib/theme/resolve";

type ThemeContextValue = {
  /** 管理画面では保存した選択、公開側ではいつも "auto" */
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

/**
 * 手で選んだテーマ(storedMode)が効くのは管理画面だけ(#73)。公開側は保存値があっても時刻で決める。
 * 画面遷移で管理画面と公開側を行き来しても、そのつど切り替わる。
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const isAdmin = isAdminPath(usePathname());
  // サーバーと最初の描画を揃えるため、保存値はマウント後に読む(<html data-theme> は init-script が先に設定済み)
  const [storedMode, setMode] = useState<ThemeMode>("auto");
  const mode: ThemeMode = isAdmin ? storedMode : "auto";
  const [theme, setTheme] = useState<ThemeName | null>(null);
  // どちら側(管理画面か公開側か)として準備を終えたか。今いる側と揃うまで data-theme を触らない
  // (読む前の "auto" で上書きすると、手動で選んだテーマが一瞬ちらつく)
  const [preparedFor, setPreparedFor] = useState<boolean | null>(null);
  const ready = preparedFor === isAdmin;

  useEffect(() => {
    // 保存値を読むのは管理画面だけ。公開側では localStorage に触らない(#73)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 外部(localStorage)の値をマウント後に反映する
    if (isAdmin) setMode(readStoredMode());
    setPreparedFor(isAdmin);
  }, [isAdmin]);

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

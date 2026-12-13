import type { Metadata } from "next";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

/** 管理画面(#13)。公開側からはリンクしない。検索にも載せない。 */
export const metadata: Metadata = {
  title: "管理画面",
  robots: { index: false, follow: false },
};

/** 昼・夕方・夜を手で切り替えるボタンは管理画面にだけ置く(#73)。公開側は時刻で自動に変わるだけ。 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ThemeToggle />
    </>
  );
}

import type { Metadata } from "next";

/** 管理画面(#13)。公開側からはリンクしない。検索にも載せない。 */
export const metadata: Metadata = {
  title: "管理画面",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}

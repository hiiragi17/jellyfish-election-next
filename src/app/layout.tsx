import type { Metadata } from "next";
import { Zen_Maru_Gothic } from "next/font/google";
import "./globals.css";
import { SiteAnalytics } from "@/components/analytics/SiteAnalytics";
import { Ambient } from "@/components/jellyfish/Ambient";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { ThemeBackdrop } from "@/components/theme/ThemeBackdrop";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/site";
import { THEME_INIT_SCRIPT } from "@/lib/theme/init-script";

const zenMaruGothic = Zen_Maru_Gothic({
  weight: ["500", "700", "900"],
  subsets: ["latin"],
  display: "swap",
  // 日本語フォントは細かく分割されたファイルが数百あり、先読みすると最初の表示で 4MB 以上を取りに行ってしまう。
  // 先読みはせず、ページで使う文字を含むファイルだけをブラウザに取らせる(表示は代わりのフォントで先に出る)
  preload: false,
  variable: "--font-zen-maru-gothic",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // 各ページは「開票結果」のように名前だけ付け、ここで「| クラゲ総選挙」を足す
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title: SITE_NAME, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESCRIPTION },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme は描画前に init-script が付けるため、サーバーの出力との差を許す
    <html lang="ja" className={zenMaruGothic.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ThemeProvider>
          <ThemeBackdrop />
          <Ambient />
          <Header />
          {children}
          <Footer />
          <ThemeToggle />
        </ThemeProvider>
        <SiteAnalytics />
      </body>
    </html>
  );
}

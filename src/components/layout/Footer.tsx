import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <p>クラゲ総選挙 — クラゲの選抜メンバーを、みんなの投票で決めよう。</p>
      <nav aria-label="フッター">
        <Link href="/references" className="footer-link">
          参考サイト
        </Link>
      </nav>
    </footer>
  );
}

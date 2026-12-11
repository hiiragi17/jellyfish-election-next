import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/references", label: "参考サイト" },
  { href: "/credits", label: "写真のクレジット" },
  { href: "/terms", label: "利用規約" },
  { href: "/privacy", label: "プライバシーポリシー" },
] as const;

export function Footer() {
  return (
    <footer className="site-footer">
      <p>クラゲ総選挙 — クラゲの選抜メンバーを、みんなの投票で決めよう。</p>
      <nav aria-label="フッター">
        <ul className="footer-links">
          {FOOTER_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="footer-link">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActive } from "./nav";

export function Header() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link href="/" className="site-logo">
        クラゲ総選挙
      </Link>
      <nav aria-label="メインメニュー">
        <ul className="site-nav">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined}>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

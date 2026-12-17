"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";
import { NAV_ITEMS, isActive } from "./nav";

export function Header() {
  const pathname = usePathname();
  // スマホ幅だけで使う開閉(PC 幅では、CSS でボタンを隠し、ナビを常に出す)
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      setOpen(false);
      button.current?.focus();
    }
  };
  return (
    <header className="site-header" onKeyDown={onKeyDown}>
      <Link href="/" className="site-logo" onClick={() => setOpen(false)}>
        クラゲ総選挙
      </Link>
      <button type="button" ref={button} className="site-menu-btn" aria-label={open ? "メニューを閉じる" : "メニューを開く"} aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((v) => !v)}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && <div className="site-menu-shade" aria-hidden="true" onClick={() => setOpen(false)} />}
      <nav aria-label="メインメニュー" id="site-menu" className={open ? "site-menu is-open" : "site-menu"}>
        <ul className="site-nav">
          {NAV_ITEMS.map(({ href, label }) => {
            const active = isActive(pathname, href);
            return (
              <li key={href}>
                <Link href={href} aria-current={active ? "page" : undefined} className={active ? "is-active" : undefined} onClick={() => setOpen(false)}>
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

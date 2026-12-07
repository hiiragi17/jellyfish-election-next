import type { Metadata } from "next";
import Link from "next/link";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";

export const metadata: Metadata = { title: "ページが見つかりません" };

/** 404。迷子のクラゲ。 */
export default function NotFound() {
  return (
    <main className="vote-page status-page">
      <div className="bob status-art" aria-hidden="true">
        <Jellyfish color="#b9a4ff" tentacles={3} />
      </div>
      <p className="status-code">404</p>
      <h1 className="vote-title">
        ページが<wbr />
        見つかりません
      </h1>
      <p className="vote-lead">このクラゲは、どこかへ泳いでいったみたい。URL をもう一度確かめてね。</p>
      <div className="status-actions">
        <Link href="/" className="btn btn-main">
          トップへ戻る
        </Link>
        <Link href="/vote" className="btn btn-sub">
          投票する
        </Link>
      </div>
    </main>
  );
}

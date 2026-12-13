import type { Metadata } from "next";
import Link from "next/link";
import { JELLYFISHES } from "@/lib/db/seed/jellyfishes";
import { PHOTOS } from "@/lib/photos/photos";

export const metadata: Metadata = {
  title: "写真のクレジット",
  description: "クラゲ総選挙で使っている写真の作者とライセンスの一覧です。",
};

const NAMES = new Map(JELLYFISHES.map((j) => [j.slug, j.name]));

/** 写真のクレジット(#12)。使っている写真すべての作者・ライセンス・出典。 */
export default function CreditsPage() {
  return (
    <main className="vote-page references-page">
      <h1 className="vote-title">写真のクレジット</h1>
      <p className="vote-lead">
        クラゲの写真は、Wikimedia Commons で自由に使えるライセンスで公開されているものをお借りしています。どれも元の写真を縮小して使っています(一部は切り抜きや余白の追加もしています)。撮影したみなさんに感謝します。
      </p>
      {PHOTOS.length === 0 ? (
        <p className="vote-lead">いまは写真を使っていません。</p>
      ) : (
        <ul className="references-list credits-list">
          {PHOTOS.map((p) => (
            <li key={p.file} className="references-item">
              <Link href={`/vote/${p.slug}`} className="references-link">
                {NAMES.get(p.slug) ?? p.slug}
              </Link>
              <p className="references-note">
                作者: {p.credit.author} / ライセンス:{" "}
                {p.credit.licenseUrl ? (
                  <a href={p.credit.licenseUrl} target="_blank" rel="noopener noreferrer license">
                    {p.credit.license}
                    <span className="sr-only">(新しいタブで開きます)</span>
                  </a>
                ) : (
                  p.credit.license
                )}{" "}
                /{" "}
                <a href={p.credit.sourceUrl} target="_blank" rel="noopener noreferrer">
                  出典(Wikimedia Commons)
                  <span className="sr-only">(新しいタブで開きます)</span>
                </a>
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

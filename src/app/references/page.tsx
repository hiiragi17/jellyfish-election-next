import type { Metadata } from "next";
import { REFERENCE_GROUPS } from "./sites";

export const metadata: Metadata = {
  title: "参考サイト",
  description: "クラゲ総選挙の説明文を書くときに参考にしたサイトの一覧です。",
};

/** 参考サイト(旧「参考文献」)。 */
export default function ReferencesPage() {
  return (
    <main className="vote-page references-page">
      <h1 className="vote-title">参考サイト</h1>
      <p className="vote-lead">
        クラゲの説明は、次のサイトを参考にして自分の言葉で書いています。くわしく知りたくなったら、ぜひのぞいてみてください。
      </p>
      {REFERENCE_GROUPS.map((group) => (
        <section key={group.heading} className="references-group">
          <h2 className="references-heading">{group.heading}</h2>
          <ul className="references-list">
            {group.sites.map((site) => (
              <li key={site.url} className="references-item">
                <a href={site.url} target="_blank" rel="noopener noreferrer" className="references-link">
                  {site.name}
                  <span className="sr-only">(新しいタブで開きます)</span>
                </a>
                <p className="references-note">{site.note}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}

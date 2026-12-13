import type { Metadata } from "next";
import Link from "next/link";
import { DAILY_VOTES } from "@/lib/vote/cast";

export const metadata: Metadata = {
  title: "利用規約",
  description: "クラゲ総選挙を使うときの約束ごとです。",
};

/** 利用規約(静的)。 */
export default function TermsPage() {
  return (
    <main className="vote-page legal-page">
      <h1 className="vote-title">利用規約</h1>
      <p className="vote-lead">クラゲ総選挙(このサイト)を使うときの約束ごとです。使った時点で、この規約に同意したものとします。</p>

      <section className="legal-section">
        <h2>このサイトについて</h2>
        <p>
          クラゲの魅力を知ってもらうための、個人が運営する非公式の人気投票サイトです。水族館や研究機関などとは関係ありません。
        </p>
      </section>

      <section className="legal-section">
        <h2>投票のルール</h2>
        <ul>
          <li>投票は1日{DAILY_VOTES}票まで。同じクラゲに何票入れても構いません。日付は日本時間の0時に切り替わります。</li>
          <li>プログラムによる自動投票や、Cookie を消して何度も投票するなど、ルールをすり抜ける投票はやめてください。</li>
          <li>不正だと判断した票は、集計から除くことがあります。</li>
          <li>
            重複を防ぐために Cookie と IP アドレス(ハッシュにしたもの)を使います。くわしくは
            <Link href="/privacy">プライバシーポリシー</Link>をご覧ください。
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>コメントのルール</h2>
        <ul>
          <li>コメントは、だれでも見られる場所に出ます。名前・住所・連絡先など、自分や他人の個人情報は書かないでください。</li>
          <li>人を傷つける言葉、差別、宣伝、URL、同じ内容の連投は書かないでください。</li>
          <li>ルールに合わないと判断したコメントは、予告なく消すことがあります。くり返す場合は、その人や回線から書きこめないようにすることがあります。</li>
          <li>不適切な言葉を含むコメントは、書きこめないことがあります。</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>禁止していること</h2>
        <ul>
          <li>サイトに大量のアクセスを送るなど、運営をじゃまする行為</li>
          <li>サイトの仕組みのすき間を突いて、結果をゆがめる行為</li>
          <li>法律や公序良俗に反する行為</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>クラゲの説明について</h2>
        <p>
          説明文は<Link href="/references">参考サイト</Link>
          をもとに、できるだけ正しく書くようにしていますが、まちがいが含まれることがあります。
          海でクラゲを見かけても、さわらないでください。刺されたときは、説明文ではなく医療機関の指示に従ってください。
        </p>
      </section>

      <section className="legal-section">
        <h2>結果とサイトの運営について</h2>
        <ul>
          <li>投票結果は楽しむためのもので、クラゲの優劣を決めるものではありません。</li>
          <li>予告なく、サイトの内容を変えたり、止めたりすることがあります。</li>
          <li>このサイトを使ったことや、リンク先のサイトで起きたことによる損害について、運営者は責任を負いません。</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>規約の変更</h2>
        <p>この規約は、必要に応じて変えることがあります。変えたときは、このページで知らせます。</p>
      </section>

      <p className="legal-date">2026年12月8日 制定 / 2026年12月12日 改定(コメントのルールを追加) / 2026年12月13日 改定(書きこめなくする場合を追加)</p>
    </main>
  );
}

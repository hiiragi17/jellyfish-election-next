import Link from "next/link";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { JELLYFISH_COLORS } from "@/components/jellyfish/palette";
import type { ElectionStatus } from "@/lib/election/period";

function Badge({ status }: { status: ElectionStatus }) {
  if (status.kind === "open") return <span className="home-badge">{status.title} 開催中</span>;
  if (status.kind === "upcoming") return <span className="home-badge">{status.title} まもなく開催</span>;
  if (status.kind === "ended") return <span className="home-badge">{status.title} 投票終了</span>;
  return null;
}

/** ヒーロー下の一行。開催中は開票までの日数、始まる前は開始までの日数、終わったあとは結果への案内。 */
function Note({ status }: { status: ElectionStatus }) {
  const limit = "1日3票まで";
  if (status.kind === "open") {
    return (
      <p className="home-note">
        {status.daysToResult <= 1 ? (
          <>きょうが投票の最終日</>
        ) : (
          <>
            開票まで あと <strong className="home-note-num">{status.daysToResult}</strong> 日
          </>
        )}
        {"\u3000/\u3000"}
        {limit}
      </p>
    );
  }
  if (status.kind === "upcoming") {
    return (
      <p className="home-note">
        投票開始まで あと <strong className="home-note-num">{status.daysToStart}</strong> 日{"\u3000/\u3000"}
        {limit}
      </p>
    );
  }
  if (status.kind === "ended") return <p className="home-note">投票は終わりました。結果は「開票結果」で見られます。</p>;
  return <p className="home-note">{limit}</p>;
}

export function Hero({ status }: { status: ElectionStatus }) {
  return (
    <section className="home-section home-hero">
      <div className="home-hero-text">
        <Badge status={status} />
        <h1 className="home-title">
          クラゲ
          <br />
          総選挙
        </h1>
        <p className="home-lead">
          ふわふわ漂う、わたしの推しクラゲ。
          <br />
          選抜メンバー上位を、みんなの投票で決めよう！
        </p>
        <div className="home-cta">
          <Link className="btn btn-main" href="/vote">
            推しに投票する
          </Link>
          <Link className="btn btn-sub" href="/ranking">
            いまの順位を見る
          </Link>
        </div>
        <Note status={status} />
      </div>
      <div className="home-hero-art" aria-hidden="true">
        <div className="bob hero-jf hero-jf-main">
          <Jellyfish color={JELLYFISH_COLORS.pink} tentacles={5} blush />
        </div>
        <div className="bob hero-jf hero-jf-left" style={{ animationDelay: "-2.5s", animationDuration: "8s" }}>
          <Jellyfish color={JELLYFISH_COLORS.lilac} delay={-1} />
        </div>
        <div className="bob hero-jf hero-jf-right" style={{ animationDelay: "-4s", animationDuration: "9s" }}>
          <Jellyfish color={JELLYFISH_COLORS.mint} delay={-2} />
        </div>
      </div>
    </section>
  );
}

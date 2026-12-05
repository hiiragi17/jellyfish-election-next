import Link from "next/link";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { JELLYFISH_COLORS } from "@/components/jellyfish/palette";

export function Hero() {
  return (
    <section className="home-section home-hero">
      <div className="home-hero-text">
        <span className="home-badge">第1回 開催中</span>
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
          <Link className="btn btn-sub" href="/results">
            いまの順位を見る
          </Link>
        </div>
        <p className="home-note">1日3票まで</p>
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

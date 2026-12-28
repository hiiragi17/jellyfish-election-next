import type { Metadata } from "next";
import { SharedTank } from "@/components/tank/SharedTank";
import { TankMaker } from "@/components/tank/TankMaker";
import { DEFAULT_TANK_NAME, tankTitle } from "@/lib/tank/config";
import { decodeShare } from "@/lib/tank/share";
import { getTankPageData } from "@/lib/cache/loaders";
import { SITE_NAME, siteUrl } from "@/lib/site";

/** 共有リンク用の固定の OGP 画像。作り方は docs/share.md */
const SHARED_OG_IMAGE = "/og/tank-shared.png";
const SHARED_OG_ALT = "クラゲ総選挙の水槽が届きました(クラゲが泳ぐ水槽のイラスト)";
const WINTER_OG_IMAGE = "/og/tank-shared-winter.png";
const WINTER_OG_ALT = "クラゲ総選挙の冬の水槽が届きました(オーロラと雪の水槽に、クラゲと雪だるまがいるイラスト)";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// クラゲが増えたら選べるようにしたいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

/** 共有リンクの値(`?t=`)。複数あるときは最初の 1 つ */
async function sharedValue(searchParams: SearchParams): Promise<string | undefined> {
  const t = (await searchParams).t;
  return Array.isArray(t) ? t[0] : t;
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const t = await sharedValue(searchParams);
  if (t === undefined) {
    return {
      title: "水槽をつくる",
      description: "クラゲ総選挙のクラゲから好きな子を選んで、自分だけの水槽をつくってながめよう。",
    };
  }
  // 共有リンクの中身は、ページの本体で検証する。ここでは名前だけを使い、検索には載せない
  const data = await getTankPageData();
  const shared = data.status === "ok" ? decodeShare(t, data.jellyfishes) : null;
  if (!shared) return { title: "水槽をつくる", robots: { index: false } };
  const title = tankTitle(shared.config.name);
  const description = `${SITE_NAME}で、クラゲの水槽をつくりました。`;
  // 水槽ごとの画像は作らず、共有リンク専用の固定の画像(ふつう・冬の2枚)を使う。
  // openGraph・twitter はレイアウトの値と浅くマージされる(丸ごと置き換わる)ので、残したい項目も書く
  const { water, snowfall, snowman } = shared.config;
  const winter = water === "aurora" || snowfall || snowman;
  const images = [{ url: winter ? WINTER_OG_IMAGE : SHARED_OG_IMAGE, width: 1200, height: 630, alt: winter ? WINTER_OG_ALT : SHARED_OG_ALT }];
  return {
    title,
    description,
    robots: { index: false },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "ja_JP", title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** 水槽づくり。クラゲをえらぶ → 水槽をととのえる → ながめる。`?t=` つきの共有リンクは、その水槽を「ながめる」だけ出す。 */
export default async function TankPage({ searchParams }: { searchParams: SearchParams }) {
  const [data, t] = await Promise.all([getTankPageData(), sharedValue(searchParams)]);

  if (data.status === "unavailable") {
    return (
      <main className="vote-page tk-page">
        <h1 className="vote-title">{DEFAULT_TANK_NAME}</h1>
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      </main>
    );
  }

  // 壊れたリンクや、中身のないリンクは、ふつうの水槽づくりに戻す
  const shared = t === undefined ? null : decodeShare(t, data.jellyfishes);
  return (
    <main className="vote-page tk-page">
      {shared ? (
        <SharedTank jellyfishes={data.jellyfishes} picks={shared.picks} config={shared.config} />
      ) : (
        // 見出しは、つけた名前に変わるので TankMaker の中に置く
        <TankMaker jellyfishes={data.jellyfishes} shareBase={siteUrl()} />
      )}
    </main>
  );
}

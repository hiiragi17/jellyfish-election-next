import { ImageResponse } from "next/og";
import type { RankedJellyfish } from "@/lib/db/queries";
import { SITE_NAME } from "@/lib/site";
import type { RankingPageData } from "@/lib/vote/page-data";
import { loadSubsetFont } from "./font";
import { DEFAULT_COLOR, FONT_NAME, JellyfishArt, OG_SIZE, SpeciesArt } from "./parts";

export const RANKING_OG_ALT = `${SITE_NAME}の開票結果カード(回の名前と上位3位のクラゲ・票数)`;

/** 画像に並べる最大の行数(同票で3位以内が多いときも、枠からはみ出さない) */
export const MAX_ROWS = 5;

export type RankingCardContent = {
  /** 回の名前。開票できる回がない・読めないときは null(サイト共通の中身にする) */
  title: string | null;
  open: boolean;
  total: number;
  /** 3位以内(同票は同順位)。多いときは MAX_ROWS まで */
  rows: Pick<RankedJellyfish, "slug" | "name" | "votes" | "rank" | "color">[];
  /** 3位以内で、画像に載せきれなかった数 */
  more: number;
};

const votesText = (n: number) => `${n.toLocaleString("ja-JP")}票`;

/** 開票結果から画像の中身を作る。票が入っていなければ順位は載せない。 */
export function rankingCardContent(data: RankingPageData): RankingCardContent {
  if (data.status !== "ready") return { title: null, open: false, total: 0, rows: [], more: 0 };
  const podium = data.total > 0 ? data.items.filter((i) => i.rank <= 3) : [];
  return {
    title: data.election.title,
    open: data.open,
    total: data.total,
    rows: podium.slice(0, MAX_ROWS).map(({ slug, name, votes, rank, color }) => ({ slug, name, votes, rank, color })),
    more: Math.max(0, podium.length - MAX_ROWS),
  };
}

function statusText(c: RankingCardContent): string {
  if (c.title === null) return "開票結果";
  if (c.total === 0) return "まだ票が入っていません";
  return c.open ? `途中経過(全${votesText(c.total)})` : `最終結果(全${votesText(c.total)})`;
}

/** 画像の文字(フォントを「使う文字だけ」取るために使う) */
export function rankingCardText(c: RankingCardContent): string {
  return [
    SITE_NAME,
    c.title ?? "",
    statusText(c),
    "位0123456789,票ほか匹",
    ...c.rows.map((r) => r.name),
  ].join("");
}

const ellipsis = { overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" } as const;

/** 開票結果の OGP 画像の中身。`withText` が false(フォントが取れなかった)なら、文字を描かない */
export function RankingCard({ withText, ...c }: RankingCardContent & { withText: boolean }) {
  const color = c.rows[0]?.color ?? DEFAULT_COLOR;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: "0 64px",
        gap: 48,
        background: `linear-gradient(135deg, ${color}, #5a56c9)`,
        fontFamily: FONT_NAME,
      }}
    >
      <div style={{ display: "flex", flex: "none", filter: "drop-shadow(0 0 24px rgba(255,255,255,0.55))" }}>
        {c.rows[0] ? <SpeciesArt slug={c.rows[0].slug} width={260} /> : <JellyfishArt color={color} width={260} />}
      </div>
      {withText ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
            padding: "40px 44px",
            borderRadius: 40,
            background: "rgba(18, 48, 90, 0.78)",
            color: "#fff",
          }}
        >
          <div style={{ display: "flex", fontSize: 28, color: "#ffd6ea" }}>{SITE_NAME}</div>
          <div style={{ display: "block", marginTop: 6, fontSize: 52, lineHeight: 1.2, ...ellipsis }}>
            {c.title ?? "開票結果"}
          </div>
          <div style={{ display: "flex", marginTop: 6, fontSize: 28, color: "#ffd6ea" }}>{statusText(c)}</div>
          {c.rows.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", marginTop: 20, gap: 10 }}>
              {c.rows.map((r, i) => {
                const big = r.rank === 1;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 16, fontSize: big ? 40 : 30 }}>
                    <div style={{ display: "flex", flex: "none", color: big ? "#ffe38f" : "#ffd6ea" }}>{r.rank}位</div>
                    <div style={{ display: "block", flex: 1, minWidth: 0, ...ellipsis }}>{r.name}</div>
                    <div style={{ display: "flex", flex: "none" }}>{votesText(r.votes)}</div>
                  </div>
                );
              })}
              {c.more > 0 ? (
                <div style={{ display: "flex", fontSize: 26, color: "#ffd6ea" }}>ほか{c.more}匹</div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** 開票結果(/ranking・/ranking/[slug])の OGP 画像を作る。slug がなければ、いちばん新しい回。 */
export async function renderRankingCard(
  load: (slug?: string) => Promise<RankingPageData>,
  slug?: string,
  loadFont: (text: string) => Promise<ArrayBuffer | null> = (text) => loadSubsetFont(text),
): Promise<ImageResponse> {
  const content = rankingCardContent(await load(slug));
  const font = await loadFont(rankingCardText(content));
  return new ImageResponse(<RankingCard {...content} withText={font !== null} />, {
    ...OG_SIZE,
    fonts: font ? [{ name: FONT_NAME, data: font, weight: 700, style: "normal" }] : undefined,
  });
}

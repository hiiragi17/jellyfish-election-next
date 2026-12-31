import { Omikuji } from "@/components/omikuji/Omikuji";
import { getElectionStatus, getTankPageData } from "@/lib/cache/loaders";
import { siteUrl } from "@/lib/site";

/** おみくじのページの中身。`/omikuji` と、共有された結果の `/omikuji/<結果>` で使う。`friend` は共有した人の結果の一文。 */
export async function OmikujiView({ friend }: { friend?: { year: string; rank: string; slug: string } }) {
  // クラゲの一覧は、水槽づくりと同じもの(同じキャッシュ)を使う
  const [data, status] = await Promise.all([getTankPageData(), getElectionStatus()]);

  const friendName = friend && data.status !== "unavailable" ? data.jellyfishes.find((j) => j.slug === friend.slug)?.name : undefined;

  return (
    <main className="vote-page omikuji-page">
      <h1 className="vote-title">クラゲおみくじ</h1>
      {data.status === "unavailable" || data.jellyfishes.length === 0 ? (
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <>
          {friend && friendName && (
            <p className="vote-lead">
              友だちの{friend.year}年の運勢は{friend.rank}、相棒は{friendName}。
            </p>
          )}
          <p className="vote-lead">引くと、今年の相棒クラゲと運勢が出ます。</p>
          <Omikuji
            jellyfishes={data.jellyfishes.map((j) => ({ slug: j.slug, name: j.name, summary: j.summary }))}
            votingOpen={status.kind === "open"}
            shareUrl={`${siteUrl()}/omikuji`}
          />
        </>
      )}
    </main>
  );
}

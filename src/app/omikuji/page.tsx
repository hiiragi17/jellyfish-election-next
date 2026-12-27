import type { Metadata } from "next";
import { Omikuji } from "@/components/omikuji/Omikuji";
import { getElectionStatus, getTankPageData } from "@/lib/cache/loaders";
import { jstYear } from "@/lib/omikuji/omikuji";

export const metadata: Metadata = {
  title: "クラゲおみくじ",
  description: "おみくじを引いて、今年の相棒クラゲと運勢を占おう。相棒が決まったら、投票で応援。",
};

// クラゲや回の状態が変わったら反映したいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

export default async function OmikujiPage() {
  // クラゲの一覧は、水槽づくりと同じもの(同じキャッシュ)を使う
  const [data, status] = await Promise.all([getTankPageData(), getElectionStatus()]);

  return (
    <main className="vote-page omikuji-page">
      <h1 className="vote-title">クラゲおみくじ</h1>
      {data.status === "unavailable" || data.jellyfishes.length === 0 ? (
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <>
          <p className="vote-lead">引くと、今年の相棒クラゲと運勢が出ます。</p>
          <Omikuji
            jellyfishes={data.jellyfishes.map((j) => ({ slug: j.slug, name: j.name, summary: j.summary }))}
            votingOpen={status.kind === "open"}
            // eslint-disable-next-line react-hooks/purity -- リクエストごとに描くページ
            serverYear={jstYear(Date.now())}
          />
        </>
      )}
    </main>
  );
}

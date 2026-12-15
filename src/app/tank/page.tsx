import type { Metadata } from "next";
import { TankMaker } from "@/components/tank/TankMaker";
import { getTankPageData } from "@/lib/cache/loaders";

export const metadata: Metadata = {
  title: "水槽をつくる",
  description: "クラゲ総選挙のクラゲから好きな子を選んで、自分だけの水槽をつくってながめよう。",
};

// クラゲが増えたら選べるようにしたいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

/** 水槽づくり。クラゲをえらぶ → 水槽をととのえる → ながめる。 */
export default async function TankPage() {
  const data = await getTankPageData();

  return (
    <main className="vote-page tk-page">
      <h1 className="vote-title">わたしのクラゲ水槽</h1>
      {data.status === "unavailable" ? (
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <>
          <p className="vote-lead">{data.jellyfishes.length}種類のクラゲから好きな子を選んで、水槽に入れてながめよう。</p>
          <TankMaker jellyfishes={data.jellyfishes} />
        </>
      )}
    </main>
  );
}

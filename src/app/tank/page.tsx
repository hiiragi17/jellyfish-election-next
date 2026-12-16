import type { Metadata } from "next";
import { TankMaker } from "@/components/tank/TankMaker";
import { DEFAULT_TANK_NAME } from "@/lib/tank/config";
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
      {data.status === "unavailable" ? (
        <>
          <h1 className="vote-title">{DEFAULT_TANK_NAME}</h1>
          <p className="vote-lead" role="status">
            ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
          </p>
        </>
      ) : (
        // 見出しは、つけた名前に変わるので TankMaker の中に置く
        <TankMaker jellyfishes={data.jellyfishes} />
      )}
    </main>
  );
}

import type { Metadata } from "next";
import { TankBuilder } from "@/components/tank/TankBuilder";
import { getTankPageData } from "@/lib/cache/loaders";

export const metadata: Metadata = {
  title: "水槽をつくる",
  description: "好きなクラゲを選んで、自分だけの水槽に入れてながめよう。",
};

// クラゲが増えたら載せたいので、ビルド時に作り置きしない
export const dynamic = "force-dynamic";

/** 水槽づくり。クラゲを選び、水槽をととのえて、ながめる。 */
export default async function TankPage() {
  const data = await getTankPageData();

  return (
    <main className="vote-page tk-page">
      <p className="tk-new">新機能</p>
      <h1 className="vote-title">わたしのクラゲ水槽</h1>
      <p className="vote-lead">
        {data.status === "ok"
          ? `${data.jellyfishes.length}種類のクラゲから好きな子を選んで、水槽に入れてながめよう。`
          : "好きなクラゲを選んで、水槽に入れてながめよう。"}
      </p>
      {data.status === "unavailable" ? (
        <p className="vote-lead" role="status">
          ただいま読み込めませんでした。少し待ってから、もう一度開いてね。
        </p>
      ) : (
        <TankBuilder jellyfishes={data.jellyfishes} />
      )}
    </main>
  );
}

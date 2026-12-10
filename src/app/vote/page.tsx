import type { Metadata } from "next";
import { VoteList } from "@/components/vote/VoteList";
import { getDb } from "@/lib/db";
import { siteUrl } from "@/lib/site";
import { loadVotePageData } from "@/lib/vote/page-data";

export const metadata: Metadata = { title: "投票する" };

// 票数は毎回その場で数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

export default async function VotePage() {
  const data = await loadVotePageData(getDb);

  return (
    <main className="vote-page">
      <h1 className="vote-title">推しに投票</h1>
      {data.status === "open" ? (
        <>
          <p className="vote-lead">気になるクラゲの「応援する」を押してね。1日3票まで、同じクラゲにも入れられます。</p>
          <VoteList items={data.items} siteUrl={siteUrl()} />
        </>
      ) : (
        <p className="vote-lead" role="status">
          {data.status === "closed"
            ? "いまは投票を受け付けていません。結果は「開票結果」から見られます。"
            : "ただいま読み込めませんでした。少し待ってから、もう一度開いてね。"}
        </p>
      )}
    </main>
  );
}

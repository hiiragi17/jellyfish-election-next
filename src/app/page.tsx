import { Hero } from "@/components/home/Hero";
import { HowTo } from "@/components/home/HowTo";
import { PhotoGallery } from "@/components/home/PhotoGallery";
import { TopRanking } from "@/components/home/TopRanking";
import { getDb } from "@/lib/db";
import { loadElectionStatus } from "@/lib/election/period";
import { loadRankingPageData } from "@/lib/vote/page-data";

// 開票までの日数と TOP3 は、開くたびに数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

export default async function Home() {
  const [status, ranking] = await Promise.all([loadElectionStatus(getDb), loadRankingPageData(getDb)]);
  return (
    <main>
      <Hero status={status} />
      <TopRanking data={ranking} />
      <PhotoGallery />
      <HowTo />
    </main>
  );
}

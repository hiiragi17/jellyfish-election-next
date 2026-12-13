import { Hero } from "@/components/home/Hero";
import { HowTo } from "@/components/home/HowTo";
import { PhotoGallery } from "@/components/home/PhotoGallery";
import { TopRanking } from "@/components/home/TopRanking";
import { getDb } from "@/lib/db";
import { loadElectionStatus } from "@/lib/election/period";
import { loadTodayPhotos } from "@/lib/photos/today";
import { loadRankingPageData } from "@/lib/vote/page-data";

// 開票までの日数・TOP3・今日のクラゲは、開くたびに数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

export default async function Home() {
  const [status, ranking, photos] = await Promise.all([
    loadElectionStatus(getDb),
    loadRankingPageData(getDb),
    loadTodayPhotos(getDb),
  ]);
  return (
    <main>
      <Hero status={status} />
      <TopRanking data={ranking} />
      <PhotoGallery photos={photos} />
      <HowTo />
    </main>
  );
}

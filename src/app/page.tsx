import { Hero } from "@/components/home/Hero";
import { HowTo } from "@/components/home/HowTo";
import { PhotoGallery } from "@/components/home/PhotoGallery";
import { TopRanking } from "@/components/home/TopRanking";
import { getElectionStatus, getRankingPageData, getTodayPhotos } from "@/lib/cache/loaders";

// ビルド時に作り置きしない(データは src/lib/cache/loaders.ts のキャッシュから。書きこむと捨てる)
export const dynamic = "force-dynamic";

export default async function Home() {
  const [status, ranking, photos] = await Promise.all([
    getElectionStatus(),
    getRankingPageData(),
    getTodayPhotos(),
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

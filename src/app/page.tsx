import { Hero } from "@/components/home/Hero";
import { HowTo } from "@/components/home/HowTo";
import { PhotoGallery } from "@/components/home/PhotoGallery";
import { TopRanking } from "@/components/home/TopRanking";
import { getDb } from "@/lib/db";
import { loadElectionStatus } from "@/lib/election/period";

// 開票までの日数は、その日の日付で数える(ビルド時に作り置きしない)
export const dynamic = "force-dynamic";

export default async function Home() {
  const status = await loadElectionStatus(getDb);
  return (
    <main>
      <Hero status={status} />
      <TopRanking />
      <PhotoGallery />
      <HowTo />
    </main>
  );
}

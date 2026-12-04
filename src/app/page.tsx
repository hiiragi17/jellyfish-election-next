import { Hero } from "@/components/home/Hero";
import { HowTo } from "@/components/home/HowTo";
import { PhotoGallery } from "@/components/home/PhotoGallery";
import { TopRanking } from "@/components/home/TopRanking";

export default function Home() {
  return (
    <main>
      <Hero />
      <TopRanking />
      <PhotoGallery />
      <HowTo />
    </main>
  );
}

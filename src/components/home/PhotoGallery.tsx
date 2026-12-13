import Image from "next/image";
import Link from "next/link";
import { PhotoCredit } from "@/components/photos/PhotoCredit";
import type { TodayPhoto } from "@/lib/photos/today";

/** 今日のクラゲ。写真のあるクラゲから、日替わりで3種(#12)。 */
export function PhotoGallery({ photos }: { photos: readonly TodayPhoto[] }) {
  return (
    <section className="home-section" aria-labelledby="today-jf">
      <h2 id="today-jf" className="home-h2">
        今日のクラゲ
      </h2>
      {photos.length === 0 ? (
        <p className="card photo-slot">写真を準備中です</p>
      ) : (
        <ul className="photo-grid">
          {photos.map((p) => (
            <li key={p.slug} className="card photo-card">
              <Link href={`/vote/${p.slug}`} className="photo-link">
                <span className="photo-frame">
                  <Image
                    src={`/jellyfish/${p.imageFile}`}
                    alt={p.imageAlt}
                    fill
                    sizes="(max-width: 900px) 100vw, 300px"
                    className="vote-photo-img"
                  />
                </span>
                <span className="photo-name">{p.name}</span>
              </Link>
              <PhotoCredit file={p.imageFile} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

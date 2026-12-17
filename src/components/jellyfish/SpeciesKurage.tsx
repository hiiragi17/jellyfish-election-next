import { Kurage } from "@/components/tank/Kurage";
import { lookOf } from "@/lib/tank/species";

/**
 * 図鑑・クラゲの詳細・開票結果に出す、種ごとのクラゲの絵(#111)。水槽づくりと同じ `Kurage`(形・飾り・色)を、`slug` から選ぶ。
 * 見た目データのない種は、水槽づくりと同じ `FALLBACK_LOOK`(ミズクラゲ形)になる。装飾の SVG なので読み上げない。
 */
export function SpeciesKurage({ slug, width, still = false, className }: { slug: string; width?: number; still?: boolean; className?: string }) {
  const look = lookOf(slug);
  return (
    <span className={["sp-kurage", className].filter(Boolean).join(" ")} style={width === undefined ? undefined : { width }}>
      <Kurage shape={look.shape} color={look.color} deco={look.deco.join(" ")} still={still} />
    </span>
  );
}

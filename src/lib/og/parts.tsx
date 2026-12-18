/** OGP 画像(next/og)で共通に使う大きさ・色・絵。 */

/** OGP 画像の大きさ(X・Facebook とも 1.91:1 の大きい画像で出る) */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

export const DEFAULT_COLOR = "#ff9ecb";
export const NAVY = "#12305a";
export const FONT_NAME = "Zen Maru Gothic";

import { Kurage } from "@/components/tank/Kurage";
import { lookOf } from "@/lib/tank/species";

/** 種ごとのクラゲの絵(水槽づくりと同じ形・飾り・色)。next/og は CSS を使えないので、色を直接書いた静止の絵にする(#111) */
export function SpeciesArt({ slug, width = 300 }: { slug: string; width?: number }) {
  const look = lookOf(slug);
  return <Kurage shape={look.shape} color={look.color} deco={look.deco.join(" ")} staticArt width={width} />;
}

/** 傘と触手(種が分からないときの、汎用のクラゲ。src/components/jellyfish/Jellyfish.tsx と同じ形) */
export function JellyfishArt({ color, width = 300 }: { color: string; width?: number }) {
  return (
    <svg width={width} height={(width * 280) / 200} viewBox="0 0 200 280">
      {["M62 128 C52 165 76 190 60 240", "M100 134 C108 175 90 205 102 265", "M140 128 C150 165 126 190 142 238"].map((d) => (
        <path key={d} d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      ))}
      <path
        d="M28 120 C28 56 66 20 100 20 C134 20 172 56 172 120 C160 128 152 122 142 130 C130 138 118 128 100 134 C82 128 70 138 58 130 C48 122 40 128 28 120 Z"
        fill={color}
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="2"
      />
      <ellipse cx="70" cy="52" rx="18" ry="9" transform="rotate(-25 70 52)" fill="#fff" opacity="0.6" />
      <circle cx="78" cy="88" r="5.5" fill={NAVY} />
      <circle cx="122" cy="88" r="5.5" fill={NAVY} />
      <path d="M92 98 Q100 108 108 98" fill="none" stroke={NAVY} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}


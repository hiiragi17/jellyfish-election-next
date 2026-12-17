import type { CSSProperties, SVGAttributes } from "react";
import type { KurageShape } from "@/lib/tank/species";

/**
 * 水槽・選択カード・紹介カード・図鑑・開票結果・OGP 画像で共通に使うクラゲの絵(#90, #111)。
 * 形は `design/mock/Kurage.dc.html` と同じ。13 種類を `shape` で切り替える。
 * 装飾の SVG なので `aria-hidden`。名前は、囲む `<button>` などの側で付ける。
 *
 * `staticArt` を付けると、CSS(クラス・変数・アニメーション)に頼らない静止の SVG になる。
 * OGP 画像(`next/og`)は CSS を使えないので、同じ形の定義から、色を直接書いた絵を出す(形の定義は、ここだけ)。
 */
export type KurageProps = {
  shape: KurageShape;
  color: string;
  /** スペース区切りの飾り(例: "stripes mane")。 */
  deco?: string;
  /** true で動かさない(選択カードなど)。 */
  still?: boolean;
  /** true で CSS に頼らない静止の SVG にする(OGP 画像用。`width` が要る)。 */
  staticArt?: boolean;
  /** `staticArt` のときの幅(px)。高さは縦横比(200:280)で決まる。 */
  width?: number;
};

type Vars = CSSProperties & { "--c": string };

const BELLS = {
  normal: "M50 110 C50 60 72 38 100 38 C128 38 150 60 150 110 C130 116 70 116 50 110 Z",
  tall: "M62 132 C58 70 76 28 100 28 C124 28 142 70 138 132 C120 138 80 138 62 132 Z",
  flat: "M28 102 C28 72 62 58 100 58 C138 58 172 72 172 102 C140 108 60 108 28 102 Z",
};
const RIM_COLORS = { brown: "#a0703a", violet: "#6d4fd0" };

/** `globals.css` の `.kg .xxx` と同じ見た目(静止の絵では、クラスの代わりに属性として書く)。変えるときは両方そろえる */
const CLASS_STYLE: Readonly<Record<string, CSSProperties>> = {
  bell: { fill: "var(--c)", fillOpacity: 0.82, stroke: "rgba(255,255,255,.75)", strokeWidth: 2 },
  clear: { fill: "var(--c)", fillOpacity: 0.3, stroke: "var(--c)", strokeWidth: 2.5 },
  tn: { fill: "none", stroke: "var(--c)", strokeWidth: 2.2, strokeLinecap: "round", opacity: 0.8 },
  arm: { fill: "none", stroke: "var(--c)", strokeWidth: 11, strokeLinecap: "round", opacity: 0.5 },
  lump: { fill: "var(--c)", fillOpacity: 0.7, stroke: "rgba(255,255,255,.6)", strokeWidth: 1.5 },
  mark: { fill: "none", stroke: "rgba(255,255,255,.85)", strokeWidth: 4 },
  dark: { fill: "none", stroke: "rgba(60,10,30,.3)", strokeWidth: 6, strokeLinecap: "round" },
  dot: { fill: "#fff", fillOpacity: 0.75 },
  comb: { fill: "none", stroke: "#7ff3ff", strokeWidth: 4, strokeLinecap: "round", strokeDasharray: "2 5" },
};
/** 静止の絵に属性として移すもの(動きの `animation*` などは捨てる) */
const ATTR_KEYS = ["fill", "fillOpacity", "stroke", "strokeOpacity", "strokeWidth", "strokeLinecap", "strokeDasharray", "opacity"] as const;

/** ギンカクラゲの触手(円盤の縁から外へ放射状)。内側の端と外側の端の座標 */
const RAYS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2;
  const r = (v: number) => Math.round(v * 10) / 10;
  return [r(100 + Math.cos(a) * 40), r(140 + Math.sin(a) * 40), r(100 + Math.cos(a) * (i % 2 ? 78 : 88)), r(140 + Math.sin(a) * (i % 2 ? 78 : 88))] as const;
});

const delay = (s: string): CSSProperties => ({ animationDelay: s });
const sw = (w: number): CSSProperties => ({ strokeWidth: w });

/** 要素に付ける属性。画面では `className` + `style`、静止の絵では色を直接書いた属性にする。 */
function makeAttrs(color: string, staticArt: boolean) {
  return (cls?: string, style?: CSSProperties): SVGAttributes<SVGElement> => {
    if (!staticArt) return { className: cls, style };
    const merged: Record<string, unknown> = { ...(cls ? CLASS_STYLE[cls] : undefined), ...style };
    const attrs: Record<string, unknown> = {};
    for (const key of ATTR_KEYS) {
      const v = merged[key];
      if (v !== undefined) attrs[key] = typeof v === "string" ? v.replaceAll("var(--c)", color) : v;
    }
    return attrs as SVGAttributes<SVGElement>;
  };
}

export function Kurage({ shape, color, deco = "", still = false, staticArt = false, width }: KurageProps) {
  const k = makeAttrs(color, staticArt);
  const tokens = new Set(deco.split(/\s+/).filter(Boolean));
  const has = (k: string) => (tokens.has(k) ? 1 : 0);
  const rim = tokens.has("rim-violet") ? "violet" : tokens.has("rim-brown") ? "brown" : null;
  const rimColor = rim ? RIM_COLORS[rim] : "transparent";
  const rimO = rim ? 1 : 0;
  const hBell = tokens.has("tall") ? BELLS.tall : tokens.has("flat") ? BELLS.flat : BELLS.normal;
  const svgProps = staticArt
    ? { viewBox: "0 0 200 280", width, height: width === undefined ? undefined : (width * 280) / 200, "aria-hidden": true as const }
    : {
        className: still ? "kg kg-still" : "kg",
        viewBox: "0 0 200 280",
        style: { "--c": color } as Vars,
        "aria-hidden": true as const,
        focusable: false as const,
      };

  switch (shape) {
    case "nettle":
      return (
        <svg {...svgProps}>
          <g opacity={has("mane")}>
            <g {...k("sw", delay("-.3s"))}><path {...k("tn")} d="M46 110 C38 160 58 210 44 278 M66 114 C60 170 78 220 64 278 M86 116 C80 170 96 220 84 278" /></g>
            <g {...k("sw", delay("-1.7s"))}><path {...k("tn")} d="M114 116 C120 170 104 220 116 278 M134 114 C140 170 122 220 136 278 M154 110 C162 160 142 210 156 278" /></g>
          </g>
          <g {...k("sw", delay("-1s"))}><path {...k("tn")} d="M36 110 C28 170 48 220 34 278" /></g>
          <g {...k("sw", delay("-2.2s"))}><path {...k("tn")} d="M58 116 C52 172 70 224 56 276" /></g>
          <g {...k("sw", delay("-.6s"))}><path {...k("tn")} d="M142 116 C148 172 130 224 144 276" /></g>
          <g {...k("sw", delay("-1.4s"))}><path {...k("tn")} d="M164 110 C172 170 152 220 166 278" /></g>
          <g {...k("sw", delay("-.4s"))}><path {...k("arm")} d="M88 120 C76 165 102 200 84 256" /></g>
          <g {...k("sw", delay("-1.8s"))}><path {...k("arm")} d="M112 120 C124 165 98 205 116 266" /></g>
          <g {...k("sw", delay("-2.6s"))}><path {...k("arm")} d="M100 122 C94 175 112 215 98 276" /></g>
          <g {...k("pl")}>
            <path {...k("bell")} d="M30 112 C30 52 66 20 100 20 C134 20 170 52 170 112 C150 120 128 114 100 120 C72 114 50 120 30 112 Z" />
            <path {...k("dark")} opacity={has("stripes")} d="M100 26 L100 114 M100 26 L70 114 M100 26 L130 114 M100 26 L46 108 M100 26 L154 108" />
            <g opacity={has("spots")}>
              <circle {...k("dot")} cx="66" cy="78" r="4" /><circle {...k("dot")} cx="84" cy="56" r="4" /><circle {...k("dot")} cx="116" cy="56" r="4" /><circle {...k("dot")} cx="134" cy="78" r="4" /><circle {...k("dot")} cx="100" cy="88" r="4" /><circle {...k("dot")} cx="52" cy="100" r="3" /><circle {...k("dot")} cx="148" cy="100" r="3" />
            </g>
            <circle {...k(undefined, { fill: "#ffcf3f", fillOpacity: 0.9 })} opacity={has("yolk")} cx="100" cy="74" r="28" />
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.45 })} cx="72" cy="50" rx="16" ry="8" transform="rotate(-25 72 50)" />
          </g>
        </svg>
      );
    case "moon":
      return (
        <svg {...svgProps}>
          <g {...k("sw", delay("-.8s"))}><path {...k("arm", sw(8))} d="M88 126 C82 150 96 166 88 188" /></g>
          <g {...k("sw", delay("-2s"))}><path {...k("arm", sw(8))} d="M112 126 C118 150 104 168 112 192" /></g>
          <g {...k("pl")}>
            <path {...k("bell", { fillOpacity: 0.55 })} d="M14 120 C14 90 56 70 100 70 C144 70 186 90 186 120 C162 127 140 122 100 128 C60 122 38 127 14 120 Z" />
            <path {...k("tn")} d="M22 122 l-3 14 M34 125 l-2 14 M46 126 l-1 14 M58 126 l0 14 M70 126 l0 14 M82 127 l0 14 M94 128 l0 14 M106 128 l0 14 M118 127 l0 14 M130 126 l0 14 M142 126 l1 14 M154 126 l1 14 M166 125 l2 14 M178 122 l3 14" />
            <path {...k(undefined, { fill: "none", strokeWidth: 7, strokeLinecap: "round" })} opacity={rimO} d="M20 118 C60 128 140 128 180 118" stroke={rimColor} />
            <circle {...k("mark")} cx="82" cy="104" r="11" /><circle {...k("mark")} cx="118" cy="104" r="11" /><circle {...k("mark")} cx="100" cy="90" r="11" /><circle {...k("mark")} cx="100" cy="116" r="9" />
          </g>
        </svg>
      );
    case "root":
      return (
        <svg {...svgProps}>
          <g {...k("sw", delay("-1.2s"))}>
            <ellipse {...k("lump")} cx="76" cy="146" rx="16" ry="26" /><ellipse {...k("lump")} cx="124" cy="146" rx="16" ry="26" /><ellipse {...k("lump")} cx="100" cy="158" rx="18" ry="30" />
            <circle {...k("lump")} cx="84" cy="196" r="13" /><circle {...k("lump")} cx="116" cy="196" r="13" /><circle {...k("lump")} cx="100" cy="222" r="14" />
            <path {...k("arm", sw(6))} d="M86 206 C80 230 92 246 86 262 M114 206 C120 230 108 246 114 262" />
          </g>
          <g opacity={has("ruffle")}>
            <g {...k("sw", delay("-.7s"))}><path {...k("arm", sw(5))} d="M70 150 C40 176 64 206 44 238 C38 250 52 262 60 252 M130 150 C160 176 136 206 156 238 C162 250 148 262 140 252 M88 160 C76 196 96 220 82 252 M112 160 C124 196 104 220 118 252" /></g>
          </g>
          <g {...k("pl")}>
            <path {...k("bell")} d="M32 114 C32 52 66 24 100 24 C134 24 168 52 168 114 C140 124 60 124 32 114 Z" />
            <path {...k(undefined, { fill: "none", strokeWidth: 9, strokeLinecap: "round" })} opacity={rimO} d="M34 112 C60 124 140 124 166 112" stroke={rimColor} />
            <g opacity={has("spots")}>
              <circle {...k("dot")} cx="64" cy="82" r="5" /><circle {...k("dot")} cx="86" cy="56" r="5" /><circle {...k("dot")} cx="114" cy="56" r="5" /><circle {...k("dot")} cx="136" cy="82" r="5" /><circle {...k("dot")} cx="100" cy="90" r="5" /><circle {...k("dot")} cx="76" cy="100" r="4" /><circle {...k("dot")} cx="124" cy="100" r="4" /><circle {...k("dot")} cx="100" cy="40" r="4" />
            </g>
            <circle {...k(undefined, { fill: "#f5a623", fillOpacity: 0.85, stroke: "rgba(255,255,255,.7)", strokeWidth: 2 })} opacity={has("yolk")} cx="100" cy="66" r="30" />
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.45 })} cx="72" cy="52" rx="16" ry="8" transform="rotate(-25 72 52)" />
          </g>
        </svg>
      );
    case "upside":
      // サカサクラゲ(Cassiopea): 傘を下にして底に寝そべり、上に枝分かれした口腕をのばす。写真は、平たい円盤に放射状の筋と、白い房状の腕
      return (
        <svg {...svgProps}>
          <g {...k("rock")}>
            <path {...k("arm", sw(9))} d="M76 236 C66 214 78 196 66 172 M92 234 C88 210 98 190 90 160 M108 234 C112 210 102 190 110 160 M124 236 C134 214 122 196 134 172 M60 240 C44 224 50 206 38 190 M140 240 C156 224 150 206 162 190" />
            <circle {...k("lump")} cx="66" cy="168" r="11" /><circle {...k("lump")} cx="90" cy="156" r="12" /><circle {...k("lump")} cx="110" cy="156" r="12" /><circle {...k("lump")} cx="134" cy="168" r="11" />
            <circle {...k("lump")} cx="38" cy="186" r="10" /><circle {...k("lump")} cx="162" cy="186" r="10" />
            <circle {...k("lump")} cx="78" cy="180" r="8" /><circle {...k("lump")} cx="122" cy="180" r="8" /><circle {...k("lump")} cx="100" cy="170" r="9" />
          </g>
          <g {...k("pl")}>
            <ellipse {...k("bell")} cx="100" cy="246" rx="86" ry="20" />
            <path d="M100 246 L30 242 M100 246 L40 258 M100 246 L66 266 M100 246 L100 266 M100 246 L134 266 M100 246 L160 258 M100 246 L170 242 M100 246 L52 232 M100 246 L148 232" {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 2, opacity: 0.55 })} />
            <ellipse cx="100" cy="246" rx="34" ry="7" {...k(undefined, { fill: "#fff", opacity: 0.3 })} />
          </g>
        </svg>
      );
    case "box":
      return (
        <svg {...svgProps}>
          <g opacity={has("many")}>
            <g {...k("sw", delay("-.9s"))}><path {...k("tn")} d="M56 132 C46 180 64 220 50 276 M62 134 C58 190 74 230 64 278" /></g>
            <g {...k("sw", delay("-2.1s"))}><path {...k("tn")} d="M144 132 C154 180 136 220 150 276 M138 134 C142 190 126 230 136 278" /></g>
          </g>
          <g {...k("sw", delay("-.2s"))}><path {...k("tn", sw(3))} d="M52 130 C40 180 60 220 44 274" /></g>
          <g {...k("sw", delay("-1.4s"))}><path {...k("tn", sw(3))} d="M82 136 C76 190 92 230 80 276" /></g>
          <g {...k("sw", delay("-2.4s"))}><path {...k("tn", sw(3))} d="M118 136 C124 190 108 230 120 276" /></g>
          <g {...k("sw", delay("-.7s"))}><path {...k("tn", sw(3))} d="M148 130 C160 180 140 220 156 274" /></g>
          <g {...k("pl")}>
            <path {...k("clear", { fillOpacity: 0.4 })} d="M50 42 Q50 30 62 30 L138 30 Q150 30 150 42 L154 130 Q100 142 46 130 Z" />
            <path {...k(undefined, { fill: "none", stroke: "var(--c)", strokeOpacity: 0.5, strokeWidth: 2 })} d="M80 34 L76 132 M120 34 L124 132" />
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.45 })} cx="74" cy="52" rx="12" ry="6" />
          </g>
        </svg>
      );
    case "hydro":
      return (
        <svg {...svgProps}>
          <g opacity={has("dense")}>
            <g {...k("sw", delay("-.9s"))}><path {...k("tn", sw(1.2))} d="M44 112 C39 172 49 203 44 182 M58 112 C53 184 63 227 58 218 M72 112 C67 196 77 251 72 254 M86 112 C81 178 91 215 86 200 M100 112 C95 190 105 239 100 236 M114 112 C109 172 119 203 114 182 M128 112 C123 184 133 227 128 218 M142 112 C137 196 147 251 142 254" /></g>
            <g {...k("sw", delay("-2.1s"))}><path {...k("tn", sw(1.2))} d="M51 112 C46 178 56 215 51 200 M65 112 C60 190 70 239 65 236 M79 112 C74 172 84 203 79 182 M93 112 C88 184 98 227 93 218 M107 112 C102 196 112 251 107 254 M121 112 C116 178 126 215 121 200 M135 112 C130 190 140 239 135 236 M149 112 C144 172 154 203 149 182" /></g>
          </g>
          <g opacity={has("hair")}>
            <g {...k("sw", delay("-.5s"))}><path {...k("tn", sw(1.6))} d="M50 112 C44 160 58 200 48 250 M62 114 C58 170 70 210 62 262 M74 116 C70 170 82 214 74 268 M86 116 C84 170 94 214 88 270" /></g>
            <g {...k("sw", delay("-1.9s"))}><path {...k("tn", sw(1.6))} d="M150 112 C156 160 142 200 152 250 M138 114 C142 170 130 210 138 262 M126 116 C130 170 118 214 126 268 M114 116 C116 170 106 214 112 270" /></g>
          </g>
          <g {...k("sw", delay("-.3s"))}><path {...k("tn")} d="M54 108 C48 150 62 180 52 220 M70 112 C66 160 78 190 70 234" /></g>
          <g {...k("sw", delay("-1.5s"))}><path {...k("tn")} d="M130 112 C134 160 122 190 130 234 M146 108 C152 150 138 180 148 220" /></g>
          <g {...k("sw", delay("-2.3s"))}><path {...k("tn")} d="M86 114 C84 160 94 196 88 244 M114 114 C116 160 106 196 112 244" /></g>
          <path {...k(undefined, { fill: "none", stroke: "var(--c)", strokeWidth: 7, strokeLinecap: "round", opacity: 0.7 })} d="M100 70 L100 136" />
          <g {...k("pl")}>
            <path {...k("clear")} d={hBell} />
            <path {...k(undefined, { fill: "none", stroke: "#ff9a6a", strokeWidth: 5, strokeLinecap: "round", strokeOpacity: 0.8 })} opacity={has("cross")} d="M70 64 L130 104 M130 64 L70 104" />
            <ellipse {...k(undefined, { fill: "#e23b4f", fillOpacity: 0.85 })} opacity={has("core")} cx="100" cy="82" rx="18" ry="22" />
            <g {...k(undefined, { fill: "#7dffb0" })} opacity={has("glow")}>
              <circle cx="52" cy="108" r="4" /><circle cx="70" cy="111" r="4" /><circle cx="88" cy="113" r="4" /><circle cx="112" cy="113" r="4" /><circle cx="130" cy="111" r="4" /><circle cx="148" cy="108" r="4" />
            </g>
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.5 })} cx="78" cy="62" rx="12" ry="6" transform="rotate(-25 78 62)" />
          </g>
        </svg>
      );
    case "comb":
      return (
        <svg {...svgProps}>
          <g {...k("wave")}>
            <g opacity={has("lobes")}>
              <path {...k("clear")} d="M56 150 C14 176 16 250 74 238 C70 214 62 182 56 150 Z" />
              <path {...k("clear")} d="M144 150 C186 176 184 250 126 238 C130 214 138 182 144 150 Z" />
            </g>
            <path {...k("clear")} d="M100 36 C142 36 158 90 154 150 C150 204 128 234 100 234 C72 234 50 204 46 150 C42 90 58 36 100 36 Z" />
            <g opacity={has("horns")}>
              <path {...k("clear")} d="M46 110 L26 100 L46 128 Z M154 110 L174 100 L154 128 Z M52 176 L30 182 L56 196 Z M148 176 L170 182 L144 196 Z M80 40 L70 20 L92 38 Z M120 40 L130 20 L108 38 Z" />
            </g>
            <path {...k("comb")} d="M76 46 C58 100 58 176 76 226" />
            <path {...k("comb", delay("-.3s"))} d="M88 40 C78 100 78 180 88 232" />
            <path {...k("comb", delay("-.6s"))} d="M112 40 C122 100 122 180 112 232" />
            <path {...k("comb", delay("-.9s"))} d="M124 46 C142 100 142 176 124 226" />
            <path {...k("comb", delay("-1.2s"))} d="M62 64 C46 110 46 170 60 212" />
            <path {...k("comb", delay("-1.5s"))} d="M138 64 C154 110 154 170 140 212" />
            <ellipse {...k(undefined, { fill: "var(--c)", opacity: 0.35 })} cx="100" cy="128" rx="10" ry="40" />
          </g>
        </svg>
      );
    case "belt":
      // オビクラゲ: 1mをこえる、リボン状のからだ。枠の中に収まる長い帯を、うねらせる
      return (
        <svg {...svgProps}>
          <g {...k("wave")}>
            <path {...k(undefined, { fill: "none", stroke: "var(--c)", strokeWidth: 44, strokeLinecap: "round", opacity: 0.4 })} d="M24 150 C50 100 76 200 100 150 C124 100 150 200 176 150" />
            <path {...k("comb")} d="M24 134 C50 84 76 184 100 134 C124 84 150 184 176 134" />
            <path {...k("comb", delay("-.6s"))} d="M24 150 C50 100 76 200 100 150 C124 100 150 200 176 150" />
            <path {...k("comb", delay("-1.2s"))} d="M24 166 C50 116 76 216 100 166 C124 116 150 216 176 166" />
          </g>
        </svg>
      );
    case "frill":
      // コティロリーザ(目玉焼きクラゲ): 平たい傘と、フリルのようにひだになった短い口腕。腕の先は色のついたこぶ
      return (
        <svg {...svgProps}>
          <g {...k("sw", delay("-.5s"))}><path {...k("tn")} d="M62 118 C56 150 66 176 60 206 M82 124 C78 160 86 188 82 222 M118 124 C122 160 114 188 118 222 M138 118 C144 150 134 176 140 206" /></g>
          <g {...k("pl")}>
            <path {...k("lump")} d="M52 116 C46 140 70 150 62 178 C58 196 74 204 80 188 C86 176 92 172 100 184 C108 172 114 176 120 188 C126 204 142 196 138 178 C130 150 154 140 148 116 Z" />
            <g {...k(undefined, { fill: "#ffcf3f" })}>
              <circle cx="62" cy="184" r="5" /><circle cx="76" cy="196" r="5" /><circle cx="90" cy="190" r="5" /><circle cx="100" cy="196" r="5" /><circle cx="110" cy="190" r="5" /><circle cx="124" cy="196" r="5" /><circle cx="138" cy="184" r="5" />
            </g>
            <path {...k("bell")} d="M22 112 C22 66 62 44 100 44 C138 44 178 66 178 112 C152 122 48 122 22 112 Z" />
            <path d="M30 110 C60 120 140 120 170 110" {...k(undefined, { fill: "none", stroke: "#a0703a", strokeWidth: 4, strokeLinecap: "round", opacity: 0.7 })} />
            <circle opacity={has("yolk")} cx="100" cy="80" r="24" {...k(undefined, { fill: "#f5a623", fillOpacity: 0.9, stroke: "rgba(255,255,255,.7)", strokeWidth: 2 })} />
            <ellipse cx="70" cy="62" rx="16" ry="7" transform="rotate(-20 70 62)" {...k(undefined, { fill: "#fff", opacity: 0.45 })} />
          </g>
        </svg>
      );
    case "quad":
      // タマクラゲ: 真上から見た丸い傘。四隅に触手の根元のこぶ、中央に十字の生殖腺
      return (
        <svg {...svgProps}>
          <g {...k("pl")}>
            <circle {...k("bell")} cx="100" cy="140" r="78" />
            <g {...k("sw", delay("-.4s"))}><path {...k("tn", sw(2.4))} d="M52 92 C30 70 22 52 26 30 M148 92 C170 70 178 52 174 30 M52 188 C30 210 22 228 26 250 M148 188 C170 210 178 228 174 250" /></g>
            <circle {...k("mark")} cx="52" cy="92" r="9" /><circle {...k("mark")} cx="148" cy="92" r="9" /><circle {...k("mark")} cx="52" cy="188" r="9" /><circle {...k("mark")} cx="148" cy="188" r="9" />
            <ellipse {...k("lump")} cx="100" cy="140" rx="30" ry="30" />
            <path {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, strokeLinecap: "round", opacity: 0.6 })} d="M100 118 L100 162 M78 140 L122 140" />
          </g>
        </svg>
      );
    case "float":
      return (
        <svg {...svgProps}>
          <g {...k("sw", delay("-.6s"))}><path {...k("tn", { stroke: "#6d7cff", strokeWidth: 3 })} d="M80 92 C72 150 90 200 76 278 M96 96 C92 160 104 210 96 278" /></g>
          <g {...k("sw", delay("-1.9s"))}><path {...k("tn", { stroke: "#6d7cff", strokeWidth: 3 })} d="M112 96 C118 160 104 210 114 278 M128 92 C136 150 118 200 132 270" /></g>
          <g {...k("wave")}>
            <path {...k("bell")} d="M36 74 C34 46 76 30 130 36 C172 42 178 70 162 86 C132 102 66 102 36 74 Z" />
            <path {...k(undefined, { fill: "none", stroke: "#ff8fd0", strokeWidth: 7, strokeLinecap: "round", opacity: 0.85 })} d="M58 50 C80 18 124 14 154 42" />
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.45 })} cx="86" cy="56" rx="18" ry="7" />
          </g>
        </svg>
      );
    case "disc":
      // ギンカクラゲ(Porpita): 丸い円盤の縁から、細い触手が放射状に出る。真上から見た形で、水面に浮かぶ
      return (
        <svg {...svgProps}>
          <g {...k("wave")}>
            <g {...k(undefined, { fill: "none", stroke: "var(--c)", strokeWidth: 3, strokeLinecap: "round", opacity: 0.8 })}>
              {RAYS.map(([x1, y1, x2, y2], i) => (
                <path key={i} d={`M${x1} ${y1} L${x2} ${y2}`} />
              ))}
            </g>
            <g {...k(undefined, { fill: "var(--c)", opacity: 0.9 })}>
              {RAYS.map(([, , x2, y2], i) => (
                <circle key={i} cx={x2} cy={y2} r="3.4" />
              ))}
            </g>
            <circle {...k("bell")} cx="100" cy="140" r="36" />
            <circle {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, opacity: 0.7 })} cx="100" cy="140" r="24" />
            <circle {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, opacity: 0.7 })} cx="100" cy="140" r="11" />
          </g>
        </svg>
      );
    case "stalked":
      return (
        <svg {...svgProps}>
          <path {...k("rock", { fill: "none", stroke: "#4f9e6a", strokeWidth: 7, strokeLinecap: "round" })} d="M100 280 C92 250 112 228 100 196 M100 280 C120 250 78 236 70 206" />
          <g {...k("rock")}>
            <path {...k("bell")} d="M100 200 C84 172 62 152 58 124 L142 124 C138 152 116 172 100 200 Z" />
            <g {...k(undefined, { fill: "var(--c)" })}>
              <circle cx="60" cy="118" r="8" /><circle cx="78" cy="112" r="8" /><circle cx="100" cy="110" r="8" /><circle cx="122" cy="112" r="8" /><circle cx="140" cy="118" r="8" />
            </g>
            <path {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, opacity: 0.6 })} d="M70 130 L96 186 M130 130 L104 186" />
          </g>
        </svg>
      );
  }
}

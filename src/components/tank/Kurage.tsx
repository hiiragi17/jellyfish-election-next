import type { CSSProperties, SVGAttributes } from "react";
import type { KurageShape } from "@/lib/tank/species";

/**
 * 水槽・選択カード・紹介カード・図鑑・開票結果・OGP 画像で共通に使うクラゲの絵(#90, #111)。
 * 形は `design/mock/Kurage.dc.html` と同じ。11 種類を `shape` で切り替える。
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
            <path {...k("bell", { fillOpacity: 0.55 })} d="M18 120 C18 74 58 50 100 50 C142 50 182 74 182 120 C160 127 140 122 100 128 C60 122 40 127 18 120 Z" />
            <path {...k("tn")} d="M22 122 l-3 14 M34 125 l-2 14 M46 126 l-1 14 M58 126 l0 14 M70 126 l0 14 M82 127 l0 14 M94 128 l0 14 M106 128 l0 14 M118 127 l0 14 M130 126 l0 14 M142 126 l1 14 M154 126 l1 14 M166 125 l2 14 M178 122 l3 14" />
            <path {...k(undefined, { fill: "none", strokeWidth: 7, strokeLinecap: "round" })} opacity={rimO} d="M20 118 C60 128 140 128 180 118" stroke={rimColor} />
            <circle {...k("mark")} cx="78" cy="96" r="12" /><circle {...k("mark")} cx="122" cy="96" r="12" /><circle {...k("mark")} cx="100" cy="80" r="12" /><circle {...k("mark")} cx="100" cy="112" r="12" />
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
      return (
        <svg {...svgProps}>
          <g {...k("rock")}>
            <circle {...k("lump")} cx="62" cy="214" r="16" /><circle {...k("lump")} cx="86" cy="196" r="18" /><circle {...k("lump")} cx="114" cy="196" r="18" /><circle {...k("lump")} cx="138" cy="214" r="16" />
            <circle {...k("lump")} cx="74" cy="182" r="11" /><circle {...k("lump")} cx="100" cy="176" r="13" /><circle {...k("lump")} cx="126" cy="182" r="11" />
            <path {...k("arm", sw(7))} d="M70 236 L64 212 M88 236 L86 196 M112 236 L114 196 M130 236 L136 212" />
          </g>
          <g {...k("pl")}>
            <path {...k("bell")} d="M20 246 C40 230 160 230 180 246 C160 262 40 262 20 246 Z" />
            <ellipse {...k(undefined, { fill: "#fff", opacity: 0.35 })} cx="100" cy="246" rx="30" ry="6" />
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
      return (
        <svg {...svgProps}>
          <g {...k("wave")}>
            <path {...k(undefined, { fill: "none", stroke: "var(--c)", strokeWidth: 30, strokeLinecap: "round", opacity: 0.4 })} d="M-40 150 C0 110 40 190 80 150 C120 110 160 190 200 150 C220 130 236 140 244 150" />
            <path {...k("comb")} d="M-40 136 C0 96 40 176 80 136 C120 96 160 176 200 136 C220 116 236 126 244 136" />
            <path {...k("comb", delay("-1.2s"))} d="M-40 164 C0 124 40 204 80 164 C120 124 160 204 200 164 C220 144 236 154 244 164" />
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
      return (
        <svg {...svgProps}>
          <g {...k("sw", delay("-1s"))}><path {...k("tn", sw(4))} d="M48 72 L40 120 M64 76 L60 128 M80 78 L78 134 M100 78 L100 136 M120 78 L122 134 M136 76 L140 128 M152 72 L160 120" /></g>
          <g {...k(undefined, { fill: "var(--c)" })} opacity={0.9}>
            <circle cx="40" cy="122" r="5" /><circle cx="60" cy="130" r="5" /><circle cx="78" cy="136" r="5" /><circle cx="100" cy="138" r="5" /><circle cx="122" cy="136" r="5" /><circle cx="140" cy="130" r="5" /><circle cx="160" cy="122" r="5" />
          </g>
          <g {...k("wave")}>
            <ellipse {...k("bell")} cx="100" cy="64" rx="72" ry="18" />
            <ellipse {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, opacity: 0.7 })} cx="100" cy="62" rx="44" ry="10" />
            <ellipse {...k(undefined, { fill: "none", stroke: "#fff", strokeWidth: 3, opacity: 0.7 })} cx="100" cy="62" rx="20" ry="5" />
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

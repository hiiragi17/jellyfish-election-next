import type { CSSProperties } from "react";

/** 水槽用のクラゲの形(元: design/mock/Kurage.dc.html)。形はグループごと、色は種ごと。 */
export type KurageShape =
  | "nettle"
  | "moon"
  | "root"
  | "upside"
  | "box"
  | "hydro"
  | "comb"
  | "belt"
  | "float"
  | "disc"
  | "stalked";

export type KurageProps = {
  shape: KurageShape;
  /** 傘の色(CSS の色) */
  color: string;
  /** 飾り。スペース区切り(例: "stripes mane")。種類は species.ts を参照 */
  deco?: string;
  /** true なら動かさない(選択カードなど小さく並べるとき) */
  still?: boolean;
};

const BELLS = {
  normal:
    "M50 110 C50 60 72 38 100 38 C128 38 150 60 150 110 C130 116 70 116 50 110 Z",
  tall: "M62 132 C58 70 76 28 100 28 C124 28 142 70 138 132 C120 138 80 138 62 132 Z",
  flat: "M28 102 C28 72 62 58 100 58 C138 58 172 72 172 102 C140 108 60 108 28 102 Z",
};
const RIM_COLORS = { brown: "#a0703a", violet: "#6d4fd0" };

/** 装飾の SVG なので、読み上げない。名前は呼び出し側のボタンなどに付ける。 */
export function Kurage({
  shape,
  color,
  deco = "",
  still = false,
}: KurageProps) {
  const words = ` ${deco} `;
  const has = (k: string) => (words.includes(` ${k} `) ? 1 : 0);
  const stripesO = has("stripes");
  const spotsO = has("spots");
  const yolkO = has("yolk");
  const maneO = has("mane");
  const manyO = has("many");
  const hairO = has("hair");
  const crossO = has("cross");
  const coreO = has("core");
  const glowO = has("glow");
  const lobesO = has("lobes");
  const hornsO = has("horns");
  const rim = has("rim-brown") ? "brown" : has("rim-violet") ? "violet" : null;
  const rimO = rim ? 1 : 0;
  const rimColor = rim ? RIM_COLORS[rim] : "transparent";
  const hBell = has("tall")
    ? BELLS.tall
    : has("flat")
      ? BELLS.flat
      : BELLS.normal;
  const cls = still ? "kg kg-still" : "kg";
  const style = { "--c": color } as CSSProperties;

  switch (shape) {
    case "nettle":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g opacity={maneO}>
            <g className="sw" style={{ animationDelay: "-.3s" }}>
              <path
                className="tn"
                d="M46 110 C38 160 58 210 44 278 M66 114 C60 170 78 220 64 278 M86 116 C80 170 96 220 84 278"
              />
            </g>
            <g className="sw" style={{ animationDelay: "-1.7s" }}>
              <path
                className="tn"
                d="M114 116 C120 170 104 220 116 278 M134 114 C140 170 122 220 136 278 M154 110 C162 160 142 210 156 278"
              />
            </g>
          </g>
          <g className="sw" style={{ animationDelay: "-1s" }}>
            <path className="tn" d="M36 110 C28 170 48 220 34 278" />
          </g>
          <g className="sw" style={{ animationDelay: "-2.2s" }}>
            <path className="tn" d="M58 116 C52 172 70 224 56 276" />
          </g>
          <g className="sw" style={{ animationDelay: "-.6s" }}>
            <path className="tn" d="M142 116 C148 172 130 224 144 276" />
          </g>
          <g className="sw" style={{ animationDelay: "-1.4s" }}>
            <path className="tn" d="M164 110 C172 170 152 220 166 278" />
          </g>
          <g className="sw" style={{ animationDelay: "-.4s" }}>
            <path className="arm" d="M88 120 C76 165 102 200 84 256" />
          </g>
          <g className="sw" style={{ animationDelay: "-1.8s" }}>
            <path className="arm" d="M112 120 C124 165 98 205 116 266" />
          </g>
          <g className="sw" style={{ animationDelay: "-2.6s" }}>
            <path className="arm" d="M100 122 C94 175 112 215 98 276" />
          </g>
          <g className="pl">
            <path
              className="bell"
              d="M30 112 C30 52 66 20 100 20 C134 20 170 52 170 112 C150 120 128 114 100 120 C72 114 50 120 30 112 Z"
            />
            <path
              className="dark"
              opacity={stripesO}
              d="M100 26 L100 114 M100 26 L70 114 M100 26 L130 114 M100 26 L46 108 M100 26 L154 108"
            />
            <g opacity={spotsO}>
              <circle className="dot" cx="66" cy="78" r="4" />
              <circle className="dot" cx="84" cy="56" r="4" />
              <circle className="dot" cx="116" cy="56" r="4" />
              <circle className="dot" cx="134" cy="78" r="4" />
              <circle className="dot" cx="100" cy="88" r="4" />
              <circle className="dot" cx="52" cy="100" r="3" />
              <circle className="dot" cx="148" cy="100" r="3" />
            </g>
            <circle
              opacity={yolkO}
              cx="100"
              cy="74"
              r="28"
              style={{ fill: "#ffcf3f", fillOpacity: 0.9 }}
            />
            <ellipse
              className="shine"
              cx="72"
              cy="50"
              rx="16"
              ry="8"
              transform="rotate(-25 72 50)"
              style={{ fill: "#fff", opacity: 0.45 }}
            />
          </g>
        </svg>
      );
    case "moon":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="sw" style={{ animationDelay: "-.8s" }}>
            <path
              className="arm"
              style={{ strokeWidth: 8 }}
              d="M88 126 C82 150 96 166 88 188"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-2s" }}>
            <path
              className="arm"
              style={{ strokeWidth: 8 }}
              d="M112 126 C118 150 104 168 112 192"
            />
          </g>
          <g className="pl">
            <path
              className="bell"
              style={{ fillOpacity: 0.55 }}
              d="M18 120 C18 74 58 50 100 50 C142 50 182 74 182 120 C160 127 140 122 100 128 C60 122 40 127 18 120 Z"
            />
            <path
              className="tn"
              d="M22 122 l-3 14 M34 125 l-2 14 M46 126 l-1 14 M58 126 l0 14 M70 126 l0 14 M82 127 l0 14 M94 128 l0 14 M106 128 l0 14 M118 127 l0 14 M130 126 l0 14 M142 126 l1 14 M154 126 l1 14 M166 125 l2 14 M178 122 l3 14"
            />
            <path
              opacity={rimO}
              d="M20 118 C60 128 140 128 180 118"
              style={{ fill: "none", strokeWidth: 7, strokeLinecap: "round" }}
              stroke={rimColor}
            />
            <circle className="mark" cx="78" cy="96" r="12" />
            <circle className="mark" cx="122" cy="96" r="12" />
            <circle className="mark" cx="100" cy="80" r="12" />
            <circle className="mark" cx="100" cy="112" r="12" />
          </g>
        </svg>
      );
    case "root":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="sw" style={{ animationDelay: "-1.2s" }}>
            <ellipse className="lump" cx="76" cy="146" rx="16" ry="26" />
            <ellipse className="lump" cx="124" cy="146" rx="16" ry="26" />
            <ellipse className="lump" cx="100" cy="158" rx="18" ry="30" />
            <circle className="lump" cx="84" cy="196" r="13" />
            <circle className="lump" cx="116" cy="196" r="13" />
            <circle className="lump" cx="100" cy="222" r="14" />
            <path
              className="arm"
              style={{ strokeWidth: 6 }}
              d="M86 206 C80 230 92 246 86 262 M114 206 C120 230 108 246 114 262"
            />
          </g>
          <g className="pl">
            <path
              className="bell"
              d="M32 114 C32 52 66 24 100 24 C134 24 168 52 168 114 C140 124 60 124 32 114 Z"
            />
            <path
              opacity={rimO}
              d="M34 112 C60 124 140 124 166 112"
              style={{ fill: "none", strokeWidth: 9, strokeLinecap: "round" }}
              stroke={rimColor}
            />
            <g opacity={spotsO}>
              <circle className="dot" cx="64" cy="82" r="5" />
              <circle className="dot" cx="86" cy="56" r="5" />
              <circle className="dot" cx="114" cy="56" r="5" />
              <circle className="dot" cx="136" cy="82" r="5" />
              <circle className="dot" cx="100" cy="90" r="5" />
              <circle className="dot" cx="76" cy="100" r="4" />
              <circle className="dot" cx="124" cy="100" r="4" />
              <circle className="dot" cx="100" cy="40" r="4" />
            </g>
            <circle
              opacity={yolkO}
              cx="100"
              cy="66"
              r="30"
              style={{
                fill: "#f5a623",
                fillOpacity: 0.85,
                stroke: "rgba(255,255,255,.7)",
                strokeWidth: 2,
              }}
            />
            <ellipse
              cx="72"
              cy="52"
              rx="16"
              ry="8"
              transform="rotate(-25 72 52)"
              style={{ fill: "#fff", opacity: 0.45 }}
            />
          </g>
        </svg>
      );
    case "upside":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="rock">
            <circle className="lump" cx="62" cy="214" r="16" />
            <circle className="lump" cx="86" cy="196" r="18" />
            <circle className="lump" cx="114" cy="196" r="18" />
            <circle className="lump" cx="138" cy="214" r="16" />
            <circle className="lump" cx="74" cy="182" r="11" />
            <circle className="lump" cx="100" cy="176" r="13" />
            <circle className="lump" cx="126" cy="182" r="11" />
            <path
              className="arm"
              style={{ strokeWidth: 7 }}
              d="M70 236 L64 212 M88 236 L86 196 M112 236 L114 196 M130 236 L136 212"
            />
          </g>
          <g className="pl">
            <path
              className="bell"
              d="M20 246 C40 230 160 230 180 246 C160 262 40 262 20 246 Z"
            />
            <ellipse
              cx="100"
              cy="246"
              rx="30"
              ry="6"
              style={{ fill: "#fff", opacity: 0.35 }}
            />
          </g>
        </svg>
      );
    case "box":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g opacity={manyO}>
            <g className="sw" style={{ animationDelay: "-.9s" }}>
              <path
                className="tn"
                d="M56 132 C46 180 64 220 50 276 M62 134 C58 190 74 230 64 278"
              />
            </g>
            <g className="sw" style={{ animationDelay: "-2.1s" }}>
              <path
                className="tn"
                d="M144 132 C154 180 136 220 150 276 M138 134 C142 190 126 230 136 278"
              />
            </g>
          </g>
          <g className="sw" style={{ animationDelay: "-.2s" }}>
            <path
              className="tn"
              style={{ strokeWidth: 3 }}
              d="M52 130 C40 180 60 220 44 274"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-1.4s" }}>
            <path
              className="tn"
              style={{ strokeWidth: 3 }}
              d="M82 136 C76 190 92 230 80 276"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-2.4s" }}>
            <path
              className="tn"
              style={{ strokeWidth: 3 }}
              d="M118 136 C124 190 108 230 120 276"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-.7s" }}>
            <path
              className="tn"
              style={{ strokeWidth: 3 }}
              d="M148 130 C160 180 140 220 156 274"
            />
          </g>
          <g className="pl">
            <path
              className="clear"
              style={{ fillOpacity: 0.4 }}
              d="M50 42 Q50 30 62 30 L138 30 Q150 30 150 42 L154 130 Q100 142 46 130 Z"
            />
            <path
              d="M80 34 L76 132 M120 34 L124 132"
              style={{
                fill: "none",
                stroke: "var(--c)",
                strokeOpacity: 0.5,
                strokeWidth: 2,
              }}
            />
            <ellipse
              cx="74"
              cy="52"
              rx="12"
              ry="6"
              style={{ fill: "#fff", opacity: 0.45 }}
            />
          </g>
        </svg>
      );
    case "hydro":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g opacity={hairO}>
            <g className="sw" style={{ animationDelay: "-.5s" }}>
              <path
                className="tn"
                style={{ strokeWidth: 1.6 }}
                d="M50 112 C44 160 58 200 48 250 M62 114 C58 170 70 210 62 262 M74 116 C70 170 82 214 74 268 M86 116 C84 170 94 214 88 270"
              />
            </g>
            <g className="sw" style={{ animationDelay: "-1.9s" }}>
              <path
                className="tn"
                style={{ strokeWidth: 1.6 }}
                d="M150 112 C156 160 142 200 152 250 M138 114 C142 170 130 210 138 262 M126 116 C130 170 118 214 126 268 M114 116 C116 170 106 214 112 270"
              />
            </g>
          </g>
          <g className="sw" style={{ animationDelay: "-.3s" }}>
            <path
              className="tn"
              d="M54 108 C48 150 62 180 52 220 M70 112 C66 160 78 190 70 234"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-1.5s" }}>
            <path
              className="tn"
              d="M130 112 C134 160 122 190 130 234 M146 108 C152 150 138 180 148 220"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-2.3s" }}>
            <path
              className="tn"
              d="M86 114 C84 160 94 196 88 244 M114 114 C116 160 106 196 112 244"
            />
          </g>
          <path
            d="M100 70 L100 136"
            style={{
              fill: "none",
              stroke: "var(--c)",
              strokeWidth: 7,
              strokeLinecap: "round",
              opacity: 0.7,
            }}
          />
          <g className="pl">
            <path className="clear" d={hBell} />
            <path
              opacity={crossO}
              d="M70 64 L130 104 M130 64 L70 104"
              style={{
                fill: "none",
                stroke: "#ff9a6a",
                strokeWidth: 5,
                strokeLinecap: "round",
                strokeOpacity: 0.8,
              }}
            />
            <ellipse
              opacity={coreO}
              cx="100"
              cy="82"
              rx="18"
              ry="22"
              style={{ fill: "#e23b4f", fillOpacity: 0.85 }}
            />
            <g opacity={glowO}>
              <circle cx="52" cy="108" r="4" style={{ fill: "#7dffb0" }} />
              <circle cx="70" cy="111" r="4" style={{ fill: "#7dffb0" }} />
              <circle cx="88" cy="113" r="4" style={{ fill: "#7dffb0" }} />
              <circle cx="112" cy="113" r="4" style={{ fill: "#7dffb0" }} />
              <circle cx="130" cy="111" r="4" style={{ fill: "#7dffb0" }} />
              <circle cx="148" cy="108" r="4" style={{ fill: "#7dffb0" }} />
            </g>
            <ellipse
              cx="78"
              cy="62"
              rx="12"
              ry="6"
              transform="rotate(-25 78 62)"
              style={{ fill: "#fff", opacity: 0.5 }}
            />
          </g>
        </svg>
      );
    case "comb":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="wave">
            <g opacity={lobesO}>
              <path
                className="clear"
                d="M56 150 C14 176 16 250 74 238 C70 214 62 182 56 150 Z"
              />
              <path
                className="clear"
                d="M144 150 C186 176 184 250 126 238 C130 214 138 182 144 150 Z"
              />
            </g>
            <path
              className="clear"
              d="M100 36 C142 36 158 90 154 150 C150 204 128 234 100 234 C72 234 50 204 46 150 C42 90 58 36 100 36 Z"
            />
            <g opacity={hornsO}>
              <path
                className="clear"
                d="M46 110 L26 100 L46 128 Z M154 110 L174 100 L154 128 Z M52 176 L30 182 L56 196 Z M148 176 L170 182 L144 196 Z M80 40 L70 20 L92 38 Z M120 40 L130 20 L108 38 Z"
              />
            </g>
            <path className="comb" d="M76 46 C58 100 58 176 76 226" />
            <path
              className="comb"
              style={{ animationDelay: "-.3s" }}
              d="M88 40 C78 100 78 180 88 232"
            />
            <path
              className="comb"
              style={{ animationDelay: "-.6s" }}
              d="M112 40 C122 100 122 180 112 232"
            />
            <path
              className="comb"
              style={{ animationDelay: "-.9s" }}
              d="M124 46 C142 100 142 176 124 226"
            />
            <path
              className="comb"
              style={{ animationDelay: "-1.2s" }}
              d="M62 64 C46 110 46 170 60 212"
            />
            <path
              className="comb"
              style={{ animationDelay: "-1.5s" }}
              d="M138 64 C154 110 154 170 140 212"
            />
            <ellipse
              cx="100"
              cy="128"
              rx="10"
              ry="40"
              style={{ fill: "var(--c)", opacity: 0.35 }}
            />
          </g>
        </svg>
      );
    case "belt":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="wave">
            <path
              d="M-40 150 C0 110 40 190 80 150 C120 110 160 190 200 150 C220 130 236 140 244 150"
              style={{
                fill: "none",
                stroke: "var(--c)",
                strokeWidth: 30,
                strokeLinecap: "round",
                opacity: 0.4,
              }}
            />
            <path
              className="comb"
              d="M-40 136 C0 96 40 176 80 136 C120 96 160 176 200 136 C220 116 236 126 244 136"
            />
            <path
              className="comb"
              style={{ animationDelay: "-1.2s" }}
              d="M-40 164 C0 124 40 204 80 164 C120 124 160 204 200 164 C220 144 236 154 244 164"
            />
          </g>
        </svg>
      );
    case "float":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="sw" style={{ animationDelay: "-.6s" }}>
            <path
              className="tn"
              style={{ stroke: "#6d7cff", strokeWidth: 3 }}
              d="M80 92 C72 150 90 200 76 278 M96 96 C92 160 104 210 96 278"
            />
          </g>
          <g className="sw" style={{ animationDelay: "-1.9s" }}>
            <path
              className="tn"
              style={{ stroke: "#6d7cff", strokeWidth: 3 }}
              d="M112 96 C118 160 104 210 114 278 M128 92 C136 150 118 200 132 270"
            />
          </g>
          <g className="wave">
            <path
              className="bell"
              d="M36 74 C34 46 76 30 130 36 C172 42 178 70 162 86 C132 102 66 102 36 74 Z"
            />
            <path
              d="M58 50 C80 18 124 14 154 42"
              style={{
                fill: "none",
                stroke: "#ff8fd0",
                strokeWidth: 7,
                strokeLinecap: "round",
                opacity: 0.85,
              }}
            />
            <ellipse
              cx="86"
              cy="56"
              rx="18"
              ry="7"
              style={{ fill: "#fff", opacity: 0.45 }}
            />
          </g>
        </svg>
      );
    case "disc":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <g className="sw" style={{ animationDelay: "-1s" }}>
            <path
              className="tn"
              style={{ strokeWidth: 4 }}
              d="M48 72 L40 120 M64 76 L60 128 M80 78 L78 134 M100 78 L100 136 M120 78 L122 134 M136 76 L140 128 M152 72 L160 120"
            />
          </g>
          <g opacity=".9">
            <circle cx="40" cy="122" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="60" cy="130" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="78" cy="136" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="100" cy="138" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="122" cy="136" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="140" cy="130" r="5" style={{ fill: "var(--c)" }} />
            <circle cx="160" cy="122" r="5" style={{ fill: "var(--c)" }} />
          </g>
          <g className="wave">
            <ellipse className="bell" cx="100" cy="64" rx="72" ry="18" />
            <ellipse
              cx="100"
              cy="62"
              rx="44"
              ry="10"
              style={{
                fill: "none",
                stroke: "#fff",
                strokeWidth: 3,
                opacity: 0.7,
              }}
            />
            <ellipse
              cx="100"
              cy="62"
              rx="20"
              ry="5"
              style={{
                fill: "none",
                stroke: "#fff",
                strokeWidth: 3,
                opacity: 0.7,
              }}
            />
          </g>
        </svg>
      );
    case "stalked":
      return (
        <svg
          className={cls}
          viewBox="0 0 200 280"
          style={style}
          aria-hidden="true"
        >
          <path
            className="rock"
            d="M100 280 C92 250 112 228 100 196 M100 280 C120 250 78 236 70 206"
            style={{
              fill: "none",
              stroke: "#4f9e6a",
              strokeWidth: 7,
              strokeLinecap: "round",
            }}
          />
          <g className="rock">
            <path
              className="bell"
              d="M100 200 C84 172 62 152 58 124 L142 124 C138 152 116 172 100 200 Z"
            />
            <g>
              <circle cx="60" cy="118" r="8" style={{ fill: "var(--c)" }} />
              <circle cx="78" cy="112" r="8" style={{ fill: "var(--c)" }} />
              <circle cx="100" cy="110" r="8" style={{ fill: "var(--c)" }} />
              <circle cx="122" cy="112" r="8" style={{ fill: "var(--c)" }} />
              <circle cx="140" cy="118" r="8" style={{ fill: "var(--c)" }} />
            </g>
            <path
              d="M70 130 L96 186 M130 130 L104 186"
              style={{
                fill: "none",
                stroke: "#fff",
                strokeWidth: 3,
                opacity: 0.6,
              }}
            />
          </g>
        </svg>
      );
  }
}

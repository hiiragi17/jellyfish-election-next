import type { CSSProperties } from "react";

/** 触手の形(元: design/mock/Main.dc.html)。本数ごとに、傘の下に均等に並ぶものを使う。 */
const TENTACLES: Record<2 | 3 | 5, string[]> = {
  2: ["M70 128 C60 170 84 200 70 250", "M130 128 C140 170 116 200 130 250"],
  3: [
    "M62 128 C52 165 76 190 60 240",
    "M100 134 C108 175 90 205 102 265",
    "M140 128 C150 165 126 190 142 238",
  ],
  5: [
    "M62 128 C52 165 76 190 60 240",
    "M82 132 C74 170 94 200 82 255",
    "M100 134 C108 175 90 205 102 265",
    "M120 132 C128 170 108 200 120 250",
    "M140 128 C150 165 126 190 142 238",
  ],
};

/** 触手ごとにゆれ始めをずらす(同時に揺れると機械的に見える)。 */
const TENTACLE_DELAYS = [-0.4, -1.2, -2, -0.8, -1.6];

const BELL =
  "M28 120 C28 56 66 20 100 20 C134 20 172 56 172 120 C160 128 152 122 142 130 C130 138 118 128 100 134 C82 128 70 138 58 130 C48 122 40 128 28 120 Z";

export type JellyfishProps = {
  /** 傘の色(CSS の色)。既定はピンク */
  color?: string;
  /** 幅(px)。高さは縦横比(200:280)で決まる。指定しなければ親の幅いっぱい */
  width?: number;
  /** 触手の本数 */
  tentacles?: 2 | 3 | 5;
  /** 顔(目・ほっぺ・口)を描く。小さいクラゲでは false にする */
  face?: boolean;
  /** ほっぺを描く(顔があるときだけ) */
  blush?: boolean;
  /** アニメーション(傘の伸縮・触手のゆれ)。false なら止める */
  animate?: boolean;
  /** 傘の伸縮と触手のゆれの開始位置をずらす(秒。負の数) */
  delay?: number;
  /**
   * 読み上げ用の名前。付けると意味のある画像として扱う。
   * 付けなければ飾りなので、読み上げない(aria-hidden)。
   */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

/** かわいいクラゲの SVG。色・大きさ・触手の本数を指定できる。 */
export function Jellyfish({
  color,
  width,
  tentacles = 3,
  face = true,
  blush = false,
  animate = true,
  delay,
  label,
  className,
  style,
}: JellyfishProps) {
  const cssVars = {
    ...(color ? { "--c": color } : null),
    ...(width ? { width, height: (width * 280) / 200 } : null),
    ...(delay !== undefined ? { "--delay": `${delay}s` } : null),
    ...style,
  } as CSSProperties;
  const labelled = Boolean(label);

  return (
    <svg
      className={["jf", animate ? "" : "jf-still", className].filter(Boolean).join(" ")}
      viewBox="0 0 200 280"
      style={cssVars}
      role={labelled ? "img" : undefined}
      aria-label={label}
      aria-hidden={labelled ? undefined : true}
      focusable="false"
    >
      {TENTACLES[tentacles].map((d, i) => (
        <g className="t" key={d} style={{ animationDelay: `calc(var(--delay, 0s) + ${TENTACLE_DELAYS[i % TENTACLE_DELAYS.length]}s)` }}>
          <path d={d} />
        </g>
      ))}
      <g className="b">
        <path className="bell" d={BELL} />
        {face ? (
          <>
            <ellipse className="shine" cx="70" cy="52" rx="18" ry="9" transform="rotate(-25 70 52)" />
            <circle className="eye" cx="78" cy="88" r="5.5" />
            <circle className="eye" cx="122" cy="88" r="5.5" />
            {blush ? (
              <>
                <ellipse className="blush" cx="64" cy="100" rx="9" ry="5" />
                <ellipse className="blush" cx="136" cy="100" rx="9" ry="5" />
              </>
            ) : null}
            <path className="smile" d="M92 98 Q100 108 108 98" />
          </>
        ) : null}
      </g>
    </svg>
  );
}

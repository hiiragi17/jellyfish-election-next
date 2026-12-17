/**
 * 水槽づくりで使う、クラゲごとの見た目データ(#90)。`slug` をキーにする(DB の `jellyfish.slug` と同じ)。
 * 名前・分類・紹介文は DB が持つので、ここには見た目だけを置く。
 * 元のデータは `design/mock/Tank.dc.html` の SPECIES。
 */
export const KURAGE_SHAPES = [
  "nettle",
  "moon",
  "root",
  "upside",
  "box",
  "hydro",
  "comb",
  "belt",
  "float",
  "disc",
  "stalked",
  "frill",
  "quad",
] as const;
export type KurageShape = (typeof KURAGE_SHAPES)[number];

/** 飾り(スペース区切りで `Kurage` の `deco` に渡す)。 */
export const KURAGE_DECOS = [
  "stripes", "spots", "yolk", "mane", "many", "hair", "cross", "core", "glow", "lobes", "horns",
  "tall", "flat", "dense", "ruffle", "round", "dome", "slim", "wing", "slender", "sheath", "rim-brown", "rim-violet",
] as const;
export type KurageDeco = (typeof KURAGE_DECOS)[number];

export type SizeLevel = 0 | 1 | 2 | 3;

/** 大きさ 0〜3 の倍率。 */
export const SIZE_SCALE: readonly [number, number, number, number] = [0.55, 0.75, 1, 1.35];

export type KurageLook = {
  shape: KurageShape;
  deco: readonly KurageDeco[];
  size: SizeLevel;
  color: string;
};

// prettier-ignore
export const KURAGE_LOOKS: Readonly<Record<string, KurageLook>> = {
  akakurage: { shape: "nettle", deco: ["stripes"], size: 2, color: "#c9623f" },
  asagaokurage: { shape: "stalked", deco: [], size: 0, color: "#e0b878" },
  amakusakurage: { shape: "nettle", deco: ["spots"], size: 1, color: "#b79cf0" },
  andonkurage: { shape: "box", deco: [], size: 1, color: "#ffc09f" },
  ibokurage: { shape: "root", deco: ["spots"], size: 2, color: "#a8a0ff" },
  urashimakurage: { shape: "hydro", deco: ["tall"], size: 1, color: "#c9b8ff" },
  urikurage: { shape: "comb", deco: ["round"], size: 2, color: "#c9f2ff" },
  echizenkurage: { shape: "root", deco: [], size: 3, color: "#f2e07a" },
  okikurage: { shape: "nettle", deco: [], size: 2, color: "#d6a6ff" },
  obikurage: { shape: "belt", deco: [], size: 3, color: "#b8f0e6" },
  owankurage: { shape: "hydro", deco: ["flat", "dense"], size: 1, color: "#dfe9ff" },
  kaginotekurage: { shape: "hydro", deco: [], size: 0, color: "#ffb59a" },
  katsuonoeboshi: { shape: "float", deco: [], size: 2, color: "#8fb8ff" },
  kabutokurage: { shape: "comb", deco: ["lobes", "sheath"], size: 1, color: "#a8f0ff" },
  kamikurage: { shape: "hydro", deco: ["tall", "hair", "dense"], size: 2, color: "#d9c4f2" },
  colorjellyfish: { shape: "root", deco: [], size: 2, color: "#d6a8e0" },
  karakasakurage: { shape: "hydro", deco: [], size: 0, color: "#cfe8f7" },
  kitakabutokurage: { shape: "comb", deco: ["slim"], size: 1, color: "#a8d8f0" },
  kitamizukurage: { shape: "moon", deco: ["rim-brown"], size: 2, color: "#bcd8f5" },
  kitayuureikurage: { shape: "nettle", deco: ["mane"], size: 3, color: "#e8707a" },
  cannonballjelly: { shape: "root", deco: [], size: 2, color: "#7fe0c8" },
  giyamankurage: { shape: "hydro", deco: ["flat"], size: 1, color: "#d6f5ff" },
  ginkakurage: { shape: "disc", deco: [], size: 1, color: "#5b8fe0" },
  cotylorhiza: { shape: "frill", deco: ["yolk"], size: 2, color: "#f4e8c8" },
  compassjellyfish: { shape: "nettle", deco: ["stripes"], size: 2, color: "#e8a87c" },
  sakasakurage: { shape: "upside", deco: [], size: 1, color: "#8fd0ff" },
  samukurage: { shape: "nettle", deco: ["mane"], size: 3, color: "#f3efe8" },
  sarushiakurage: { shape: "hydro", deco: ["tall"], size: 0, color: "#bfe3ff" },
  seawalnut: { shape: "comb", deco: ["dome"], size: 1, color: "#bfe9d9" },
  solida: { shape: "moon", deco: [], size: 2, color: "#e6d3f5" },
  tamakurage: { shape: "quad", deco: [], size: 1, color: "#ffe0b8" },
  chichukaibenikurage: { shape: "hydro", deco: ["core"], size: 0, color: "#f07c8c" },
  choukurage: { shape: "comb", deco: ["wing"], size: 2, color: "#e8c8ff" },
  tsunokurage: { shape: "comb", deco: ["slender"], size: 1, color: "#d0f0f0" },
  dofurainkurage: { shape: "hydro", deco: ["cross"], size: 0, color: "#ffc8a8" },
  punctata: { shape: "root", deco: ["spots"], size: 2, color: "#6f9cf0" },
  purplestripedjelly: { shape: "nettle", deco: ["stripes", "mane"], size: 3, color: "#e9a58f" },
  hanagasakurage: { shape: "hydro", deco: ["dense"], size: 1, color: "#e8f0d0" },
  habukurage: { shape: "box", deco: ["many"], size: 2, color: "#d9e6f2" },
  pulmo: { shape: "root", deco: ["rim-violet"], size: 3, color: "#a8e0f0" },
  higasakurage: { shape: "stalked", deco: [], size: 0, color: "#e8a060" },
  hizenkurage: { shape: "root", deco: ["ruffle"], size: 3, color: "#d8e8f0" },
  bizenkurage: { shape: "root", deco: ["ruffle"], size: 3, color: "#e8c08a" },
  hitodamakurage: { shape: "nettle", deco: [], size: 2, color: "#a8c8ff" },
  plocamiaseanettle: { shape: "nettle", deco: ["mane"], size: 3, color: "#f0b8d0" },
  mamizukurage: { shape: "hydro", deco: ["flat"], size: 0, color: "#b8e6c8" },
  mizukurage: { shape: "moon", deco: [], size: 2, color: "#ff9ecb" },
  yanagikurage: { shape: "nettle", deco: ["mane"], size: 3, color: "#ffe08a" },
};

/** 管理画面で足されたクラゲなど、見た目データのない slug に使う形。 */
export const FALLBACK_LOOK: KurageLook = { shape: "moon", deco: [], size: 2, color: "#a8c8ff" };

export function lookOf(slug: string): KurageLook {
  // slug は管理画面から入るので、"constructor" など継承されたキーを拾わない
  return Object.hasOwn(KURAGE_LOOKS, slug) ? KURAGE_LOOKS[slug] : FALLBACK_LOOK;
}

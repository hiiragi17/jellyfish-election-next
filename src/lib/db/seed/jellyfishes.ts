import type { NewJellyfish } from "../schema";

/**
 * 本番に入れるクラゲ(#27)。全48種を、12種ずつ足していく。
 *
 * - 説明文(`summary` / `description`)は、出典の文章を写さず自分の言葉で書く(CLAUDE.md「著作権・素材」)。
 * - 学名は WoRMS で「accepted」になっている名前にそろえる。和名の分類(門〜属)は加茂水族館の図鑑に合わせ、
 *   WoRMS と食い違うときは WoRMS の分類に合う和名を使う(例: カミクラゲの科)。
 * - 確かめられなかった項目(生息地など)は null のままにする。推測では書かない。
 * - `sources` は出典の URL。DB には入れず、記録のために持つ。
 * - 並びは五十音順(`sortOrder` は並び順から付ける)。
 */
export type SeedJellyfish = Omit<NewJellyfish, "id" | "createdAt" | "sortOrder"> & {
  slug: string;
  sources: readonly string[];
};

const KAMO = "https://kamo-kurage.jp/shonaikurage";
const worms = (id: number) => `https://www.marinespecies.org/aphia.php?p=taxdetails&id=${id}`;

const CNIDARIA = "刺胞動物門";

const LIST: SeedJellyfish[] = [
  {
    slug: "akakurage",
    name: "アカクラゲ",
    summary: "赤茶色のしま模様の傘と、長くのびる触手。くしゃみの逸話で知られるクラゲ。",
    description:
      "傘に赤茶色のしま模様が放射状に入るクラゲで、傘の直径は20cmほどまで育ちます。細長い触手には強い毒があり、刺されるとかなり痛むので、海で見かけてもさわらないようにしましょう。乾いたアカクラゲが粉になって鼻に入るとくしゃみが出ることから、「ハクションクラゲ」というあだ名もあります。",
    scientificName: "Chrysaora pacifica",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "オキクラゲ科",
    genus: "ヤナギクラゲ属",
    habitat: "台湾の北東部から青森県の陸奥湾まで、日本の沿岸に広く分布",
    color: "#ff8a7a",
    sources: [`${KAMO}/akakurage/`, worms(291320), "https://ja.wikipedia.org/wiki/アカクラゲ"],
  },
  {
    slug: "amakusakurage",
    name: "アマクサクラゲ",
    summary: "つぶつぶの突起がならぶ傘。熊本の天草にちなんだ名前のクラゲ。",
    description:
      "熊本県の天草地方でよく見られたことから名づけられたクラゲです。傘の表面には、毒をもつ小さな突起がたくさん並んでいて、つぶつぶした手ざわりに見えます。触手は16本。水族館では、ときどき大きな個体が小さな赤ちゃんクラゲ(エフィラ)を食べてしまうこともあるそうです。",
    scientificName: "Sanderia malayensis",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "オキクラゲ科",
    genus: "アマクサクラゲ属",
    habitat: null,
    color: "#ffb3c7",
    sources: [`${KAMO}/amakusakurage/`, worms(220478)],
  },
  {
    slug: "andonkurage",
    name: "アンドンクラゲ",
    summary: "四角い傘が行灯みたい。ちいさくて元気。",
    description:
      "四角い箱のような傘が、昔の明かりの「行灯(あんどん)」に似ているクラゲです。高さは4cmほどと小さいのですが、夏の海水浴でクラゲに刺されたときは、この種類が原因であることが多いといわれます。目のような感覚器にはレンズまでそなわっていますが、脳がないので、見たものを絵として理解しているわけではないと考えられています。",
    scientificName: "Carybdea brevipedalia",
    phylum: CNIDARIA,
    taxClass: "箱虫綱",
    taxOrder: "アンドンクラゲ目",
    family: "アンドンクラゲ科",
    genus: "アンドンクラゲ属",
    habitat: "日本各地の沿岸",
    color: "#ffc09f",
    sources: [`${KAMO}/andonkurage/`, worms(527654)],
  },
  {
    slug: "kabutokurage",
    name: "カブトクラゲ",
    summary: "虹色に光る8本の列でゆらゆら泳ぐ、兜のかたちのクシクラゲ。",
    description:
      "刺胞動物ではなく、有櫛動物(クシクラゲ)のなかまです。体の横に8本並ぶ「櫛板(くしいた)」の列が、波打つように順番に動いて進み、光が当たると虹色にきらめきます。広げた体が兜(かぶと)のように見えるのが名前の由来です。夏から秋にかけて、ときにはたくさん集まって現れます。",
    scientificName: "Bolinopsis mikado",
    phylum: "有櫛動物門",
    taxClass: "有触手綱",
    taxOrder: "カブトクラゲ目",
    family: "カブトクラゲ科",
    genus: "カブトクラゲ属",
    habitat: null,
    color: "#a8f0ff",
    sources: [`${KAMO}/kabutokurage/`, worms(265201)],
  },
  {
    slug: "kamikurage",
    name: "カミクラゲ",
    summary: "髪の毛のような触手がふさふさ。春先にあらわれる日本のクラゲ。",
    description:
      "たくさんの細い触手が、長い髪の毛のように見えることから名づけられました。早春に現れる代表的なクラゲで、傘のふちには光を感じる赤い点(眼点)がずらりと並びます。卵はとれても、その先のポリプに育てるのがとても難しく、まだ繁殖に成功した例がないといわれています。体からはキュウリのようなにおいがするそうです。",
    scientificName: "Spirocodon saltatrix",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "花クラゲ目",
    family: "タマウミヒドラ科",
    genus: "カミクラゲ属",
    habitat: "本州から九州の沿岸",
    color: "#ffd6a5",
    sources: [`${KAMO}/kamikurage/`, worms(291064)],
  },
  {
    slug: "kitayuureikurage",
    name: "キタユウレイクラゲ",
    summary: "ライオンのたてがみのような触手。世界でも最大級のクラゲ。",
    description:
      "たくさんの触手がからまり合ったすがたが、ライオンのたてがみのように見えることから、英語では「ライオンのたてがみクラゲ」と呼ばれます。世界でも最大級のクラゲで、北の海では傘が2mをこえた記録もあります。ミズクラゲなど、ほかのクラゲをよく食べます。毒がかなり強いので、近づかないようにしましょう。",
    scientificName: "Cyanea capillata",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "ユウレイクラゲ科",
    genus: "ユウレイクラゲ属",
    habitat: "北半球の冷たい海。日本では北海道から東北地方",
    color: "#ff9f6e",
    sources: [`${KAMO}/kitayuureikurage/`, worms(135301), "https://en.wikipedia.org/wiki/Lion%27s_mane_jellyfish"],
  },
  {
    slug: "giyamankurage",
    name: "ギヤマンクラゲ",
    summary: "ガラス細工のように透きとおった、繊細なクラゲ。",
    description:
      "「ギヤマン」はオランダ語に由来する言葉で、ガラスのような透明さを表します。その名のとおり体がすきとおっていて、水族館でも人気があります。昔から日本でなじみのあるクラゲでしたが、くわしく調べ直したところ、まだ名前のついていない種類だとわかり、2021年に新種として発表されました。",
    scientificName: "Tima nigroannulata",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "軟クラゲ目",
    family: "マツバクラゲ科",
    genus: "ギヤマンクラゲ属",
    habitat: null,
    color: "#d6f5ff",
    sources: [`${KAMO}/giyamankurage/`, worms(1516512), "https://www.enosui.com/diaryentry.php?eid=05710"],
  },
  {
    slug: "sakasakurage",
    name: "サカサクラゲ",
    summary: "さかさまで暮らす、ちょっと変わり者。",
    description:
      "ふつうのクラゲのようにただよわず、傘を下にしたさかさまの姿で、海の底や水槽の壁にくっついて暮らしています。体の中に光合成をする小さな藻を住まわせていて、その藻がつくる栄養も利用しています。日本で見られるものは種類の見分けが難しく、まだ種名がはっきりしていません。",
    scientificName: "Cassiopea sp.",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "根口クラゲ目",
    family: "サカサクラゲ科",
    genus: "サカサクラゲ属",
    habitat: null,
    color: "#8fd0ff",
    sources: [`${KAMO}/sakasakurage/`, worms(135253), "https://kamo-kurage.jp/?p=20955"],
  },
  {
    slug: "takokurage",
    name: "タコクラゲ",
    summary: "傘の縁の模様がかわいい、水族館の人気者。",
    description:
      "丸い傘の下に太い腕(口腕)がのびるクラゲです。ほかのクラゲと同じようにエサをつかまえて食べますが、体の中に住まわせている藻が光合成でつくる栄養も使って暮らしています。学名の albipunctata は「白い点のある」という意味で、傘には白い水玉のような模様があります。",
    scientificName: "Mastigias albipunctata",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "根口クラゲ目",
    family: "タコクラゲ科",
    genus: "タコクラゲ属",
    habitat: null,
    color: "#b9a4ff",
    sources: [`${KAMO}/takokurage/`, worms(288701)],
  },
  {
    slug: "hanagasakurage",
    name: "ハナガサクラゲ",
    summary: "花がさのような傘と、きらきら光る触手。",
    description:
      "色あざやかな短い触手が傘のまわりに広がり、お祭りの花笠のように見えるクラゲです。夜に活動し、昼間は海藻や岩にくっついてじっとしていることが多い種類です。触手の一部は光ります。小魚を食べ、日本から遠くはなれた南アメリカの沿岸にも分布しています。",
    scientificName: "Olindias formosus",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "淡水クラゲ目",
    family: "ハナガサクラゲ科",
    genus: "ハナガサクラゲ属",
    habitat: "本州中部から九州の沿岸(やや深いところ)。南アメリカの大西洋側にも",
    color: "#7ee8e0",
    sources: [`${KAMO}/hanagasakurage/`, worms(285107), "https://ja.wikipedia.org/wiki/ハナガサクラゲ"],
  },
  {
    slug: "mizukurage",
    name: "ミズクラゲ",
    summary: "いちばん身近なクラゲ。四つ葉のクローバー模様がチャームポイント。",
    description:
      "日本の海でいちばんよく見かける、身近なクラゲです。すきとおった傘の真ん中に、四つ葉のクローバーのような模様(生殖腺)が見えます。毒は弱く、刺されてもかゆくなる程度ですが、何度も刺されると体が過敏になることがあるので注意しましょう。大きなものは傘が40cmほどになります。",
    scientificName: "Aurelia coerulea",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "ミズクラゲ科",
    genus: "ミズクラゲ属",
    habitat: "日本をふくむ太平洋の沿岸に広く分布",
    color: "#ff9ecb",
    sources: [`${KAMO}/mizukurage/`, worms(292506), "https://ja.wikipedia.org/wiki/ミズクラゲ"],
  },
  {
    slug: "yuureikurage",
    name: "ユウレイクラゲ",
    summary: "ひらひらのレースみたいな腕が優雅。",
    description:
      "傘の下から、からまり合った口腕と細い触手がゆらゆらとたれさがる、幽霊を思わせるクラゲです。傘は20〜30cmくらいのものが多く、ときには50cmに育ちます。ほかのクラゲを食べて大きくなります。毒が強く、刺されると痛いので注意が必要です。",
    scientificName: "Cyanea nozakii",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "ユウレイクラゲ科",
    genus: "ユウレイクラゲ属",
    habitat: "日本と中国の沿岸",
    color: "#ffe38f",
    sources: [`${KAMO}/yuureikurage/`, worms(287197), "https://en.wikipedia.org/wiki/Cyanea_nozakii"],
  },
];

/** シードに入れる形(並び順を `sortOrder` に入れ、`sources` は外す)。 */
export const JELLYFISHES: (NewJellyfish & { sources: readonly string[] })[] = LIST.map((j, i) => ({
  ...j,
  sortOrder: i + 1,
}));

/** DB に入れる値だけにする。 */
export function toRow(j: (typeof JELLYFISHES)[number]): NewJellyfish {
  const row: NewJellyfish & { sources?: readonly string[] } = { ...j };
  delete row.sources;
  return row;
}

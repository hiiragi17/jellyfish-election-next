import type { NewJellyfish } from "../schema";

/**
 * 本番に入れるクラゲ(#27)。全48種を、12種ずつ足していく(いまは2回目までの24種)。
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
const CTENOPHORA = "有櫛動物門";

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
    slug: "urikurage",
    name: "ウリクラゲ",
    summary: "瓜のような形をした、触手をもたないクシクラゲの仲間。",
    description:
      "野菜の瓜に似た形から名前がついた、クシクラゲの仲間です。クラゲと呼ばれますが刺胞動物ではなく、毒もありません。触手をもたず、大きな口でほかのクシクラゲを丸のみにします。とくにカブトクラゲが好物で、水族館ではエサにするためにカブトクラゲをたくさん育てているところもあります。",
    scientificName: "Beroe cucumis",
    phylum: CTENOPHORA,
    taxClass: "無触手綱",
    taxOrder: "ウリクラゲ目",
    family: "ウリクラゲ科",
    genus: "ウリクラゲ属",
    habitat: "日本各地",
    color: "#c9f2ff",
    sources: [`${KAMO}/urikurage/`, worms(106358)],
  },
  {
    slug: "echizenkurage",
    name: "エチゼンクラゲ",
    summary: "傘の直径が1mをこえることもある、とても大きなクラゲ。",
    description:
      "日本のまわりで見られるクラゲの中でも、とびきり大きくなる種類で、傘の直径は1mをこえることもあります。何年かおきに大量に現れて漁の網をいっぱいにしてしまうため、漁師さんを困らせてきました。大量に現れる理由は、まだよくわかっていません。これほど大きくなるのに、寿命は1年に満たないと考えられています。",
    scientificName: "Nemopilema nomurai",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "根口クラゲ目",
    family: "ビゼンクラゲ科",
    genus: "エチゼンクラゲ属",
    habitat: null,
    color: "#f0c58a",
    sources: [`${KAMO}/echizenkurage/`, worms(290453)],
  },
  {
    slug: "okikurage",
    name: "オキクラゲ",
    summary: "刺激を受けると光る、ポリプの時期をもたないクラゲ。",
    description:
      "世界中の暖かい海をただよっているクラゲです。多くの鉢クラゲは、海底にくっついたポリプという時期を経てクラゲになりますが、オキクラゲにはその時期がありません。卵からかえった幼生(プラヌラ)が、そのまま小さなクラゲに育ちます。刺激を受けると体が光ることでも知られています。",
    scientificName: "Pelagia noctiluca",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "オキクラゲ科",
    genus: "オキクラゲ属",
    habitat: "世界の暖かい海",
    color: "#d6a6ff",
    sources: [`${KAMO}/okikurage/`, worms(135305)],
  },
  {
    slug: "owankurage",
    name: "オワンクラゲ",
    summary: "刺激や紫外線で、傘のふちが緑色に光るお椀形のクラゲ。",
    description:
      "お椀をふせたような形の傘をもつクラゲで、傘の直径は20cmほどになります。刺激を与えたり紫外線を当てたりすると、傘のふちが緑色に光ります。下村脩博士がノーベル化学賞につながる光る物質(GFP など)を見つけたのは、アメリカの太平洋岸にすむ近い仲間の別種で、その物質は今では生命科学の研究に欠かせない道具になっています。",
    scientificName: "Aequorea coerulescens",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "軟クラゲ目",
    family: "オワンクラゲ科",
    genus: "オワンクラゲ属",
    habitat: null,
    color: "#a8f0c8",
    sources: [`${KAMO}/owankurage/`, worms(221109)],
  },
  {
    slug: "kaginotekurage",
    name: "カギノテクラゲ",
    summary: "触手の先がかぎ形に曲がった、小さいけれど毒の強いクラゲ。",
    description:
      "傘の直径2cmほどの小さなクラゲですが、毒はとても強く、刺されて高い熱が出て入院した例もあります。触手の先がかぎのように曲がっていることが名前の由来です。あまり泳ぎ回らず、ホンダワラなどの海藻にくっついて暮らしています。山形県の庄内地方では、ちゃぶ台に似た姿から「バンデムシ」と呼ばれ、こわがられています。",
    scientificName: "Gonionemus vertens",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "淡水クラゲ目",
    family: "ハナガサクラゲ科",
    genus: "カギノテクラゲ属",
    habitat: null,
    color: "#ffd38a",
    sources: [`${KAMO}/kaginotekurage/`, worms(117768)],
  },
  {
    slug: "katsuonoeboshi",
    name: "カツオノエボシ",
    summary: "浮き袋で海面に浮かぶ群体。毒が強く「電気クラゲ」とも。",
    description:
      "ひとつのクラゲに見えますが、じつは役割の違う個体がたくさん集まった「群体」です。大きな浮き袋で海面に浮かび、その下に、えさをとる部分や子どもをつくる部分がぶら下がっています。刺胞の毒がとても強く、「電気クラゲ」と呼ばれることもあるので、見かけてもさわらないようにしましょう。長く飼うのがむずかしく、水族館でも展示に苦労しています。",
    scientificName: "Physalia utriculus",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "管クラゲ目",
    family: "カツオノエボシ科",
    genus: "カツオノエボシ属",
    habitat: null,
    color: "#8fb8ff",
    sources: [`${KAMO}/katsuonoeboshi/`, worms(387269)],
  },
  {
    slug: "kabutokurage",
    name: "カブトクラゲ",
    summary: "虹色に光る8本の列でゆらゆら泳ぐ、兜のかたちのクシクラゲ。",
    description:
      "刺胞動物ではなく、有櫛動物(クシクラゲ)のなかまです。体の横に8本並ぶ「櫛板(くしいた)」の列が、波打つように順番に動いて進み、光が当たると虹色にきらめきます。広げた体が兜(かぶと)のように見えるのが名前の由来です。夏から秋にかけて、ときにはたくさん集まって現れます。",
    scientificName: "Bolinopsis mikado",
    phylum: CTENOPHORA,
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
    slug: "ginkakurage",
    name: "ギンカクラゲ",
    summary: "銀貨のような円盤で海面に浮かぶ、ポリプの群体。",
    description:
      "クラゲのように見えますが、じつはたくさんのポリプが集まった群体です。まん中に銀白色の円盤のような浮きがあり、これが銀貨に見えることから名前がつきました。浮きのまわりには、青や白の枝のようなポリプがたくさん広がっていて、そのまま海面をただよいます。飼うのがとてもむずかしく、水族館で見られるのは数週間ほどです。",
    scientificName: "Porpita porpita",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "花クラゲ目",
    family: "ギンカクラゲ科",
    genus: "ギンカクラゲ属",
    habitat: null,
    color: "#9fd8ff",
    sources: [`${KAMO}/ginkakurage/`, worms(117831)],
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
    slug: "habukurage",
    name: "ハブクラゲ",
    summary: "沖縄の海にすむ、とても強い毒をもつ箱形のクラゲ。",
    description:
      "沖縄の海で見られる、箱のような形の傘をもつクラゲです。毒がとても強く、沖縄県では毎年のように刺される被害が出ています。重いときには息が苦しくなったり、心臓が止まったりすることもある、とても危険なクラゲです。沖縄の海で泳ぐときは、クラゲへの注意の呼びかけを確かめるようにしましょう。",
    scientificName: "Chironex yamaguchii",
    phylum: CNIDARIA,
    taxClass: "箱虫綱",
    taxOrder: "ハブクラゲ目",
    family: "ハブクラゲ科",
    genus: "ハブクラゲ属",
    habitat: "沖縄本島から石垣島",
    color: "#d9e6f2",
    sources: [`${KAMO}/habukurage/`, worms(395227)],
  },
  {
    slug: "hikurage",
    name: "ヒクラゲ",
    summary: "刺されると火傷のように痛む、毒の強い箱形のクラゲ。",
    description:
      "箱のような形の傘をもつクラゲで、大きくなると傘の直径が20cmをこえます。毒がとても強く、刺されると火傷をしたような痛みがあることから、「火水母(ひくらげ)」と名づけられたといわれます。瀬戸内海にとくに多く、11月から12月ごろに見られます。育てるのがむずかしいクラゲです。",
    scientificName: "Morbakka virulenta",
    phylum: CNIDARIA,
    taxClass: "箱虫綱",
    taxOrder: "アンドンクラゲ目",
    family: "イルカンジクラゲ科",
    genus: "ヒクラゲ属",
    habitat: "瀬戸内海に多い",
    color: "#ff9f8a",
    sources: [`${KAMO}/hikurage/`, worms(484726)],
  },
  {
    slug: "bizenkurage",
    name: "ビゼンクラゲ",
    summary: "青みがかった大きな傘。夕方に群れで現れることもある。",
    description:
      "傘の直径が50cmほどになる大型のクラゲです。海にいるものは青みがかった色をしていて、山形県の庄内地方では「あおだんご」とも呼ばれます。ただし水槽で飼っていると、だんだん色がうすくなっていきます。夏から秋の終わりにかけて現れ、夕方になると急にたくさん泳いでいるのが見られることもあります。以前はスナイロクラゲと呼ばれていました。",
    scientificName: "Rhopilema asamushi",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "根口クラゲ目",
    family: "ビゼンクラゲ科",
    genus: "ビゼンクラゲ属",
    habitat: null,
    color: "#8ec5e8",
    sources: [`${KAMO}/bizenkurage/`, worms(292502)],
  },
  {
    slug: "benikurage",
    name: "ベニクラゲ",
    summary: "年をとるとポリプにもどることがある、ふしぎなクラゲ。",
    description:
      "傘の高さ2cmほどの小さなクラゲです。ふつうのクラゲは寿命が来ると溶けてなくなりますが、ベニクラゲは、体が丸い肉のかたまりになったあと、そこからポリプにもどることがあります。生き方を逆もどりできるので「不老不死のクラゲ」と呼ばれることもありますが、実際には年もとるし、死ぬこともあります。",
    scientificName: "Turritopsis pacifica",
    phylum: CNIDARIA,
    taxClass: "ヒドロ虫綱",
    taxOrder: "花クラゲ目",
    family: "ベニクラゲモドキ科",
    genus: "ベニクラゲ属",
    habitat: "東北から北海道",
    color: "#ff7f9e",
    sources: [`${KAMO}/benikurage/`, worms(284466)],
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
    slug: "yanagikurage",
    name: "ヤナギクラゲ",
    summary: "黄色い傘と赤茶色の触手をもつ、大型のクラゲ。",
    description:
      "傘は黄色く、触手は赤茶色をした大型のクラゲで、傘の直径は60cmほどにもなります。北海道や東北の太平洋側の海に、夏になると現れます。ほかのクラゲを食べるクラゲで、水族館ではミズクラゲをエサにして育てているところもあります。",
    scientificName: "Chrysaora fuscescens",
    phylum: CNIDARIA,
    taxClass: "鉢虫綱",
    taxOrder: "旗口クラゲ目",
    family: "オキクラゲ科",
    genus: "ヤナギクラゲ属",
    habitat: "北海道と東北の太平洋沿岸(夏)",
    color: "#ffe08a",
    sources: [`${KAMO}/yanagikurage/`, worms(287206), worms(287207)],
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

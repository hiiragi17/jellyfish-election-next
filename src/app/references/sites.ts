export type ReferenceSite = {
  name: string;
  url: string;
  /** どんなサイトか。参考サイトの文章は写さず、自分の言葉で書く。 */
  note: string;
};

export type ReferenceGroup = { heading: string; sites: readonly ReferenceSite[] };

/**
 * 旧版「参考文献」から引き継いだサイトと、クラゲのデータ(src/lib/db/seed/jellyfishes.ts の sources)で使ったサイト。
 * 2026年12月にリンクが生きていることを確かめたものだけ載せる。
 * 開けなかったもの(fishai.jp、mizunoikimono.info、aquarium-fish.kamihata.net、gogo-zoo-aquarium.com)は外した。
 * sources に新しいサイトを足したら、ここにも足す(テストで確かめている)。
 */
export const REFERENCE_GROUPS: readonly ReferenceGroup[] = [
  {
    heading: "水族館・博物館・研究機関",
    sites: [
      {
        name: "鶴岡市立加茂水族館「クラゲ図鑑」",
        url: "https://kamo-kurage.jp/category/shonaikurage/",
        note: "たくさんの種類のクラゲを展示している水族館の図鑑。クラゲの説明と分類は、主にここを参考にしました。",
      },
      {
        name: "沖縄美ら海水族館「美ら海生き物図鑑」",
        url: "https://churaumi.okinawa/fishbook/",
        note: "美ら海水族館で飼っている生き物を調べられる図鑑。サカサクラゲなども載っています。",
      },
      {
        name: "新江ノ島水族館「えのすいトリーター日誌」ギヤマンクラゲが新種でした",
        url: "https://www.enosui.com/diaryentry.php?eid=05710",
        note: "クラゲの展示で知られる水族館の飼育スタッフの日誌。ギヤマンクラゲが新種とわかった話です。",
      },
      {
        name: "新潟市水族館 マリンピア日本海",
        url: "https://www.marinepia.or.jp/",
        note: "日本海側の大きな水族館。サイトに生物図鑑があります。",
      },
      {
        name: "公益財団法人 黒潮生物研究所",
        url: "https://kuroshio.or.jp/",
        note: "高知県でサンゴや海の生き物を調べている研究所。研究員の日々の記録や図鑑を公開しています。",
      },
      {
        name: "国立科学博物館",
        url: "https://www.kahaku.go.jp/",
        note: "東京・上野にある国立の科学博物館。自然や生き物について幅広く紹介しています。",
      },
    ],
  },
  {
    heading: "図鑑・解説サイト",
    sites: [
      {
        name: "KURAGES(海月幻想空間)",
        url: "https://www.kurages.com/",
        note: "クラゲ専門のサイト。100種をこえるクラゲの辞典と、クラゲに会える水族館の案内があります。",
      },
      {
        name: "素人が作ったお魚図鑑「クラゲ類・クシクラゲ類」",
        url: "https://diving.tank.jp/sports/fish/etc/kurage/menu.htm",
        note: "海や水族館で撮った写真を、分類の順に並べた個人の図鑑です。",
      },
      {
        name: "ねこでもわかる生物学",
        url: "https://manabu-biology.com/",
        note: "生き物のしくみや変わった生き物を、やさしく解説しているサイトです。",
      },
      {
        name: "そらいろネット〜三浦半島身近な図鑑〜",
        url: "https://sorairo-net.com/index.html",
        note: "三浦半島で見られる植物や海の生き物を、写真つきで紹介する図鑑です。",
      },
      {
        name: "ウィキペディア(日本語版)",
        url: "https://ja.wikipedia.org/",
        note: "誰でも編集できるオンライン百科事典。和名や生息地を確かめるときに使いました。",
      },
      {
        name: "Wikipedia(英語版)",
        url: "https://en.wikipedia.org/",
        note: "英語版のオンライン百科事典。日本語版にくわしい記事がないクラゲを調べるときに使いました。",
      },
    ],
  },
  {
    heading: "学名・分類",
    sites: [
      {
        name: "WoRMS(World Register of Marine Species)",
        url: "https://www.marinespecies.org/",
        note: "世界の海の生き物の学名と分類をまとめたデータベース(英語)。学名はここで使われている名前にそろえています。",
      },
    ],
  },
];

/**
 * クラゲの写真(#12)。どれも Wikimedia Commons の、再配布できるライセンス(CC0 / パブリックドメイン / CC BY / CC BY-SA)のもの。
 *
 * - 元の写真を幅 1200px ほどの WebP に縮めて `public/jellyfish/<file>` に置いている(縮小は「改変」にあたるので、そのことも表記する)。
 *   切り抜きや余白など、縮小のほかに手を加えたときは `credit.edit` に書く。
 * - 代替テキスト(`alt`)は写真に写っているものを自分の言葉で書く。
 * - seed(`pnpm db:seed`)は、写真がまだ入っていないクラゲにだけ、ここの写真を入れる(管理画面で変えた写真は上書きしない)。
 * - 追加・変更したら `docs/credits.md` にも書く。
 */
export type PhotoCredit = {
  /** 作者(Commons の表記のまま) */
  author: string;
  /** ライセンスの短い名前(例: CC BY-SA 4.0) */
  license: string;
  /** ライセンス本文の URL。パブリックドメインなどで無いときは null */
  licenseUrl: string | null;
  /** Commons のファイルページ */
  sourceUrl: string;
  /** 縮小のほかに加えた加工(切り抜き・余白など)。縮小だけなら書かない */
  edit?: string;
};

export type JellyfishPhoto = {
  slug: string;
  /** `public/jellyfish/` のファイル名 */
  file: string;
  alt: string;
  credit: PhotoCredit;
};

export const PHOTOS: readonly JellyfishPhoto[] = [
  {
    slug: "akakurage",
    file: "akakurage.webp",
    alt: "アカクラゲ(Chrysaora pacifica)の写真",
    credit: {
      author: "Amaury Laporte",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Japanese_Sea_Nettle_5.jpg",
    },
  },
  {
    slug: "asagaokurage",
    file: "asagaokurage.webp",
    alt: "アサガオクラゲ(Haliclystus tenuis)の写真",
    credit: {
      author: "millerse - Sarah E",
      license: "CC BY 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Haliclystus_tenuis_2.jpg",
    },
  },
  {
    slug: "amakusakurage",
    file: "amakusakurage.webp",
    alt: "アマクサクラゲ(Sanderia malayensis)の写真",
    credit: {
      author: "spacebirdy",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Sanderia_malayensis_-_Tiergarten_Sch%C3%B6nbrunn_3.jpg",
    },
  },
  {
    slug: "andonkurage",
    file: "andonkurage.webp",
    alt: "アンドンクラゲ(Carybdea brevipedalia)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Carybdea_brevipedalia_Enosui.jpg",
    },
  },
  {
    slug: "ibokurage",
    file: "ibokurage.webp",
    alt: "イボクラゲ(Cephea cephea)の写真",
    credit: {
      author: "Juuyoh TANAKA",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cephea_cephea_jellyfish.jpg",
    },
  },
  {
    slug: "urashimakurage",
    file: "urashimakurage.webp",
    alt: "ウラシマクラゲ(Urashimea globosa)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Urashimea_globosa_Enosui.jpg",
    },
  },
  {
    slug: "urikurage",
    file: "urikurage.webp",
    alt: "ウリクラゲ(Beroe cucumis)の写真",
    credit: {
      author: "Ryan Hodnett",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Northern_Comb_Jelly_(Agurkkammanet)_(Beroe_cucumis)_-_Senja,_Norway_2023-07-10_(01).jpg",
    },
  },
  {
    slug: "echizenkurage",
    file: "echizenkurage.webp",
    alt: "エチゼンクラゲ(Nemopilema nomurai)の写真",
    credit: {
      author: "Janne Hellsten from Helsinki, Finland",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nomura_jellyfish_2009_Korea_b.jpg",
    },
  },
  {
    slug: "okikurage",
    file: "okikurage.webp",
    alt: "オキクラゲ(Pelagia noctiluca)の写真",
    credit: {
      author: "Benjamín Núñez González",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Medusa,_Lipari,_Islas_Eolias,_Sicilia,_Italia,_2015.JPG",
    },
  },
  {
    slug: "obikurage",
    file: "obikurage.webp",
    alt: "オビクラゲ(Cestum veneris)の写真",
    credit: {
      author: "Diego Delso",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cten%C3%B3foro_(Cestum_veneris),_San_Jos%C3%A9_del_Cabo,_Baja_California,_M%C3%A9xico,_2024-12-21,_DD_22.jpg",
    },
  },
  {
    slug: "owankurage",
    file: "owankurage.webp",
    alt: "オワンクラゲ(Aequorea coerulescens)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Aequorea_coerulescens_kaiyukan_2.jpg",
    },
  },
  {
    slug: "kaginotekurage",
    file: "kaginotekurage.webp",
    alt: "カギノテクラゲ(Gonionemus vertens)の写真",
    credit: {
      author: "Σ64",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Gonionemus_vertens_01.jpg",
    },
  },
  {
    slug: "katsuonoeboshi",
    file: "katsuonoeboshi.webp",
    alt: "カツオノエボシ(Physalia utriculus)の写真",
    credit: {
      author: "Jessicager93",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Live_Physalia_utriculus_showing_zooids_and_fishing_tentacles.jpg",
    },
  },
  {
    slug: "kabutokurage",
    file: "kabutokurage.webp",
    alt: "カブトクラゲ(Bolinopsis mikado)の写真",
    credit: {
      author: "KENPEI",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Bolinopsis_mikado1.jpg",
    },
  },
  {
    slug: "kamikurage",
    file: "kamikurage.webp",
    alt: "カミクラゲ(Spirocodon saltatrix)の写真",
    credit: {
      author: "Σ64",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Spirocodon_saltator_02.jpg",
    },
  },
  {
    slug: "colorjellyfish",
    file: "colorjellyfish.webp",
    alt: "カラージェリーフィッシュ(Catostylus mosaicus)の写真",
    credit: {
      author: "Dovermanuk",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Jelly_Blubber!.jpg",
    },
  },
  {
    slug: "karakasakurage",
    file: "karakasakurage.webp",
    alt: "カラカサクラゲ(Liriope tetraphylla)の写真",
    credit: {
      author: "OpenCage",
      license: "CC BY-SA 2.5",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.5/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Liriope_tetraphylla_by_OpenCage.jpg",
    },
  },
  {
    slug: "kitakabutokurage",
    file: "kitakabutokurage.webp",
    alt: "キタカブトクラゲ(Bolinopsis infundibulum)の写真",
    credit: {
      author: "John Rusk from Berkeley, CA, United States of America",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:J20161104-0058%E2%80%94Bolinopsis_infundibulum%E2%80%94Monterey_Bay_Aquarium_(30547378630).jpg",
    },
  },
  {
    slug: "kitamizukurage",
    file: "kitamizukurage.webp",
    alt: "キタミズクラゲ(Aurelia limbata)の写真",
    credit: {
      author: "Raita Futo from Tokyo, Japan",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Kamo_Aquarium_Jellyfish_(51988501139).jpg",
    },
  },
  {
    slug: "kitayuureikurage",
    file: "kitayuureikurage.webp",
    alt: "キタユウレイクラゲ(Cyanea capillata)の写真",
    credit: {
      author: "Bjoertvedt",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cyanea_capillata_IMG_3208_kjosbukta.JPG",
    },
  },
  {
    slug: "cannonballjelly",
    file: "cannonballjelly.webp",
    alt: "キャノンボールジェリー(Stomolophus meleagris)の写真",
    credit: {
      author: "ערן",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cannonball_Jellyfih_Israel_Aquarium1.jpg",
    },
  },
  {
    slug: "giyamankurage",
    file: "giyamankurage.webp",
    alt: "ギヤマンクラゲ(Tima nigroannulata)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Tima_nigroannulata_Enosui1.jpg",
    },
  },
  {
    slug: "ginkakurage",
    file: "ginkakurage.webp",
    alt: "ギンカクラゲ(Porpita porpita)の写真",
    credit: {
      author: "Adityamadhav83",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:(Porpita_porpita)_Blue_button_in_Bay_of_Bengal_01.JPG",
    },
  },
  {
    slug: "cotylorhiza",
    file: "cotylorhiza.webp",
    alt: "コティロリーザ・ツベルクラータ(Cotylorhiza tuberculata)の写真",
    credit: {
      author: "Esculapio",
      license: "CC BY 2.5",
      licenseUrl: "https://creativecommons.org/licenses/by/2.5/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Addaura_048_Cotylorhiza_tuberculata.jpg",
    },
  },
  {
    slug: "compassjellyfish",
    file: "compassjellyfish.webp",
    alt: "コンパスジェリー(Chrysaora hysoscella)の写真",
    credit: {
      author: "Aminhadia72",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Compass_Jellyfish_(Chrysaora_hysoscella).jpg",
    },
  },
  {
    slug: "sakasakurage",
    file: "sakasakurage.webp",
    alt: "サカサクラゲ(Cassiopea sp.)の写真",
    credit: {
      author: "ARandomName123",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cassiopea_bottom.jpg",
    },
  },
  {
    slug: "samukurage",
    file: "samukurage.webp",
    alt: "サムクラゲ(Phacellophora camtschatica)の写真",
    credit: {
      author: "Σ64",
      license: "CC BY 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Phacellophora_camtschatica_02.jpg",
    },
  },
  {
    slug: "sarushiakurage",
    file: "sarushiakurage.webp",
    alt: "サルシアクラゲ(Sarsia tubulosa)の写真",
    credit: {
      author: "Aino Hosia/Universitetsmuseet i Bergen, Universitetet i Bergen",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Sarsia_tubulosa.jpg",
    },
  },
  {
    slug: "seawalnut",
    file: "seawalnut.webp",
    alt: "シーウォルナッツ(Mnemiopsis leidyi)の写真",
    credit: {
      author: "Yuliia Baiandina",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Ctenophora_Mnemiopsis_leidyi_2.png",
    },
  },
  {
    slug: "solida",
    file: "solida.webp",
    alt: "ソリダ(Aurelia solida)の写真",
    credit: {
      author: "Diego Delso",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Medusa_(Aurelia_solida),_mar_Rojo,_Egipto,_2023-04-16,_DD_55.jpg",
    },
  },
  {
    slug: "tamakurage",
    file: "tamakurage.webp",
    alt: "タマクラゲ(Cytaeis uchidae)の写真",
    credit: {
      author: "しょうゆなす",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Cytaeis_uchidae_Rees.jpg",
    },
  },
  {
    slug: "chichukaibenikurage",
    file: "chichukaibenikurage.webp",
    alt: "チチュウカイベニクラゲ(Turritopsis dohrnii)の写真",
    credit: {
      author: "Dr. Karen J. Osborn",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Turritopsisdohrnii.jpeg",
    },
  },
  {
    slug: "choukurage",
    file: "choukurage.webp",
    alt: "チョウクラゲ(Ocyropsis fusca)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Ocyropsis_fusca_Uminomori.jpg",
    },
  },
  {
    slug: "tsunokurage",
    file: "tsunokurage.webp",
    alt: "ツノクラゲ(Leucothea japonica)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Leucothea_japonica_Umikirara2.jpg",
    },
  },
  {
    slug: "dofurainkurage",
    file: "dofurainkurage.webp",
    alt: "ドフラインクラゲ(Nemopsis dofleini)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Nemopsis_dofleini_Enosui.jpg",
    },
  },
  {
    slug: "punctata",
    file: "punctata.webp",
    alt: "ナンヨウタコクラゲ(Phyllorhiza punctata)の写真",
    credit: {
      author: "Luc Viatour / https://Lucnix.be",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Meduses-Phyllorhiza_punctata-Nausicaa-07-2024-Luc-Viatour.jpg",
    },
  },
  {
    slug: "purplestripedjelly",
    file: "purplestripedjelly.webp",
    alt: "パープルストライプトジェリー(Chrysaora colorata)の写真",
    credit: {
      author: "Daderot",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Chrysaora_colorata_-_Monterey_Bay_Aquarium_-_DSC07249.JPG",
    },
  },
  {
    slug: "hanagasakurage",
    file: "hanagasakurage.webp",
    alt: "ハナガサクラゲ(Olindias formosus)の写真",
    credit: {
      author: "Σ64",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Olindias_formosa_01.jpg",
    },
  },
  {
    slug: "habukurage",
    file: "habukurage.webp",
    alt: "ハブクラゲ(Chironex yamaguchii)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Chironex_yamaguchii_Enosui_2.jpg",
    },
  },
  {
    slug: "pulmo",
    file: "pulmo.webp",
    alt: "パルモ(Rhizostoma pulmo)の写真",
    credit: {
      author: "Francesco Ranieri",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Fatamorgana_-_Rhizostoma_Pulmo.JPG",
    },
  },
  {
    slug: "higasakurage",
    file: "higasakurage.webp",
    alt: "ヒガサクラゲ(Haliclystus stejnegeri)の写真",
    credit: {
      author: "Minette Layne",
      license: "CC BY-SA 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Haliclystus_stejnegeri_1.jpg",
    },
  },
  {
    slug: "hizenkurage",
    file: "hizenkurage.webp",
    alt: "ヒゼンクラゲ(Rhopilema hispidum)の写真",
    credit: {
      author: "呂一起(Lu i-chi)",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Rhopilema_hispidum_(71152794).jpg",
    },
  },
  {
    slug: "bizenkurage",
    file: "bizenkurage.webp",
    alt: "ビゼンクラゲ(Rhopilema asamushi)の写真",
    credit: {
      author: "Totti",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Rhopilema_asamushi_Kaiyukan_2.jpg",
    },
  },
  {
    slug: "hitodamakurage",
    file: "hitodamakurage.webp",
    alt: "緑がかった海の中を、青紫のかさから細い触手を長く垂らして泳ぐヒトダマクラゲ(Cyanea lamarckii)の写真",
    credit: {
      author: "Erling Svensen/Ocean Photo",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Bl%C3%A5_brennmanet_(Cyanea_lamarckii).jpg",
      edit: "かさのまわりを横長に切り抜き",
    },
  },
  {
    slug: "plocamiaseanettle",
    file: "plocamiaseanettle.webp",
    alt: "プロカミアシーネットル(Chrysaora plocamia)の写真",
    credit: {
      author: "Σ64",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Chrysaora_plocamia_03.jpg",
    },
  },
  {
    slug: "mamizukurage",
    file: "mamizukurage.webp",
    alt: "マミズクラゲ(Craspedacusta sowerbii)の写真",
    credit: {
      author: "OpenCage",
      license: "CC BY-SA 2.5",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/2.5/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Craspedacusta_sowerbyi_by_OpenCage.jpg",
    },
  },
  {
    slug: "mizukurage",
    file: "mizukurage.webp",
    alt: "黒い背景に青く光る、四つ葉のような模様の透けたかさを持つ、ミズクラゲの仲間(Aurelia aurita)の写真",
    credit: {
      author: "Hans Hillewaert",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:Aurelia_aurita_2.jpg",
      edit: "左右に黒い余白を足し",
    },
  },
  {
    slug: "yanagikurage",
    file: "yanagikurage.webp",
    alt: "ヤナギクラゲ(Chrysaora fuscescens)の写真",
    credit: {
      author: "Luc Viatour / https://Lucnix.be",
      license: "CC BY-SA 3.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:02-Meduses-Chrysaora_fuscescens-Nausicaa-07-2024-Luc-Viatour.jpg",
    },
  },
];

const BY_FILE = new Map(PHOTOS.map((p) => [p.file, p.credit]));

/** ファイル名からクレジット。ここに無い写真(管理画面で入れたものなど)は null。 */
export function creditFor(file: string | null | undefined): PhotoCredit | null {
  return (file && BY_FILE.get(file)) || null;
}

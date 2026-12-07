import type { NewElection, NewJellyfish } from "../schema";

/**
 * 開発用のサンプルのクラゲ(モック `design/mock/Vote.dc.html` の6種)。
 * 本番に入れる 48 種の本データは #27 で作る。
 */
export const SAMPLE_JELLYFISHES: NewJellyfish[] = [
  { slug: "mizukurage", name: "ミズクラゲ", summary: "いちばん身近なクラゲ。四つ葉のクローバー模様がチャームポイント。", color: "#ff9ecb", sortOrder: 1 },
  { slug: "takokurage", name: "タコクラゲ", summary: "傘の縁の模様がかわいい、水族館の人気者。", color: "#b9a4ff", sortOrder: 2 },
  { slug: "hanagasakurage", name: "ハナガサクラゲ", summary: "花がさのような傘と、きらきら光る触手。", color: "#7ee8e0", sortOrder: 3 },
  { slug: "andonkurage", name: "アンドンクラゲ", summary: "四角い傘が行灯みたい。ちいさくて元気。", color: "#ffc09f", sortOrder: 4 },
  { slug: "sakasakurage", name: "サカサクラゲ", summary: "さかさまで暮らす、ちょっと変わり者。", color: "#8fd0ff", sortOrder: 5 },
  { slug: "yuureikurage", name: "ユウレイクラゲ", summary: "ひらひらのレースみたいな腕が優雅。", color: "#ffe38f", sortOrder: 6 },
];

/** 開発用のサンプルの回。本番の第1回の期間は #25 で決める。 */
export const SAMPLE_ELECTION: NewElection = {
  slug: "sample",
  title: "サンプル総選挙",
  startsOn: "2026-01-01",
  endsOn: "2026-12-31",
};

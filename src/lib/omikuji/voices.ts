import { lookOf, type KurageShape } from "@/lib/tank/species";

/** 相棒クラゲのひとこと。種ごとではなく、絵の形(13種類)ごとに持つ。 */
export const VOICES: Record<KurageShape, string> = {
  nettle: "長い触手で、いい知らせをたぐりよせておくね。",
  moon: "まんまる気分でいこう。今年もそばにいるよ。",
  root: "どっしり泳ぐよ。迷ったら、あとをついてきて。",
  upside: "ときには、さかさまから眺めてみるのもいいよ。",
  box: "気になるほうへ、すいっと進んじゃおう。",
  hydro: "小さな一歩も、ちゃんと泳いだうちだよ。",
  comb: "きらっと光る瞬間を、見逃さないでね。",
  belt: "長い目でいこう。ゆらゆらしても大丈夫。",
  float: "風まかせの日があってもいいんだよ。",
  disc: "くるっと回れば、景色が変わるかも。",
  stalked: "根を張って待つのも、立派な作戦だよ。",
  frill: "おしゃれして出かけると、いいことあるかも。",
  quad: "四方八方、どこへ行っても応援してるよ。",
};

export function voiceOf(slug: string): string {
  return VOICES[lookOf(slug).shape];
}

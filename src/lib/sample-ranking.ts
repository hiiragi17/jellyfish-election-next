/**
 * トップの暫定ランキングに出す仮データ(サンプル)。
 * 実データは #9(DB)・#10(投票 API)ができたら置き換える。
 */
export type SampleRank = { rank: 1 | 2 | 3; name: string; votes: number; color: string };

export const SAMPLE_TOP3: readonly SampleRank[] = [
  { rank: 1, name: "ミズクラゲ", votes: 1502, color: "#ff9ecb" },
  { rank: 2, name: "タコクラゲ", votes: 1284, color: "#b9a4ff" },
  { rank: 3, name: "ハナガサクラゲ", votes: 1107, color: "#7ee8e0" },
];

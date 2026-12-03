/** クラゲの色(モックで使っている6色)。 */
export const JELLYFISH_COLORS = {
  pink: "#ff9ecb",
  lilac: "#b9a4ff",
  mint: "#7ee8e0",
  sky: "#8fd0ff",
  peach: "#ffc09f",
  yellow: "#ffe38f",
} as const;

export type JellyfishColorName = keyof typeof JELLYFISH_COLORS;
export const JELLYFISH_COLOR_LIST: readonly string[] = Object.values(JELLYFISH_COLORS);

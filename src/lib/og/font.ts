/**
 * OGP 画像用の日本語フォント(Zen Maru Gothic)を、Google Fonts から「使う文字だけ」取る。
 * 日本語フォントは丸ごとだと数 MB あるので、`text=` で必要な文字に絞る(数十 KB になる)。
 * 取れなければ null(画像は文字なしで作る)。
 */
const CSS_URL = "https://fonts.googleapis.com/css2";
const TIMEOUT_MS = 4000;

type Fetch = typeof fetch;

export async function loadSubsetFont(text: string, weight = 700, fetchImpl: Fetch = fetch): Promise<ArrayBuffer | null> {
  const chars = [...new Set(text)].join("");
  if (!chars) return null;
  try {
    const params = new URLSearchParams({ family: `Zen Maru Gothic:wght@${weight}`, text: chars });
    const css = await fetchImpl(`${CSS_URL}?${params.toString()}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!css.ok) return null;
    // next/og が読めるのは TrueType / OpenType / WOFF だけ(WOFF2 は読めない)
    const match = /src:\s*url\((https:\/\/[^)]+)\)\s*format\(['"](?:truetype|opentype|woff)['"]\)/.exec(await css.text());
    if (!match) return null;
    const font = await fetchImpl(match[1], { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!font.ok) return null;
    return await font.arrayBuffer();
  } catch (error) {
    console.error("OGP 画像のフォントを取れませんでした", error);
    return null;
  }
}

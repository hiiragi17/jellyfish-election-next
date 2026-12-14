import type { RankedJellyfish } from "@/lib/db/queries";

/**
 * 開票結果のカード(OGP 画像・共有 URL)の版。カードに出る中身(受付中か・クラゲ・名前・票数)が変わると別の値になる。
 * 総票数だけだと、受付が終わったときや、クラゲの削除で票が減ってから戻ったときに、前と同じ URL になってしまう。
 */
export function rankingVersion({ open, items }: { open: boolean; items: Pick<RankedJellyfish, "id" | "name" | "votes">[] }): string {
  const source = `${open ? "o" : "c"}|${items.map((i) => `${i.id}:${i.name}:${i.votes}`).join("|")}`;
  let hash = 0x811c9dc5; // FNV-1a(32bit)
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(36);
}

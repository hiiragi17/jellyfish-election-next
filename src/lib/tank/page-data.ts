import { getAllJellyfishes, type Db } from "@/lib/db/queries";

/** 水槽づくりで使う、クラゲ 1 種ぶん。見た目は `species.ts` が slug で持つ。 */
export type TankJellyfish = {
  slug: string;
  name: string;
  summary: string;
  taxClass: string | null;
  scientificName: string | null;
};

export type TankPageData = { status: "ok"; jellyfishes: TankJellyfish[] } | { status: "unavailable" };

/** `/tank` に出すデータ(並び順のまま)。DB に繋がらなければ unavailable。 */
export async function loadTankPageData(getDatabase: () => Db): Promise<TankPageData> {
  try {
    const list = await getAllJellyfishes(getDatabase());
    return {
      status: "ok",
      jellyfishes: list.map((j) => ({ slug: j.slug, name: j.name, summary: j.summary, taxClass: j.taxClass, scientificName: j.scientificName })),
    };
  } catch (error) {
    console.error("水槽づくりのデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

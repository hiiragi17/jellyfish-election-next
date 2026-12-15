import { getAllJellyfishes, type Db } from "@/lib/db/queries";
import { TANK_SPECIES } from "./species";

/** 水槽に入れられるクラゲ(一覧用の最小限)。 */
export type TankJellyfish = { slug: string; name: string; summary: string; taxClass: string | null };

export type TankPageData = { status: "ok"; jellyfishes: TankJellyfish[] } | { status: "unavailable" };

/** 水槽づくりのページに出すデータ。見た目データのないクラゲ(管理画面で増えたもの)は入れられない。 */
export async function loadTankPageData(getDatabase: () => Db): Promise<TankPageData> {
  try {
    const list = await getAllJellyfishes(getDatabase());
    return {
      status: "ok",
      jellyfishes: list
        .filter((j) => TANK_SPECIES[j.slug])
        .map((j) => ({ slug: j.slug, name: j.name, summary: j.summary, taxClass: j.taxClass })),
    };
  } catch (error) {
    console.error("水槽づくりのデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

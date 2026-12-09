import { getAllJellyfishes, type Db } from "@/lib/db/queries";
import { groupByClass, type ZukanGroup } from "./group";

export type ZukanPageData = { status: "ok"; groups: ZukanGroup[]; total: number } | { status: "unavailable" };

/** クラゲ図鑑ページに出すデータ。DB に繋がらなければ unavailable。 */
export async function loadZukanPageData(getDatabase: () => Db): Promise<ZukanPageData> {
  try {
    const list = await getAllJellyfishes(getDatabase());
    return { status: "ok", groups: groupByClass(list), total: list.length };
  } catch (error) {
    console.error("クラゲ図鑑のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

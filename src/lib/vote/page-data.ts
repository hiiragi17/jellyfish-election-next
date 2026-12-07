import { getActiveElection, getRanking, type Db, type RankedJellyfish } from "@/lib/db/queries";
import type { Election } from "@/lib/db/schema";

export type VotePageData =
  | { status: "open"; election: Election; items: RankedJellyfish[] }
  | { status: "closed" }
  | { status: "unavailable" };

/** 投票一覧ページに出すデータ。開催中の回がなければ closed、DB に繋がらなければ unavailable。 */
export async function loadVotePageData(getDatabase: () => Db): Promise<VotePageData> {
  try {
    const db = getDatabase();
    const election = await getActiveElection(db);
    if (!election) return { status: "closed" };
    return { status: "open", election, items: await getRanking(db, election.id) };
  } catch (error) {
    console.error("投票一覧のデータを読めませんでした", error);
    return { status: "unavailable" };
  }
}

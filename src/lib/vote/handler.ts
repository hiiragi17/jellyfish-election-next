import { eq } from "drizzle-orm";
import { getActiveElection, type Db } from "@/lib/db/queries";
import { jellyfishes } from "@/lib/db/schema";
import { MAX_SERIAL_ID } from "@/lib/db/ids";
import { castVote, getRemainingVotes } from "./cast";
import { identify, isJsonRequest, json, type VisitorDeps } from "./visitor";

export { VOTER_COOKIE } from "./visitor";

type Deps = VisitorDeps & {
  db: Db;
  /** ボット対策(Turnstile)の確認。使わないときは渡さない */
  verifyHuman?: (token: unknown) => Promise<boolean>;
};

/** GET: 今日あと何票入れられるか。 */
export async function handleVoteGet(req: Request, deps: Deps): Promise<Response> {
  const election = await getActiveElection(deps.db);
  if (!election) return json({ error: "no_active_election" }, 503);
  const { voterHash, setCookie } = identify(req, deps);
  const remaining = await getRemainingVotes(deps.db, { electionId: election.id, voterHash });
  return json({ remaining }, 200, [setCookie]);
}

/** POST: 1票入れる。本文は `{ "jellyfishId": 数値, "turnstileToken"?: 文字列 }`。 */
export async function handleVotePost(req: Request, deps: Deps): Promise<Response> {
  // 他サイトのフォームからの送信を防ぐ(JSON はクロスサイトの単純なフォームでは送れない)
  if (!isJsonRequest(req)) {
    return json({ error: "unsupported_media_type" }, 415);
  }
  const body: unknown = await req.json().catch(() => null);
  const jellyfishId =
    typeof body === "object" && body !== null ? (body as { jellyfishId?: unknown }).jellyfishId : undefined;
  if (typeof jellyfishId !== "number" || !Number.isSafeInteger(jellyfishId) || jellyfishId <= 0 || jellyfishId > MAX_SERIAL_ID) {
    return json({ error: "invalid_jellyfish" }, 400);
  }

  const election = await getActiveElection(deps.db);
  if (!election) return json({ error: "no_active_election" }, 503);

  const [jelly] = await deps.db
    .select({ id: jellyfishes.id })
    .from(jellyfishes)
    .where(eq(jellyfishes.id, jellyfishId))
    .limit(1);
  if (!jelly) return json({ error: "jellyfish_not_found" }, 404);

  // 入力と回を確かめたあとで問い合わせる(トークンは1回しか使えない)
  if (deps.verifyHuman && !(await deps.verifyHuman((body as { turnstileToken?: unknown }).turnstileToken))) {
    return json({ error: "bot_check" }, 403);
  }

  const { voterHash, ipHash, setCookie } = identify(req, deps);
  const result = await castVote(deps.db, { electionId: election.id, voterHash, ipHash, jellyfishId });
  if (result.ok) return json({ remaining: result.remaining }, 201, [setCookie]);
  const status = result.reason === "daily_limit" ? 403 : 429;
  return json({ error: result.reason, remaining: result.remaining }, status, [setCookie]);
}

import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getActiveElection, type Db } from "@/lib/db/queries";
import { jellyfishes } from "@/lib/db/schema";
import { castVote, getRemainingVotes } from "./cast";
import { hashValue } from "./hash";

export const VOTER_COOKIE = "jf-voter";
const ONE_YEAR = 60 * 60 * 24 * 365;

type Deps = { db: Db; secret: string; secureCookie?: boolean };

function json(body: unknown, status: number, extraHeaders?: string[]) {
  const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
  for (const h of extraHeaders ?? []) headers.append("set-cookie", h);
  return new Response(JSON.stringify(body), { status, headers });
}

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k === name) return rest.join("=") || null;
  }
  return null;
}

/** プロキシ越しの先頭の IP。取れなければ "unknown"(全員が同じ IP 扱いになるだけで、落ちはしない)。 */
function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}

function identify(req: Request, { secret, secureCookie }: Deps) {
  const existing = readCookie(req, VOTER_COOKIE);
  const id = existing && /^[0-9a-f-]{36}$/.test(existing) ? existing : randomUUID();
  const cookie =
    `${VOTER_COOKIE}=${id}; Path=/; Max-Age=${ONE_YEAR}; HttpOnly; SameSite=Lax` + (secureCookie ? "; Secure" : "");
  return {
    voterHash: hashValue(secret, "voter", id),
    ipHash: hashValue(secret, "ip", clientIp(req)),
    setCookie: cookie,
  };
}

/** GET: 今日あと何票入れられるか。 */
export async function handleVoteGet(req: Request, deps: Deps): Promise<Response> {
  const election = await getActiveElection(deps.db);
  if (!election) return json({ error: "no_active_election" }, 503);
  const { voterHash, setCookie } = identify(req, deps);
  const remaining = await getRemainingVotes(deps.db, { electionId: election.id, voterHash });
  return json({ remaining }, 200, [setCookie]);
}

/** POST: 1票入れる。本文は `{ "jellyfishId": 数値 }`。 */
export async function handleVotePost(req: Request, deps: Deps): Promise<Response> {
  // 他サイトのフォームからの送信を防ぐ(JSON はクロスサイトの単純なフォームでは送れない)
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "unsupported_media_type" }, 415);
  }
  const body: unknown = await req.json().catch(() => null);
  const jellyfishId =
    typeof body === "object" && body !== null ? (body as { jellyfishId?: unknown }).jellyfishId : undefined;
  if (typeof jellyfishId !== "number" || !Number.isSafeInteger(jellyfishId) || jellyfishId <= 0) {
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

  const { voterHash, ipHash, setCookie } = identify(req, deps);
  const result = await castVote(deps.db, { electionId: election.id, voterHash, ipHash, jellyfishId });
  if (result.ok) return json({ remaining: result.remaining }, 201, [setCookie]);
  const status = result.reason === "daily_limit" ? 403 : 429;
  return json({ error: result.reason, remaining: result.remaining }, status, [setCookie]);
}

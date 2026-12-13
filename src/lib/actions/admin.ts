"use server";

import { redirect } from "next/navigation";
import { adminConfig, endSession, isAdmin, startSession } from "@/lib/admin/auth";
import {
  parseElectionForm,
  parseJellyfishForm,
  type ElectionField,
  type FormState,
  type JellyfishField,
} from "@/lib/admin/forms";
import {
  createElection,
  createJellyfish,
  deleteJellyfish,
  findOverlappingElection,
  isUniqueViolation,
  updateElection,
  updateJellyfish,
} from "@/lib/admin/queries";
import { checkPassword } from "@/lib/admin/session";
import { expireTags } from "@/lib/cache/invalidate";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { deleteComment } from "@/lib/comments/comments";
import { getDb } from "@/lib/db";

/**
 * 管理画面(#13)の Server Actions。誰でも直接呼べる API と同じなので、ログインの確認は各関数の最初で必ずする。
 * 保存できたら公開ページのキャッシュを捨て(#68)、一覧へ戻し、`?done=` で結果を知らせる。
 */

export type LoginState = { error?: string };

/** パスワードを間違えたときに待たせる時間(手当たり次第に試す速さを落とす) */
const LOGIN_FAILURE_DELAY_MS = 1000;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const config = adminConfig();
  if (!config) return { error: "管理画面の設定(ADMIN_PASSWORD と SESSION_SECRET)がまだありません。docs/admin.md を見てください。" };
  const password = formData.get("password");
  if (typeof password !== "string" || !checkPassword(config, password)) {
    await new Promise((r) => setTimeout(r, LOGIN_FAILURE_DELAY_MS));
    return { error: "パスワードが違います。" };
  }
  await startSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}

async function ensureAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

const SAVE_FAILED = "保存できませんでした。時間をおいて、もう一度試してください。";

export async function saveJellyfish(
  id: number | null,
  _prev: FormState<JellyfishField>,
  formData: FormData,
): Promise<FormState<JellyfishField>> {
  await ensureAdmin();
  const parsed = parseJellyfishForm(formData);
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  const values = Object.fromEntries(formData) as Partial<Record<JellyfishField, string>>;
  try {
    if (id === null) {
      await createJellyfish(getDb(), parsed.value);
    } else if (!(await updateJellyfish(getDb(), id, parsed.value))) {
      return { message: "このクラゲは見つかりませんでした(ほかの画面で消された可能性があります)。", values };
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "この URL 名はほかのクラゲが使っています" }, values };
    console.error("クラゲを保存できませんでした", error);
    return { message: SAVE_FAILED, values };
  }
  expireTags([CACHE_TAGS.jellyfish]);
  redirect(`/admin?done=${id === null ? "created" : "updated"}`);
}

export async function removeJellyfish(id: number): Promise<void> {
  await ensureAdmin();
  await deleteJellyfish(getDb(), id);
  // 票とコメントもいっしょに消える
  expireTags([CACHE_TAGS.jellyfish, CACHE_TAGS.votes, CACHE_TAGS.comments]);
  redirect("/admin?done=deleted");
}

/** コメントを1件消す(#11)。もう消えていても、一覧へ戻すだけ。 */
export async function removeComment(id: number): Promise<void> {
  await ensureAdmin();
  await deleteComment(getDb(), id);
  expireTags([CACHE_TAGS.comments]);
  redirect("/admin/comments?done=deleted");
}

export async function saveElection(
  id: number | null,
  _prev: FormState<ElectionField>,
  formData: FormData,
): Promise<FormState<ElectionField>> {
  await ensureAdmin();
  const parsed = parseElectionForm(formData);
  if (!parsed.ok) return { errors: parsed.errors, values: parsed.values };
  const values = Object.fromEntries(formData) as Partial<Record<ElectionField, string>>;
  try {
    const db = getDb();
    const overlap = await findOverlappingElection(db, parsed.value, id ?? undefined);
    if (overlap) {
      const msg = `「${overlap.title}」(${overlap.startsOn}〜${overlap.endsOn})と期間が重なっています`;
      return { errors: { startsOn: msg }, values };
    }
    if (id === null) {
      await createElection(db, parsed.value);
    } else if (!(await updateElection(db, id, parsed.value))) {
      return { message: "この回は見つかりませんでした。", values };
    }
  } catch (error) {
    if (isUniqueViolation(error)) return { errors: { slug: "この URL 名はほかの回が使っています" }, values };
    console.error("回を保存できませんでした", error);
    return { message: SAVE_FAILED, values };
  }
  expireTags([CACHE_TAGS.elections]);
  redirect(`/admin/elections?done=${id === null ? "created" : "updated"}`);
}

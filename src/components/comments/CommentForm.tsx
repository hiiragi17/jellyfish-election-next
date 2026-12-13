"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { BODY_MAX, NICKNAME_MAX, charCount } from "@/lib/comments/limits";

const MESSAGES: Record<string, string> = {
  empty_body: "コメントを書いてね。",
  body_too_long: `コメントは${BODY_MAX}文字までです。`,
  nickname_too_long: `ニックネームは${NICKNAME_MAX}文字までです。`,
  has_link: "URL は書けません。",
  too_fast: "続けて書くときは、少し待ってからにしてね。",
  daily_limit: "きょう書けるコメントの数を使い切りました。また明日書いてね。",
  ip_limit: "この回線からのコメントが多すぎます。しばらく待ってから書いてね。",
  ng_word: "使えない言葉が含まれているため、書きこめません。",
  blocked: "このコメント欄には書きこめません。",
  jellyfish_not_found: "このクラゲが見つかりませんでした。",
  other: "書きこめませんでした。少し待ってから、もう一度試してね。",
};

type Notice = { kind: "ok" | "error"; text: string };

/** コメントを書くフォーム。書けたら、ページを取り直して一覧に出す。 */
export function CommentForm({ jellyfishId, jellyfishName }: { jellyfishId: number; jellyfishName: string }) {
  const router = useRouter();
  const id = useId();
  const [nickname, setNickname] = useState("");
  const [body, setBody] = useState("");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const length = charCount(body);
  const tooLong = length > BODY_MAX;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    if (!body.trim()) {
      setNotice({ kind: "error", text: MESSAGES.empty_body });
      return;
    }
    const sent = body;
    setPending(true);
    setNotice(null);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jellyfishId, nickname, body: sent }),
      });
      if (res.status === 201) {
        // 待っているあいだに書き足した本文は消さない(送ったときのままなら空にする)
        setBody((current) => (current === sent ? "" : current));
        setNotice({ kind: "ok", text: "コメントを書きこみました!" });
        router.refresh();
      } else {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        const key = data.error && Object.hasOwn(MESSAGES, data.error) ? data.error : "other";
        setNotice({ kind: "error", text: MESSAGES[key] });
      }
    } catch {
      setNotice({ kind: "error", text: MESSAGES.other });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="card comment-form" onSubmit={submit} noValidate>
      <div className="comment-field">
        <label htmlFor={`${id}-nickname`}>ニックネーム(なくてもOK)</label>
        <input
          id={`${id}-nickname`}
          className="comment-input"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          maxLength={NICKNAME_MAX * 2}
          autoComplete="nickname"
        />
      </div>
      <div className="comment-field">
        <label htmlFor={`${id}-body`}>{jellyfishName}へのコメント</label>
        <textarea
          id={`${id}-body`}
          className="comment-input comment-textarea"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          aria-invalid={tooLong || undefined}
          aria-describedby={`${id}-count ${id}-hint`}
        />
        <p className="comment-meta">
          <span id={`${id}-hint`}>URL は書けません。</span>
          <span id={`${id}-count`} className={tooLong ? "is-over" : undefined}>
            {length} / {BODY_MAX}文字
          </span>
        </p>
      </div>
      <div className="comment-actions">
        <button type="submit" className="btn btn-main" disabled={pending || tooLong}>
          {pending ? "書きこみ中…" : "書きこむ"}
        </button>
      </div>
      <p className={`vote-notice${notice ? ` is-${notice.kind}` : ""}`} role="status" aria-live="polite">
        {notice?.text}
      </p>
    </form>
  );
}

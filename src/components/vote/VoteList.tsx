"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { AnimatedNumber } from "./AnimatedNumber";

export type VoteItem = {
  id: number;
  name: string;
  summary: string;
  color: string;
  imageFile: string | null;
  imageAlt: string | null;
  votes: number;
};

const DAILY_VOTES = 3;
const BURST_MS = 800;
const BURST_BUBBLES = [0, 1, 2, 3, 4, 5];

const MESSAGES = {
  daily_limit: "きょうの3票は使い切りました。日本時間の0時になったら、また投票できます。",
  too_fast: "ちょっと速すぎるみたい。少し待ってから、もう一度押してね。",
  ip_limit: "この回線からの投票が多すぎるため、いまは受け付けられません。",
  no_active_election: "いまは投票を受け付けていません。",
  other: "投票できませんでした。時間をおいて、もう一度試してね。",
} as const;

type Notice = { kind: "ok" | "error"; text: string } | null;

export function VoteList({ items }: { items: VoteItem[] }) {
  const [counts, setCounts] = useState<Record<number, number>>(() =>
    Object.fromEntries(items.map((i) => [i.id, i.votes])),
  );
  const [remaining, setRemaining] = useState<number | null>(null);
  // 初回の残り票の取得が終わるまで投票させない(終わる前に POST すると、Cookie が2つ発行されて上書きされ、票数を数え間違える)
  const [ready, setReady] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [bursts, setBursts] = useState<Record<number, number>>({});
  const burstSeq = useRef(0);

  // 今日の残り票数。Cookie が初めてのときは、ここで発行される
  useEffect(() => {
    let cancelled = false;
    fetch("/api/vote")
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { remaining?: number } | null) => {
        if (!cancelled && typeof body?.remaining === "number") setRemaining(body.remaining);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function burst(id: number) {
    const key = ++burstSeq.current;
    setBursts((b) => ({ ...b, [id]: key }));
    setTimeout(() => setBursts((b) => (b[id] === key ? { ...b, [id]: 0 } : b)), BURST_MS);
  }

  async function vote(item: VoteItem) {
    if (!ready || pendingId !== null) return;
    setPendingId(item.id);
    setNotice(null);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jellyfishId: item.id }),
      });
      const body = (await res.json().catch(() => ({}))) as { remaining?: number; error?: string };
      if (res.status === 201) {
        setCounts((c) => ({ ...c, [item.id]: (c[item.id] ?? 0) + 1 }));
        if (typeof body.remaining === "number") setRemaining(body.remaining);
        burst(item.id);
        setNotice({ kind: "ok", text: `${item.name}に1票入れました!` });
      } else {
        if (typeof body.remaining === "number") setRemaining(body.remaining);
        const known = body.error && body.error in MESSAGES ? (body.error as keyof typeof MESSAGES) : "other";
        setNotice({ kind: "error", text: MESSAGES[known] });
      }
    } catch {
      setNotice({ kind: "error", text: MESSAGES.other });
    } finally {
      setPendingId(null);
    }
  }

  const usedUp = remaining === 0;

  return (
    <>
      <div className="vote-remaining card">
        <span className="vote-remaining-label">きょうの残り票</span>
        <span className="vote-remaining-num">{remaining ?? "–"}</span>
        <span className="vote-remaining-max">/ {DAILY_VOTES}</span>
      </div>
      <p className={`vote-notice${notice ? ` is-${notice.kind}` : ""}`} role="status" aria-live="polite">
        {notice?.text}
      </p>
      <ul className="vote-grid">
        {items.map((item) => (
          <li key={item.id} className="card vote-card">
            <div className="vote-photo" style={{ background: `linear-gradient(135deg, ${item.color}, #5a56c9)` }}>
              {item.imageFile ? (
                <Image
                  src={`/jellyfish/${item.imageFile}`}
                  alt={item.imageAlt ?? item.name}
                  fill
                  sizes="(max-width: 640px) 100vw, 380px"
                  className="vote-photo-img"
                />
              ) : (
                <Jellyfish color={item.color} tentacles={3} width={110} />
              )}
            </div>
            <div className="vote-body">
              <h2 className="vote-name">{item.name}</h2>
              <p className="vote-summary">{item.summary}</p>
              <div className="vote-foot">
                <span className="vote-count">
                  <AnimatedNumber value={counts[item.id] ?? 0} /> <span className="vote-count-unit">票</span>
                </span>
                <span className="vote-action">
                  <button
                    type="button"
                    className="btn btn-main"
                    onClick={() => vote(item)}
                    disabled={!ready || usedUp || pendingId !== null}
                    aria-label={`${item.name}を応援する`}
                  >
                    応援する
                  </button>
                  {bursts[item.id] ? (
                    <span className="vote-burst" aria-hidden="true" key={bursts[item.id]}>
                      {BURST_BUBBLES.map((n) => (
                        <i key={n} style={{ ["--n" as string]: n }} />
                      ))}
                    </span>
                  ) : null}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

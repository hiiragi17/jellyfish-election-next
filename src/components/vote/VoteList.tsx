"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";
import { ShareButtons } from "@/components/share/ShareButtons";
import { jellyfishPageUrl, votedShareText } from "@/lib/share/share";
import { matchesQuery, sortItems, type VoteOrder } from "@/lib/vote/search";
import { msUntilNextJstMidnight, votedTodayStore, type VotedToday } from "@/lib/vote/voted-today";

// 既存の import 先(テスト)のために、ここからも出す
export { msUntilNextJstMidnight };
import { AnimatedNumber } from "./AnimatedNumber";
import { useTurnstile } from "./useTurnstile";

export type VoteItem = {
  id: number;
  slug: string;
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
  bot_check: "ロボットでないことの確認ができませんでした。ページを読み込み直して、もう一度試してね。",
  interactive: "画面の下に出た確認に、こたえてね。",
  sending: "送信中…",
  load_failed: "残りの票数を読み込めませんでした。投票はできます。",
} as const;

/** 今日の残り票数を取る。投票を受け付けていなければ "stopped"、取れなければ null。 */
async function fetchRemaining(): Promise<number | "stopped" | null> {
  try {
    const res = await fetch("/api/vote");
    const body = (await res.json().catch(() => null)) as { remaining?: number; error?: string } | null;
    if (res.status === 503 && body?.error === "no_active_election") return "stopped";
    if (!res.ok) return null;
    return typeof body?.remaining === "number" ? body.remaining : null;
  } catch {
    return null;
  }
}

type Notice = { kind: "ok" | "error"; text: string } | null;

/**
 * `compact` は詳細ページ用。写真と名前のリンクを出さず、残り票・票数・ボタンだけにする。
 * `siteUrl` は共有する詳細ページの絶対 URL を作るのに使う(サーバーで `siteUrl()` を渡す)。
 */
export function VoteList({
  items,
  siteUrl,
  compact = false,
  turnstileSiteKey = null,
}: {
  items: VoteItem[];
  siteUrl: string;
  compact?: boolean;
  /** ボット対策(Turnstile)のサイトキー。null なら使わない */
  turnstileSiteKey?: string | null;
}) {
  const { containerRef: turnstileRef, getToken } = useTurnstile(turnstileSiteKey);
  const router = useRouter();
  const countsOf = (list: VoteItem[]) => Object.fromEntries(list.map((i) => [i.id, i.votes]));
  const [counts, setCounts] = useState<Record<number, number>>(() => countsOf(items));
  // サーバーから新しい票数が届いたら(詳細ページの router.refresh() のあと)、それに合わせる
  const [prevItems, setPrevItems] = useState(items);
  if (items !== prevItems) {
    setPrevItems(items);
    setCounts(countsOf(items));
  }
  const [remaining, setRemaining] = useState<number | null>(null);
  // 初回の残り票の取得が終わるまで投票させない(終わる前に POST すると、Cookie が2つ発行されて上書きされ、票数を数え間違える)
  const [ready, setReady] = useState(false);
  // 開催中の回がなくなったとき(受付停止)
  const [stopped, setStopped] = useState(false);
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  // 押したカードの中にも結果を出す(上の案内は、一覧の下のほうで押すと画面の外にある)
  const [cardResult, setCardResult] = useState<{ id: number; kind: "ok" | "error"; text: string } | null>(null);
  const [bursts, setBursts] = useState<Record<number, number>>({});
  // このページで投票できたクラゲ(共有ボタンを出す)
  const [voted, setVoted] = useState<Record<number, true>>({});
  // きょう、どのクラゲに何票入れたか(再読み込みしても残る印。ブラウザに覚えておく目安で、サーバーの票とは別。#139)。
  // サーバーの描画と食い違わないよう、サーバーでは空として描画し、ブラウザで読み直す
  const votedTodayJson = useSyncExternalStore(votedTodayStore.subscribe, votedTodayStore.getSnapshot, votedTodayStore.getServerSnapshot);
  const votedToday = useMemo(() => JSON.parse(votedTodayJson) as VotedToday, [votedTodayJson]);
  // 名前でさがす・並べ替え(一覧だけ。詳細ページには出さない。#140)。
  // 並びは、サーバーが返した時点の票で決める(投票しても、押したカードが動かない)
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<VoteOrder>("ranking");
  const searchRef = useRef<HTMLInputElement>(null);
  const shown = useMemo(
    () => sortItems(items, order).filter((i) => compact || matchesQuery(i.name, query)),
    [items, order, query, compact],
  );
  const searching = query.trim() !== "";
  const burstSeq = useRef(0);
  const burstTimers = useRef(new Set<ReturnType<typeof setTimeout>>());
  // 画面を閉じた後に、泡を消すタイマーが動かないようにする
  useEffect(() => {
    const timers = burstTimers.current;
    return () => timers.forEach(clearTimeout);
  }, []);

  // 取得した残り票数を画面に反映する。前回の取得失敗・受付停止の案内は、取れたら消す
  const applyRemaining = useCallback((value: number | "stopped" | null) => {
    setStopped(value === "stopped");
    if (value === null) {
      setRemaining(null); // 古い 0 を残さない(残したままだと、ボタンが押せないまま)
      setNotice({ kind: "error", text: MESSAGES.load_failed });
    } else if (value === "stopped") {
      setNotice({ kind: "error", text: MESSAGES.no_active_election });
    } else {
      setRemaining(value);
      setNotice((n) => {
        if (value === 0) return { kind: "ok", text: MESSAGES.daily_limit };
        const stale = n && [MESSAGES.load_failed, MESSAGES.no_active_election].some((m) => n.text === m);
        return stale || n?.text.includes(MESSAGES.daily_limit) ? null : n;
      });
    }
  }, []);

  // 今日の残り票数。Cookie が初めてのときは、ここで発行される
  useEffect(() => {
    let cancelled = false;
    fetchRemaining()
      .then((value) => {
        if (!cancelled) applyRemaining(value);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [applyRemaining]);

  // 日付が変わったら(JST 0:00 / 開いたままのタブに戻ったとき)、票が戻っているので残り票を取り直す
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      void fetchRemaining().then(applyRemaining);
    };
    // 0:00 を過ぎるたびに取り直し、次の 0:00 のタイマーを張り直す
    const arm = () => {
      timer = setTimeout(() => {
        refresh();
        arm();
      }, msUntilNextJstMidnight(Date.now()) + 1000);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    arm();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearTimeout(timer);
    };
  }, [ready, applyRemaining]);

  function burst(id: number) {
    const key = ++burstSeq.current;
    setBursts((b) => ({ ...b, [id]: key }));
    const timer = setTimeout(() => {
      burstTimers.current.delete(timer);
      setBursts((b) => (b[id] === key ? { ...b, [id]: 0 } : b));
    }, BURST_MS);
    burstTimers.current.add(timer);
  }

  async function vote(item: VoteItem) {
    if (!ready || stopped || pendingId !== null) return;
    setPendingId(item.id);
    // 送信中も、読み上げ用の案内(role="status")に出す。ボタンの名前の変化だけだと、無効になったボタンでは聞き逃されやすい。
    // 完了・失敗の案内に置き換わる
    setNotice({ kind: "ok", text: MESSAGES.sending });
    setCardResult(null);
    const fail = (text: string) => {
      setNotice({ kind: "error", text });
      setCardResult({ id: item.id, kind: "error", text });
    };
    try {
      let turnstileToken: string | undefined;
      if (turnstileSiteKey) {
        try {
          turnstileToken = await getToken(() => setNotice({ kind: "ok", text: MESSAGES.interactive }));
        } catch {
          fail(MESSAGES.bot_check);
          return;
        }
      }
      // 日付は、リクエストを送る前に取る(応答が日付をまたいで届いても、送った日の票として数える)
      const sentDay = votedTodayStore.today();
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jellyfishId: item.id, turnstileToken }),
      });
      const body = (await res.json().catch(() => ({}))) as { remaining?: number; error?: string };
      if (res.status === 201) {
        setCounts((c) => ({ ...c, [item.id]: (c[item.id] ?? 0) + 1 }));
        if (typeof body.remaining === "number") setRemaining(body.remaining);
        burst(item.id);
        setVoted((v) => ({ ...v, [item.id]: true }));
        votedTodayStore.add(item.id, sentDay);
        // 詳細ページの順位はサーバーで数えているので、票が入ったら取り直す
        if (compact) router.refresh();
        const thanks = `${item.name}に1票入れました!`;
        // 最後の1票のあとは、上限の説明もカードの中に出す(上の案内が画面の外でも、使い切ったことが分かるように)
        const okText = body.remaining === 0 ? `${thanks} ${MESSAGES.daily_limit}` : thanks;
        setNotice({ kind: "ok", text: okText });
        setCardResult({ id: item.id, kind: "ok", text: okText });
      } else {
        if (typeof body.remaining === "number") setRemaining(body.remaining);
        // 開いたままのページで投票が終わったときも、最初の読み込みのときと同じ受付停止にする(ボタンを押せたままにしない)
        if (body.error === "no_active_election") setStopped(true);
        const known = body.error && body.error in MESSAGES ? (body.error as keyof typeof MESSAGES) : "other";
        fail(MESSAGES[known]);
      }
    } catch {
      fail(MESSAGES.other);
    } finally {
      setPendingId(null);
    }
  }

  const usedUp = remaining === 0;
  // ボタンの文言で、押せない理由を伝える(灰色になるだけだと、受け付けたのか止まったのか分からない)
  const labelOf = (item: VoteItem): string => {
    if (pendingId === item.id) return "送信中…";
    if (stopped) return "受付停止中";
    if (usedUp) return "使い切りました";
    return "応援する";
  };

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
      {!compact && (
        <div className="vote-tools">
          <div className="vote-search">
            <label htmlFor="vote-search" className="vote-search-label">
              クラゲの名前でさがす
            </label>
            <div className="vote-search-row">
              <input
                id="vote-search"
                ref={searchRef}
                type="search"
                className="vote-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="例: あか"
                autoComplete="off"
                enterKeyHint="search"
              />
              {query !== "" && (
                <button
                  type="button"
                  className="btn btn-sub vote-search-clear"
                  onClick={() => {
                    setQuery("");
                    // クリアのボタンは、空になると消える。フォーカスを入力に戻して、続けて入力できるようにする
                    searchRef.current?.focus();
                  }}
                >
                  クリア
                </button>
              )}
            </div>
          </div>
          <div className="vote-order" role="group" aria-label="並べ替え">
            <button type="button" className="vote-order-btn" aria-pressed={order === "ranking"} onClick={() => setOrder("ranking")}>
              いまの順位順
            </button>
            <button type="button" className="vote-order-btn" aria-pressed={order === "kana"} onClick={() => setOrder("kana")}>
              50音順
            </button>
          </div>
          {/* 読み上げ用。role="status" は、上の投票結果の案内に1つだけ持たせる(画面に2つあると、どちらか区別できない) */}
          <p className="vote-found" aria-live="polite">
            {searching
              ? shown.length > 0
                ? `${items.length}匹のうち、${shown.length}匹が見つかりました。`
                : `「${query.trim()}」に合うクラゲは、いません。名前の一部や、ひらがなでも、さがせます。`
              : ""}
          </p>
        </div>
      )}
      <ul className="vote-grid">
        {shown.map((item) => (
          <li key={item.id} className="card vote-card">
            {!compact && (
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

            )}
            <div className="vote-body">
              {!compact && (
                <>
                  <h2 className="vote-name">
                    <Link href={`/vote/${item.slug}`} className="vote-name-link">
                      {item.name}
                    </Link>
                  </h2>
                  <p className="vote-summary">{item.summary}</p>
                </>
              )}
              <div className="vote-foot">
                <span className="vote-count">
                  <AnimatedNumber value={counts[item.id] ?? 0} /> <span className="vote-count-unit">票</span>
                </span>
                <span className="vote-action">
                  <button
                    type="button"
                    className="btn btn-main"
                    onClick={() => vote(item)}
                    disabled={!ready || stopped || usedUp || pendingId !== null}
                    aria-label={labelOf(item) === "応援する" ? `${item.name}を応援する` : `${item.name}を応援する(${labelOf(item)})`}
                  >
                    {labelOf(item)}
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
              {votedToday[item.id] ? (
                <p className="vote-mine">
                  きょう <strong>{votedToday[item.id]}</strong> 票、入れたよ
                </p>
              ) : null}
              {cardResult?.id === item.id ? (
                // 読み上げは、上の role="status" の案内が受け持つ。ここは見た目だけ(二重に読ませない)
                <p className={`vote-card-msg is-${cardResult.kind}`} aria-hidden="true">
                  {cardResult.text}
                </p>
              ) : null}
              {voted[item.id] ? (
                <ShareButtons
                  className="vote-share"
                  text={votedShareText(item.name)}
                  url={jellyfishPageUrl(siteUrl, item.slug)}
                  subject={item.name}
                />
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {turnstileSiteKey ? <div ref={turnstileRef} className="vote-turnstile" /> : null}
    </>
  );
}

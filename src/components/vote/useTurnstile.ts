"use client";

import { useCallback, useEffect, useRef } from "react";
import { TURNSTILE_ACTION } from "@/lib/vote/turnstile";

const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** 確認の操作(チェックを入れるなど)が要るときもあるので、長めに待つ */
const TOKEN_TIMEOUT_MS = 60_000;

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  execute: (widgetId: string) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let loading: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    // 読み込めなかったときは捨てて、次に押したときにもう一度読み込む
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error("Turnstile を読み込めませんでした"));
    };
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail());
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}

type Waiting = { resolve: (token: string) => void; reject: (error: Error) => void; onInteractive: () => void };

/**
 * 投票のたびに、Turnstile のトークンを1つ取る(トークンは1回しか使えない)。`siteKey` がなければ何もしない。
 * ウィジェットは `containerRef` の要素に出る。ふだんは見えず、操作が要るときだけ現れる。
 */
export function useTurnstile(siteKey: string | null) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);
  const waitingRef = useRef<Waiting | null>(null);

  useEffect(() => {
    if (!siteKey) return;
    // 押したときに待たせないよう、先に読み込んでおく
    loadTurnstile().catch(() => {});
    return () => {
      if (widgetRef.current !== null) window.turnstile?.remove(widgetRef.current);
      widgetRef.current = null;
    };
  }, [siteKey]);

  const getToken = useCallback(
    async (onInteractive: () => void): Promise<string> => {
      const api = await loadTurnstile();
      const container = containerRef.current;
      if (!siteKey || !container) throw new Error("Turnstile を表示できません");
      widgetRef.current ??= api.render(container, {
        sitekey: siteKey,
        action: TURNSTILE_ACTION,
        execution: "execute",
        appearance: "interaction-only",
        language: "ja",
        callback: (token: string) => waitingRef.current?.resolve(token),
        "error-callback": () => {
          waitingRef.current?.reject(new Error("Turnstile の確認に失敗しました"));
          return true;
        },
        "timeout-callback": () => waitingRef.current?.reject(new Error("Turnstile の確認が時間切れです")),
        "before-interactive-callback": () => waitingRef.current?.onInteractive(),
      });
      const widgetId = widgetRef.current;
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await new Promise<string>((resolve, reject) => {
          waitingRef.current = { resolve, reject, onInteractive };
          timer = setTimeout(() => reject(new Error("Turnstile の確認が時間切れです")), TOKEN_TIMEOUT_MS);
          api.reset(widgetId);
          api.execute(widgetId);
        });
      } finally {
        clearTimeout(timer);
        waitingRef.current = null;
      }
    },
    [siteKey],
  );

  return { containerRef, getToken };
}

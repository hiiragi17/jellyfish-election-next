"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { xIntentUrl } from "@/lib/share/share";

const noopSubscribe = () => () => {};
/** OS の共有メニュー(Web Share API)が使えるか。サーバーと最初の描画では false(表示を揃える) */
function useCanShare(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

/** X のロゴ(飾り。用途はボタンの文字で伝える) */
function XLogo() {
  return (
    <svg className="share-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
      />
    </svg>
  );
}

export type ShareButtonsProps = {
  /** 共有の文面(URL は含めない) */
  text: string;
  /** 共有するページの絶対 URL */
  url: string;
  /** 読み上げで、何を共有するか分かるように足す名前(例: クラゲの名前) */
  subject: string;
  className?: string;
  /** true で「リンクをコピー」も出す(コピーしたら、画面と読み上げでお知らせする) */
  copy?: boolean;
};

/** X に共有するリンクと、対応している端末では OS の共有メニューを開くボタン。 */
export function ShareButtons({ text, url, subject, className, copy }: ShareButtonsProps) {
  const canShare = useCanShare();
  // どの URL をコピーした結果かも持つ。設定が変わって URL が変わったら、前の結果は出さない
  const [result, setResult] = useState<{ url: string; kind: "done" | "failed" } | null>(null);
  const copied = result?.url === url ? result.kind : null;

  // 遅れて終わった前のコピーが、あとのコピーの結果を上書きしないように、最新の呼び出しだけ結果を書く
  const latestCopy = useRef(0);
  async function copyLink() {
    const id = ++latestCopy.current;
    let kind: "done" | "failed" = "done";
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      kind = "failed";
    }
    if (id === latestCopy.current) setResult({ url, kind });
  }

  async function shareWithOs() {
    try {
      await navigator.share({ text, url });
    } catch {
      // 閉じた(AbortError)・使えなかったときは何もしない。X のリンクは残っている
    }
  }

  return (
    <div className={["share-buttons", className].filter(Boolean).join(" ")}>
      <a className="btn btn-sub share-btn" href={xIntentUrl(text, url)} target="_blank" rel="noopener noreferrer">
        <XLogo />
        <span>
          Xで共有<span className="sr-only">する({subject}・新しいタブで開きます)</span>
        </span>
      </a>
      {canShare ? (
        <button type="button" className="btn btn-sub share-btn" onClick={shareWithOs}>
          ほかのアプリで共有<span className="sr-only">する({subject})</span>
        </button>
      ) : null}
      {copy ? (
        <>
          <button type="button" className="btn btn-sub share-btn" onClick={copyLink}>
            リンクをコピー<span className="sr-only">する({subject})</span>
          </button>
          <span className="share-status" role="status">
            {copied === "done" ? "リンクをコピーしました" : copied === "failed" ? "コピーできませんでした。下のリンクを選んでコピーしてください" : ""}
          </span>
          {copied === "failed" ? (
            <input type="text" readOnly className="share-url" value={url} aria-label={`共有リンク(${subject})`} onFocus={(e) => e.currentTarget.select()} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

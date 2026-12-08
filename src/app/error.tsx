"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Jellyfish } from "@/components/jellyfish/Jellyfish";

/**
 * 500(ページの表示中に起きたエラー)。
 * 「もう一度試す」は retry(サーバーから取り直してから描き直す)。reset だと失敗した結果を描き直すだけで、直らない
 */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="vote-page status-page">
      <div className="bob status-art" aria-hidden="true">
        <Jellyfish color="#7ee8e0" tentacles={3} />
      </div>
      <p className="status-code">500</p>
      <h1 className="vote-title">
        うまく<wbr />
        表示<wbr />
        できませんでした
      </h1>
      <p className="vote-lead">波が高くて、クラゲがたどり着けなかったみたい。少し待ってから、もう一度試してね。</p>
      <div className="status-actions">
        <button type="button" className="btn btn-main" onClick={() => retry()}>
          もう一度試す
        </button>
        <Link href="/" className="btn btn-sub">
          トップへ戻る
        </Link>
      </div>
    </main>
  );
}

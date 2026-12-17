"use client";

import { ShareButtons } from "@/components/share/ShareButtons";
import type { TankConfig } from "@/lib/tank/config";
import type { Picks } from "@/lib/tank/selection";
import { tankShareText, tankShareUrl, type ShareCatalog } from "@/lib/tank/share";

/** 「ながめる」の画面の「水槽をシェア」(#101)。押したときだけ、水槽の中身(名前を含む)が共有リンクに入る。 */
export function TankShare({ base, picks, config, catalog }: { base: string; picks: Picks; config: TankConfig; catalog: ShareCatalog }) {
  const url = tankShareUrl(base, { picks, config }, catalog);
  if (url === null) return null;
  return (
    <section aria-labelledby="tk-share-title" className="tk-share">
      <h2 id="tk-share-title" className="tk-watch-title">
        この水槽をシェア
      </h2>
      <p className="tk-hint">リンクを開いた人は、同じ水槽をながめられます(水槽の名前もリンクに入ります)。</p>
      <ShareButtons text={tankShareText(config.name)} url={url} subject="この水槽" copy />
    </section>
  );
}

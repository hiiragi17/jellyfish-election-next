import { creditFor } from "@/lib/photos/photos";

/** 写真の下に出すクレジット(作者・ライセンス・出典)。クレジットの分からない写真なら何も出さない。 */
export function PhotoCredit({ file, className = "photo-credit" }: { file: string | null | undefined; className?: string }) {
  const credit = creditFor(file);
  if (!credit) return null;
  return (
    <p className={className}>
      写真: {credit.author} /{" "}
      {credit.licenseUrl ? (
        <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license">
          {credit.license}
          <span className="sr-only">(新しいタブで開きます)</span>
        </a>
      ) : (
        credit.license
      )}{" "}
      /{" "}
      <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">
        Wikimedia Commons
        <span className="sr-only">(新しいタブで開きます)</span>
      </a>
      ({credit.edit ? `${credit.edit}、縮小して使用` : "縮小して使用"})
    </p>
  );
}

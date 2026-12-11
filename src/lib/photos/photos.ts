/**
 * クラゲの写真(#12)。どれも Wikimedia Commons の、再配布できるライセンス(CC0 / パブリックドメイン / CC BY / CC BY-SA)のもの。
 *
 * - 元の写真を幅 1200px ほどの WebP に縮めて `public/jellyfish/<file>` に置いている(縮小は「改変」にあたるので、そのことも表記する)。
 * - 代替テキスト(`alt`)は写真に写っているものを自分の言葉で書く。
 * - seed(`pnpm db:seed`)は、写真がまだ入っていないクラゲにだけ、ここの写真を入れる(管理画面で変えた写真は上書きしない)。
 * - 追加・変更したら `docs/credits.md` にも書く。
 */
export type PhotoCredit = {
  /** 作者(Commons の表記のまま) */
  author: string;
  /** ライセンスの短い名前(例: CC BY-SA 4.0) */
  license: string;
  /** ライセンス本文の URL。パブリックドメインなどで無いときは null */
  licenseUrl: string | null;
  /** Commons のファイルページ */
  sourceUrl: string;
};

export type JellyfishPhoto = {
  slug: string;
  /** `public/jellyfish/` のファイル名 */
  file: string;
  alt: string;
  credit: PhotoCredit;
};

export const PHOTOS: readonly JellyfishPhoto[] = [];

const BY_FILE = new Map(PHOTOS.map((p) => [p.file, p.credit]));

/** ファイル名からクレジット。ここに無い写真(管理画面で入れたものなど)は null。 */
export function creditFor(file: string | null | undefined): PhotoCredit | null {
  return (file && BY_FILE.get(file)) || null;
}

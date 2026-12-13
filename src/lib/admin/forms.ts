import type { NewElection, NewJellyfish } from "@/lib/db/schema";

/**
 * 管理画面のフォームの入力チェック(#13)。FormData を受けて、DB に入れる値か、項目ごとのエラーを返す。
 * エラーのときは入力をそのまま返し、フォームに書き戻せるようにする。
 */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type FormResult<K extends string, V> =
  | { ok: true; value: V }
  | { ok: false; errors: FieldErrors<K>; values: Partial<Record<K, string>> };

/** フォームの状態(useActionState で受け渡す)。 */
export type FormState<K extends string> = {
  errors?: FieldErrors<K>;
  values?: Partial<Record<K, string>>;
  /** 項目に紐づかないエラー(保存に失敗した、など) */
  message?: string;
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function read<K extends string>(formData: FormData, keys: readonly K[]): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const k of keys) {
    const v = formData.get(k);
    out[k] = typeof v === "string" ? v.trim() : "";
  }
  return out;
}

function checkSlug(slug: string): string | undefined {
  if (!slug) return "入力してください";
  if (slug.length > 60) return "60文字以内にしてください";
  if (!SLUG_RE.test(slug)) return "半角の小文字・数字・ハイフンだけで書いてください(例: mizukurage)";
  return undefined;
}

// ---- クラゲ ----

export const JELLYFISH_FIELDS = [
  "slug",
  "name",
  "summary",
  "description",
  "scientificName",
  "phylum",
  "taxClass",
  "taxOrder",
  "family",
  "genus",
  "habitat",
  "imageFile",
  "imageAlt",
  "color",
  "sortOrder",
] as const;
export type JellyfishField = (typeof JELLYFISH_FIELDS)[number];

/** 任意の項目の上限文字数 */
const OPTIONAL_LIMITS = {
  scientificName: 100,
  phylum: 40,
  taxClass: 40,
  taxOrder: 40,
  family: 40,
  genus: 40,
  habitat: 200,
} as const satisfies Partial<Record<JellyfishField, number>>;

/** `public/jellyfish/` に置いた写真のファイル名。フォルダの指定(/ や ..)は受け付けない */
export const IMAGE_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*(?:\.[A-Za-z0-9_-]+)*\.(?:jpe?g|png|webp|avif)$/;

export function parseJellyfishForm(formData: FormData): FormResult<JellyfishField, NewJellyfish> {
  const v = read(formData, JELLYFISH_FIELDS);
  const errors: FieldErrors<JellyfishField> = {};

  const slugError = checkSlug(v.slug);
  if (slugError) errors.slug = slugError;
  if (!v.name) errors.name = "入力してください";
  else if (v.name.length > 40) errors.name = "40文字以内にしてください";
  if (!v.summary) errors.summary = "入力してください";
  else if (v.summary.length > 120) errors.summary = "120文字以内にしてください";
  if (v.description.length > 5000) errors.description = "5000文字以内にしてください";
  for (const [key, max] of Object.entries(OPTIONAL_LIMITS) as [keyof typeof OPTIONAL_LIMITS, number][]) {
    if (v[key].length > max) errors[key] = `${max}文字以内にしてください`;
  }
  if (v.imageFile) {
    if (v.imageFile.length > 100 || !IMAGE_FILE_RE.test(v.imageFile)) {
      errors.imageFile = "public/jellyfish/ に置いたファイル名だけを書いてください(例: mizukurage.webp)";
    }
    if (!v.imageAlt) errors.imageAlt = "写真を指定したときは、写真の説明(代替テキスト)も書いてください";
  }
  if (v.imageAlt.length > 200) errors.imageAlt = "200文字以内にしてください";
  if (!/^#[0-9a-fA-F]{6}$/.test(v.color)) errors.color = "#ff9ecb のような6桁の色で書いてください";
  const sortOrder = Number(v.sortOrder);
  if (v.sortOrder === "" || !Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
    errors.sortOrder = "0〜100000 の整数で書いてください";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors, values: v };
  const orNull = (s: string) => (s === "" ? null : s);
  return {
    ok: true,
    value: {
      slug: v.slug,
      name: v.name,
      summary: v.summary,
      description: v.description,
      scientificName: orNull(v.scientificName),
      phylum: orNull(v.phylum),
      taxClass: orNull(v.taxClass),
      taxOrder: orNull(v.taxOrder),
      family: orNull(v.family),
      genus: orNull(v.genus),
      habitat: orNull(v.habitat),
      imageFile: orNull(v.imageFile),
      // 写真がないときの説明文は使わないので残さない
      imageAlt: v.imageFile ? v.imageAlt : null,
      color: v.color.toLowerCase(),
      sortOrder,
    },
  };
}

// ---- 回 ----

export const ELECTION_FIELDS = ["slug", "title", "startsOn", "endsOn"] as const;
export type ElectionField = (typeof ELECTION_FIELDS)[number];

/** YYYY-MM-DD で、実在する日付か */
function isDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function parseElectionForm(formData: FormData): FormResult<ElectionField, NewElection> {
  const v = read(formData, ELECTION_FIELDS);
  const errors: FieldErrors<ElectionField> = {};
  const slugError = checkSlug(v.slug);
  if (slugError) errors.slug = slugError;
  if (!v.title) errors.title = "入力してください";
  else if (v.title.length > 60) errors.title = "60文字以内にしてください";
  if (!isDate(v.startsOn)) errors.startsOn = "日付を選んでください";
  if (!isDate(v.endsOn)) errors.endsOn = "日付を選んでください";
  else if (!errors.startsOn && v.endsOn < v.startsOn) errors.endsOn = "開始日と同じか、それより後の日にしてください";
  if (Object.keys(errors).length > 0) return { ok: false, errors, values: v };
  return { ok: true, value: { slug: v.slug, title: v.title, startsOn: v.startsOn, endsOn: v.endsOn } };
}

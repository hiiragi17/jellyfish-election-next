"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState, JellyfishField } from "@/lib/admin/forms";
import { CLASS_ORDER } from "@/lib/zukan/group";
import { FormMessage, TextArea, TextField } from "./fields";

type Values = Partial<Record<JellyfishField, string>>;

export function JellyfishForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: FormState<JellyfishField>, formData: FormData) => Promise<FormState<JellyfishField>>;
  initial: Values;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v: Values = state.values ?? initial;
  const e = state.errors ?? {};
  return (
    <form action={formAction} className="admin-form card" noValidate>
      <FormMessage message={state.message} errorCount={Object.keys(e).length} />
      <fieldset className="admin-fieldset">
        <legend>基本</legend>
        <TextField name="name" label="名前" required defaultValue={v.name} error={e.name} />
        <TextField
          name="slug"
          label="URL 名"
          required
          defaultValue={v.slug}
          error={e.slug}
          hint="詳細ページの URL(/vote/◯◯)になります。半角の小文字・数字・ハイフン。公開後に変えると、古い URL は開けなくなります。"
        />
        <TextArea name="summary" label="ひとこと(カード用)" required rows={2} defaultValue={v.summary} error={e.summary} hint="60文字くらいまでが目安です。" />
        <TextArea name="description" label="説明(詳細ページ用)" rows={8} defaultValue={v.description} error={e.description} />
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>分類</legend>
        <TextField name="scientificName" label="学名" defaultValue={v.scientificName} error={e.scientificName} />
        <div className="admin-row">
          <TextField name="phylum" label="門" defaultValue={v.phylum} error={e.phylum} />
          <TextField name="taxClass" label="綱" list="tax-class-options" defaultValue={v.taxClass} error={e.taxClass} />
          <TextField name="taxOrder" label="目" defaultValue={v.taxOrder} error={e.taxOrder} />
        </div>
        <div className="admin-row">
          <TextField name="family" label="科" defaultValue={v.family} error={e.family} />
          <TextField name="genus" label="属" defaultValue={v.genus} error={e.genus} />
        </div>
        <datalist id="tax-class-options">
          {CLASS_ORDER.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <TextField name="habitat" label="すんでいるところ" defaultValue={v.habitat} error={e.habitat} />
      </fieldset>
      <fieldset className="admin-fieldset">
        <legend>見た目</legend>
        <TextField
          name="imageFile"
          label="写真のファイル名"
          defaultValue={v.imageFile}
          error={e.imageFile}
          hint="public/jellyfish/ に置いたファイルの名前(例: mizukurage.webp)。写真がなければ空のまま。出典は docs/credits.md に書きます。"
        />
        <TextField name="imageAlt" label="写真の説明(代替テキスト)" defaultValue={v.imageAlt} error={e.imageAlt} />
        <div className="admin-row">
          <TextField name="color" label="イラストの色" type="color" defaultValue={v.color || "#ff9ecb"} error={e.color} />
          <TextField name="sortOrder" label="並び順" type="number" min={0} max={100000} required defaultValue={v.sortOrder} error={e.sortOrder} hint="小さいほど先に並びます。同票のときの順位にも使います。" />
        </div>
      </fieldset>
      <div className="admin-actions">
        <button type="submit" className="btn btn-main" disabled={pending}>
          {pending ? "保存しています…" : submitLabel}
        </button>
        <Link href="/admin" className="btn btn-sub">
          やめる
        </Link>
      </div>
    </form>
  );
}

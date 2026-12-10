"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ElectionField, FormState } from "@/lib/admin/forms";
import { FormMessage, TextField } from "./fields";

type Values = Partial<Record<ElectionField, string>>;

export function ElectionForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: FormState<ElectionField>, formData: FormData) => Promise<FormState<ElectionField>>;
  initial: Values;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const v: Values = state.values ?? initial;
  const e = state.errors ?? {};
  return (
    <form action={formAction} className="admin-form card" noValidate>
      <FormMessage message={state.message} errorCount={Object.keys(e).length} />
      <TextField name="title" label="名前" required defaultValue={v.title} error={e.title} hint="例: 第1回 クラゲ総選挙" />
      <TextField
        name="slug"
        label="URL 名"
        required
        defaultValue={v.slug}
        error={e.slug}
        hint="過去の結果ページの URL(/ranking/◯◯)になります。半角の小文字・数字・ハイフン(例: 2027-spring)。"
      />
      <div className="admin-row">
        <TextField name="startsOn" label="開始日" type="date" required defaultValue={v.startsOn} error={e.startsOn} />
        <TextField name="endsOn" label="終了日" type="date" required defaultValue={v.endsOn} error={e.endsOn} />
      </div>
      <p className="admin-hint">日付は日本時間です。開始日の 0:00 から終了日の 23:59 まで投票でき、終了日の翌日に開票します。ふつうは、ほかの回と期間が重なる回は保存できません。ただし同時に保存したときなどは重なることがあるので、一覧に「開催中」が2つ出たら、どちらかの期間を直してください。</p>
      <div className="admin-actions">
        <button type="submit" className="btn btn-main" disabled={pending}>
          {pending ? "保存しています…" : submitLabel}
        </button>
        <Link href="/admin/elections" className="btn btn-sub">
          やめる
        </Link>
      </div>
    </form>
  );
}

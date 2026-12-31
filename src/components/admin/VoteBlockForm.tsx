"use client";

import { useActionState } from "react";
import type { VoteBlockState } from "@/lib/actions/admin";
import { TextArea, TextField } from "./fields";

/** 投票を断る回線を、ハッシュの貼り付けで足すフォーム */
export function VoteBlockForm({ action }: { action: (prev: VoteBlockState, formData: FormData) => Promise<VoteBlockState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="admin-form card" noValidate>
      <TextArea
        name="hashes"
        label="断る回線の ip_hash"
        required
        rows={6}
        defaultValue={state.values?.hashes}
        error={state.errors?.hashes}
        hint="1行に1つ(空白やカンマ区切りでも可)。Neon で調べた votes.ip_hash をそのまま貼り付けます。"
      />
      <TextField
        name="note"
        label="控え"
        defaultValue={state.values?.note}
        error={state.errors?.note}
        hint="あとで見分けるためのメモ(40文字まで。空でもかまいません)。"
      />
      <div className="admin-actions">
        <button type="submit" className="btn btn-main" disabled={pending}>
          {pending ? "追加しています…" : "投票を断る"}
        </button>
      </div>
    </form>
  );
}

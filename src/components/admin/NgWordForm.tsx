"use client";

import { useActionState } from "react";
import type { NgWordState } from "@/lib/actions/admin";
import { NG_WORD_MAX } from "@/lib/comments/limits";
import { TextField } from "./fields";

/** NG ワードを1つ足すフォーム(#80) */
export function NgWordForm({ action }: { action: (prev: NgWordState, formData: FormData) => Promise<NgWordState> }) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="admin-form card" noValidate>
      <TextField
        name="word"
        label="追加する言葉"
        required
        defaultValue={state.value}
        error={state.error}
        hint={`${NG_WORD_MAX}文字まで。全角/半角・大文字/小文字・カタカナ/ひらがな・間の空白や記号の違いは同じとみなします。`}
      />
      <div className="admin-actions">
        <button type="submit" className="btn btn-main" disabled={pending}>
          {pending ? "追加しています…" : "追加する"}
        </button>
      </div>
    </form>
  );
}

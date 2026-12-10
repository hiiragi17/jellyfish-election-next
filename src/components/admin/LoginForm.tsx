"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/lib/actions/admin";
import { TextField } from "./fields";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={formAction} className="admin-form card admin-login">
      {state.error ? (
        <p role="alert" className="admin-alert">
          {state.error}
        </p>
      ) : null}
      <TextField name="password" label="パスワード" type="password" required autoComplete="current-password" />
      <div className="admin-actions">
        <button type="submit" className="btn btn-main" disabled={pending}>
          {pending ? "確かめています…" : "ログイン"}
        </button>
      </div>
    </form>
  );
}

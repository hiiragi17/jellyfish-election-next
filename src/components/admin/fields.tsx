import type { ReactNode } from "react";

/**
 * 管理画面のフォームの1項目(ラベル・入力・説明・エラー)。
 * エラーと説明は aria-describedby で入力に結びつけ、読み上げでも分かるようにする。
 */
type Common = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  defaultValue?: string;
};

function describedBy(name: string, hint: unknown, error: unknown): string | undefined {
  const ids = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(Boolean);
  return ids.length ? ids.join(" ") : undefined;
}

function Frame({ name, label, hint, error, required, children }: Common & { children: ReactNode }) {
  return (
    <div className="admin-field">
      <label htmlFor={name} className="admin-label">
        {label}
        {required ? <span className="admin-required">必須</span> : null}
      </label>
      {children}
      {hint ? (
        <p id={`${name}-hint`} className="admin-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${name}-error`} className="admin-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function TextField(props: Common & { type?: "text" | "date" | "number" | "color" | "password"; list?: string; autoComplete?: string; min?: number; max?: number }) {
  const { name, error, hint, required, defaultValue, type = "text", list, autoComplete, min, max } = props;
  return (
    <Frame {...props}>
      <input
        id={name}
        name={name}
        type={type}
        className="admin-input"
        defaultValue={defaultValue}
        required={required}
        list={list}
        autoComplete={autoComplete ?? "off"}
        min={min}
        max={max}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
      />
    </Frame>
  );
}

export function TextArea(props: Common & { rows?: number }) {
  const { name, error, hint, required, defaultValue, rows = 3 } = props;
  return (
    <Frame {...props}>
      <textarea
        id={name}
        name={name}
        className="admin-input"
        rows={rows}
        defaultValue={defaultValue}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, hint, error)}
      />
    </Frame>
  );
}

/** 項目に紐づかないエラーと、エラーの件数のお知らせ */
export function FormMessage({ message, errorCount }: { message?: string; errorCount: number }) {
  if (!message && errorCount === 0) return null;
  return (
    <p role="alert" className="admin-alert">
      {message ?? `入力を直してください(${errorCount}件)。`}
    </p>
  );
}

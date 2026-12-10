import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "管理画面にログイン" };

export default function AdminLoginPage() {
  return (
    <main className="vote-page admin-page">
      <p className="admin-kicker">管理画面</p>
      <h1 className="vote-title admin-title">ログイン</h1>
      <LoginForm />
    </main>
  );
}

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { THEME_STORAGE_KEY } from "@/lib/theme/resolve";
import { DAILY_VOTES, IP_BURST_CAP, IP_DAILY_CAP } from "@/lib/vote/cast";
import { VOTER_COOKIE } from "@/lib/vote/handler";
import PrivacyPage from "./privacy/page";
import TermsPage from "./terms/page";

describe("利用規約", () => {
  it("1日の票数を実装の値で書き、プライバシーポリシーと参考サイトへリンクする", () => {
    const { container } = render(<TermsPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("利用規約");
    expect(container).toHaveTextContent(`1日${DAILY_VOTES}票まで`);
    expect(screen.getByRole("link", { name: "プライバシーポリシー" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "参考サイト" })).toHaveAttribute("href", "/references");
  });
});

describe("プライバシーポリシー", () => {
  it("Cookie 名・IP の上限を実装の値で書き、テーマは時刻で決めて保存しないと書く", () => {
    const { container } = render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("プライバシーポリシー");
    expect(screen.getByText(VOTER_COOKIE)).toBeInTheDocument();
    // 公開側ではテーマを保存しない(#73)
    expect(container).not.toHaveTextContent(THEME_STORAGE_KEY);
    expect(container).toHaveTextContent("端末の時刻");
    expect(container).toHaveTextContent(`1分に${IP_BURST_CAP}票、1日に${IP_DAILY_CAP}票まで`);
    expect(container).toHaveTextContent("ハッシュ");
    // votes.created_at(連投の判定に使う)を保存していることも書く
    expect(container).toHaveTextContent("投票した日時");
  });

  it("写真の出典(docs/credits.md)を新しいタブで開く", () => {
    render(<PrivacyPage />);
    const link = screen.getByRole("link", { name: /クレジット一覧/ });
    expect(link.getAttribute("href")).toMatch(/\/docs\/credits\.md$/);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});

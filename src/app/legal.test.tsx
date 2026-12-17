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
  it("Cookie 名・IP の上限を実装の値で書き、公開側のテーマは時刻で決め、管理画面の選択だけ保存すると書く", () => {
    const { container } = render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("プライバシーポリシー");
    expect(screen.getByText(VOTER_COOKIE)).toBeInTheDocument();
    // 公開側は時刻で決めて保存しない。管理画面で手で選んだものだけ保存する(#73)
    expect(container).toHaveTextContent("公開ページの昼・夕方・夜の見た目は、お使いの端末の時刻");
    expect(screen.getByText(THEME_STORAGE_KEY)).toBeInTheDocument();
    expect(container).toHaveTextContent(`1分に${IP_BURST_CAP}票、1日に${IP_DAILY_CAP}票まで`);
    expect(container).toHaveTextContent("ハッシュ");
    // アクセス解析(#74)は Cookie を使わないことを書く
    expect(screen.getByRole("heading", { level: 2, name: "アクセス解析" })).toBeInTheDocument();
    expect(container).toHaveTextContent("Vercel Web Analytics");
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

  it("水槽をシェアすると、名前を含む水槽の中身が共有リンクに入ることを書く(#101)", () => {
    const { container } = render(<PrivacyPage />);
    expect(container).toHaveTextContent("水槽の中身(選んだクラゲ・水槽の設定・つけた名前)が、共有リンクの中に入ります");
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BODY_MAX } from "@/lib/comments/limits";
import { CommentSection } from "./CommentSection";

const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));

const reply = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  refreshMock.mockClear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const COMMENTS = {
  total: 3,
  items: [
    { id: 2, nickname: null, body: "ふわふわ\nかわいい", createdAt: new Date("2026-12-11T15:05:00Z") },
    { id: 1, nickname: "ぽよ", body: "推してます", createdAt: new Date("2026-12-10T01:00:00Z") },
  ],
};

function renderSection(comments: Parameters<typeof CommentSection>[0]["comments"] = COMMENTS) {
  render(<CommentSection jellyfishId={7} jellyfishName="ミズクラゲ" comments={comments} />);
}

describe("CommentSection", () => {
  it("新しい順の一覧と件数を出す。ニックネームがなければ名無しにする", () => {
    renderSection();
    expect(screen.getByRole("heading", { name: /みんなのコメント\s*3 件/ })).toBeInTheDocument();
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("名無しのクラゲ好き");
    expect(items[0]).toHaveTextContent("2026/12/12 00:05");
    expect(items[1]).toHaveTextContent("ぽよ");
    expect(screen.getByText("新しい 2 件を表示しています。")).toBeInTheDocument();
  });

  it("コメントがなければ、そう伝える", () => {
    renderSection({ total: 0, items: [] });
    expect(screen.getByText(/まだコメントはありません/)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "ミズクラゲへのコメント" })).toBeInTheDocument();
  });

  it("読み込めなかったときは、フォームを出さずに知らせる", () => {
    renderSection(null);
    expect(screen.getByRole("status")).toHaveTextContent("コメントを読み込めませんでした");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});

describe("CommentForm", () => {
  const body = () => screen.getByRole("textbox", { name: "ミズクラゲへのコメント" });
  const nickname = () => screen.getByRole("textbox", { name: /ニックネーム/ });
  const submit = () => screen.getByRole("button", { name: "書きこむ" });

  it("書けたら本文を空にし、ページを取り直す(ニックネームは残す)", async () => {
    fetchMock.mockImplementationOnce(() => reply(201, { id: 1 }));
    renderSection({ total: 0, items: [] });
    fireEvent.change(nickname(), { target: { value: "ぽよ" } });
    fireEvent.change(body(), { target: { value: "すき" } });
    fireEvent.click(submit());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("コメントを書きこみました!"));
    expect(fetchMock).toHaveBeenCalledWith("/api/comments", expect.objectContaining({ method: "POST" }));
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ jellyfishId: 7, nickname: "ぽよ", body: "すき" });
    expect(body()).toHaveValue("");
    expect(nickname()).toHaveValue("ぽよ");
    expect(refreshMock).toHaveBeenCalled();
  });

  it("返事を待つあいだに書き直した本文は、書けても消さない", async () => {
    let respond: (value: Response) => void = () => {};
    fetchMock.mockImplementationOnce(() => new Promise<Response>((resolve) => (respond = resolve)));
    renderSection({ total: 0, items: [] });
    fireEvent.change(body(), { target: { value: "すき" } });
    fireEvent.click(submit());
    fireEvent.change(body(), { target: { value: "つぎのコメント" } });
    respond(new Response(JSON.stringify({ id: 1 }), { status: 201, headers: { "content-type": "application/json" } }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("コメントを書きこみました!"));
    expect(body()).toHaveValue("つぎのコメント");
  });

  it("空のまま送ろうとすると、送らずに知らせる", () => {
    renderSection({ total: 0, items: [] });
    fireEvent.click(submit());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("コメントを書いてね。");
  });

  it("長すぎるとボタンを押せず、文字数で知らせる", () => {
    renderSection({ total: 0, items: [] });
    fireEvent.change(body(), { target: { value: "あ".repeat(BODY_MAX + 1) } });
    expect(submit()).toBeDisabled();
    expect(body()).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(`${BODY_MAX + 1} / ${BODY_MAX}文字`)).toBeInTheDocument();
  });

  it("断られたら理由を伝え、本文は残す。知らない理由や通信の失敗は、ひとまとめに伝える", async () => {
    fetchMock
      .mockImplementationOnce(() => reply(429, { error: "too_fast" }))
      .mockImplementationOnce(() => reply(500, { error: "__proto__" }))
      .mockImplementationOnce(() => Promise.reject(new Error("offline")));
    renderSection({ total: 0, items: [] });
    fireEvent.change(body(), { target: { value: "すき" } });

    fireEvent.click(submit());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("少し待ってから"));
    expect(body()).toHaveValue("すき");

    fireEvent.click(submit());
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("書きこめませんでした"));
    fireEvent.click(submit());
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("書きこめませんでした"));
    expect(refreshMock).not.toHaveBeenCalled();
  });
});

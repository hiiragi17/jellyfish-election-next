import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { msUntilNextJstMidnight, VoteList, type VoteItem } from "./VoteList";

const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refreshMock }) }));

const ITEMS: VoteItem[] = [
  { id: 1, slug: "mizukurage", name: "ミズクラゲ", summary: "身近なクラゲ", color: "#ff9ecb", imageFile: null, imageAlt: null, votes: 10 },
  { id: 2, slug: "takokurage", name: "タコクラゲ", summary: "縁の模様", color: "#b9a4ff", imageFile: null, imageAlt: null, votes: 5 },
];

const reply = (status: number, body: unknown) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  localStorage.clear();
  refreshMock.mockClear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("reduce"), addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => vi.unstubAllGlobals());

/** 上の案内(読み上げ用の role="status")。押したカードの中の結果とは別 */
const notice = () => document.querySelector<HTMLElement>(".vote-notice")!;

/** GET(残り票数)に続いて、POST の返事を順に返す。 */
function setup(remaining: number, ...posts: Array<[number, unknown]>) {
  fetchMock.mockImplementationOnce(() => reply(200, { remaining }));
  for (const [status, body] of posts) fetchMock.mockImplementationOnce(() => reply(status, body));
  render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
}

describe("VoteList", () => {
  it("クラゲごとのカードと、票数・短い文言が出る。残り票は読み込み後に出る", async () => {
    setup(3);
    expect(screen.getAllByRole("button", { name: /を応援する/ })).toHaveLength(2);
    expect(screen.getByText("身近なクラゲ")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/vote");
  });

  it("応援すると POST され、票数と残り票が更新される", async () => {
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("/api/vote");
    expect(JSON.parse(init.body)).toEqual({ jellyfishId: 1 });
    expect(init.headers["content-type"]).toBe("application/json");
    await waitFor(() => expect(notice()).toHaveTextContent("ミズクラゲに1票入れました!"));
    expect(screen.getAllByText("11").length).toBeGreaterThan(0);
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("残り票の取得が終わるまでは、投票できない(Cookie が二重に発行されるのを防ぐ)", async () => {
    let resolveGet: (r: Response) => void = () => {};
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolveGet = r)));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      resolveGet(new Response(JSON.stringify({ remaining: 3 }), { status: 200 }));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeEnabled());
  });

  it("残り票の取得に失敗しても、投票はできる(Cookie は投票時に発行される)", async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeEnabled());
    expect(screen.getByText(/読み込めませんでした/)).toBeInTheDocument();
  });

  it("初回の取得が『受付停止(503)』のときは、停止の案内を出して、ボタンも押せない", async () => {
    fetchMock.mockImplementationOnce(() => reply(503, { error: "no_active_election" }));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => expect(screen.getByText(/受け付けていません/)).toBeInTheDocument());
    expect(screen.queryByText(/投票はできます/)).toBeNull();
    expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled();
  });

  it("取得に失敗したあと、タブ復帰で取れたら、失敗の案内を消す", async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => expect(screen.getByText(/読み込めませんでした/)).toBeInTheDocument());
    await act(async () => {}); // タブ復帰の監視が始まるのを待つ
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(screen.queryByText(/読み込めませんでした/)).toBeNull());
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("最後の1票を入れたら、使い切りの案内も出る", async () => {
    setup(1, [201, { remaining: 0 }]);
    await waitFor(() => screen.getByText("1"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent(/ミズクラゲに1票入れました!.*使い切りました/));
    expect(screen.getByRole("button", { name: /^タコクラゲを応援する/ })).toBeDisabled();
  });

  it("開いたままのタブに戻ったとき(日付が変わっていれば)票が戻って、また投票できる", async () => {
    setup(0);
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled());
    await waitFor(() => expect(notice()).toHaveTextContent(/使い切りました/));
    await act(async () => {}); // 初回の取得が終わって、タブ復帰の監視が始まるのを待つ
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeEnabled());
    expect(screen.queryByText(/使い切りました/)).toBeNull();
  });

  it("開いたままのタブで JST 0:00 を2回続けて越えても、そのたびに票を取り直す", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    try {
      vi.setSystemTime(new Date("2026-12-07T14:59:00Z")); // JST 23:59
      fetchMock.mockImplementation(() => reply(200, { remaining: 0 }));
      render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      // 1回目の 0:00(+1秒)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(61_000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);

      // 2回目の 0:00(+1秒)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(24 * 60 * 60 * 1000);
      });
      expect(fetchMock).toHaveBeenCalledTimes(3);
    } finally {
      vi.useRealTimers();
    }
  });

  it("画面を閉じたら、泡を消すタイマーを残さない(閉じた後に state を更新しない)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
      fetchMock.mockImplementationOnce(() => reply(201, { remaining: 2 }));
      const { unmount } = render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(notice()).toHaveTextContent("ミズクラゲに1票入れました!");
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("残り0票のあと、再取得に失敗したら、残りは不明に戻って投票できる", async () => {
    setup(0);
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled());
    await act(async () => {});
    fetchMock.mockImplementationOnce(() => reply(500, {}));
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeEnabled());
  });

  it("名前は詳細ページへのリンクになる。compact では写真・名前を出さず、ボタンだけ残る", async () => {
    const { unmount } = render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    expect(screen.getByRole("link", { name: "ミズクラゲ" })).toHaveAttribute("href", "/vote/mizukurage");
    unmount();
    render(<VoteList siteUrl="https://example.com" items={[ITEMS[0]]} compact />);
    expect(screen.queryByRole("link", { name: "ミズクラゲ" })).toBeNull();
    expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeInTheDocument();
  });

  it("compact(詳細ページ)で投票したら、順位を取り直すために refresh する。一覧では refresh しない", async () => {
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    fetchMock.mockImplementationOnce(() => reply(201, { remaining: 2 }));
    render(<VoteList siteUrl="https://example.com" items={[ITEMS[0]]} compact />);
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    await waitFor(() => expect(refreshMock).toHaveBeenCalledTimes(1));
  });

  it("投票できたカードにだけ、X に共有するリンクが出る(文面はハッシュタグ付き、URL は詳細ページ)", async () => {
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
    expect(screen.queryByRole("link", { name: /Xで共有/ })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^タコクラゲを応援する/ }));
    });
    const links = await screen.findAllByRole("link", { name: /Xで共有/ });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName(/タコクラゲ/);
    const href = new URL(links[0].getAttribute("href") ?? "");
    expect(href.searchParams.get("text")).toBe("クラゲ総選挙でタコクラゲに投票しました! #クラゲ総選挙");
    expect(href.searchParams.get("url")).toBe("https://example.com/vote/takokurage");
  });

  it("投票できなかったときは、共有リンクを出さない", async () => {
    setup(3, [429, { error: "too_fast", remaining: 3 }]);
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent(/速すぎる/));
    expect(screen.queryByRole("link", { name: /Xで共有/ })).toBeNull();
  });

  it("一覧では投票しても refresh しない", async () => {
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => expect(screen.getByText("3")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    await waitFor(() => expect(notice()).toHaveTextContent(/1票入れました/));
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("サーバーから新しい票数(items)が届いたら、表示の票数もそれに合わせる", async () => {
    const { rerender } = render(<VoteList siteUrl="https://example.com" items={[ITEMS[0]]} compact />);
    expect(screen.getAllByText("10").length).toBeGreaterThan(0);
    rerender(<VoteList siteUrl="https://example.com" items={[{ ...ITEMS[0], votes: 13 }]} compact />);
    await waitFor(() => expect(screen.getAllByText("13").length).toBeGreaterThan(0));
  });

  it("残り0票のときは、全部のボタンが押せない", async () => {
    setup(0);
    await waitFor(() => expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled());
    expect(screen.getByRole("button", { name: /^タコクラゲを応援する/ })).toBeDisabled();
  });

  it("3票使い切り(403)のときは、案内を出して残り0にする。票数は増えない", async () => {
    setup(1, [403, { error: "daily_limit", remaining: 0 }]);
    await waitFor(() => screen.getByText("1"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^タコクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent(/使い切りました/));
    expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeDisabled();
    expect(screen.queryByText("6")).toBeNull();
  });

  it("結果は、押したカードの中にも出る(一覧の下のほうでは、上の案内が画面の外にあるため)。ほかのカードには出ない", async () => {
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^タコクラゲを応援する/ }));
    });
    const cards = screen.getAllByRole("listitem");
    await waitFor(() => expect(cards[1]).toHaveTextContent("タコクラゲに1票入れました!"));
    expect(cards[0]).not.toHaveTextContent("1票入れました");
    // 読み上げは上の案内だけ(カード内は aria-hidden で、二重に読まない)
    expect(cards[1].querySelector(".vote-card-msg")).toHaveAttribute("aria-hidden", "true");
  });

  it("最後の1票が入ったときは、カードの中にも上限の説明が出る", async () => {
    setup(1, [201, { remaining: 0 }]);
    await waitFor(() => screen.getByText("1"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    const msg = () => screen.getAllByRole("listitem")[0].querySelector(".vote-card-msg");
    await waitFor(() => expect(msg()).toHaveTextContent(/ミズクラゲに1票入れました!.*使い切りました.*0時/));
  });

  it("失敗(上限)も、押したカードの中に出る。ほかのカードには出ない", async () => {
    setup(3, [403, { error: "daily_limit", remaining: 0 }]);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    const cards = screen.getAllByRole("listitem");
    await waitFor(() => expect(cards[0].querySelector(".vote-card-msg")).toHaveTextContent(/使い切りました/));
    expect(cards[1].querySelector(".vote-card-msg")).toBeNull();
  });

  it("送信中は、押したボタンだけ「送信中…」になり、全部のボタンが押せない。終わると元に戻る", async () => {
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    let resolvePost: (r: Response) => void = () => {};
    fetchMock.mockImplementationOnce(() => new Promise<Response>((r) => (resolvePost = r)));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => screen.getByText("3"));
    fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    await waitFor(() => expect(screen.getByRole("button", { name: "ミズクラゲを応援する(送信中…)" })).toBeDisabled());
    expect(screen.getByRole("button", { name: "ミズクラゲを応援する(送信中…)" })).toHaveTextContent("送信中…");
    expect(screen.getByRole("button", { name: "タコクラゲを応援する" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "タコクラゲを応援する" })).toHaveTextContent("応援する");
    // 読み上げ用の案内(role="status")にも「送信中…」が出る
    expect(notice()).toHaveTextContent("送信中…");
    // 送信中の連打は、2回目の POST にならない
    fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => {
      resolvePost(new Response(JSON.stringify({ remaining: 2 }), { status: 201, headers: { "content-type": "application/json" } }));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "ミズクラゲを応援する" })).toBeEnabled());
    expect(screen.queryByText("送信中…")).toBeNull();
    expect(notice()).toHaveTextContent("ミズクラゲに1票入れました!");
  });

  it("開いたままのページで投票が終わったら(POST が 503)、受付停止にして、ボタンも押せなくする", async () => {
    setup(3, [503, { error: "no_active_election" }]);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /受付停止中/ })).toHaveLength(2));
    for (const b of screen.getAllByRole("button", { name: /受付停止中/ })) expect(b).toBeDisabled();
    expect(notice()).toHaveTextContent("いまは投票を受け付けていません");
  });

  it("使い切ったら、全部のボタンの文言が「使い切りました」に変わる(色だけで伝えない)", async () => {
    setup(0);
    await waitFor(() => expect(screen.getAllByRole("button", { name: /使い切りました/ })).toHaveLength(2));
    for (const b of screen.getAllByRole("button", { name: /使い切りました/ })) {
      expect(b).toBeDisabled();
      expect(b).toHaveTextContent("使い切りました");
    }
  });

  it("受付停止中は、ボタンの文言が「受付停止中」になる", async () => {
    fetchMock.mockImplementationOnce(() => reply(503, { error: "no_active_election" }));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => expect(screen.getAllByRole("button", { name: /受付停止中/ })).toHaveLength(2));
  });

  it("連打(429)とネットワークエラーは、案内だけ出す", async () => {
    setup(3, [429, { error: "too_fast", remaining: 3 }]);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent(/速すぎる/));

    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent(/投票できませんでした/));
  });
});

describe("msUntilNextJstMidnight", () => {
  it("JST 0:00 までの時間を返す", () => {
    expect(msUntilNextJstMidnight(Date.parse("2026-12-07T14:59:00Z"))).toBe(60_000); // JST 23:59
    expect(msUntilNextJstMidnight(Date.parse("2026-12-07T15:00:00Z"))).toBe(24 * 60 * 60 * 1000); // ちょうど0:00
    expect(msUntilNextJstMidnight(Date.parse("2026-12-07T00:00:00Z"))).toBe(15 * 60 * 60 * 1000); // JST 9:00
  });
});

describe("きょう入れたクラゲの印(#139)", () => {
  const vote = async (name: RegExp) => {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name }));
    });
  };

  it("投票すると、そのカードに『きょう N 票、入れたよ』が出る(同じクラゲなら数が増える)", async () => {
    setup(3, [201, { remaining: 2 }], [201, { remaining: 1 }]);
    await waitFor(() => screen.getByText("3"));
    expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();

    await vote(/^ミズクラゲを応援する/);
    await waitFor(() => expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 1 票、入れたよ"));

    await vote(/^ミズクラゲを応援する/);
    await waitFor(() => expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 2 票、入れたよ"));
    // 入れていないクラゲには出ない
    expect(screen.getAllByText(/票、入れたよ/)).toHaveLength(1);
  });

  it("開き直しても(再読み込みしても)、きょう入れたクラゲの印が残る", async () => {
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => screen.getByText("3"));
    await vote(/^タコクラゲを応援する/);
    await waitFor(() => screen.getByText(/票、入れたよ/));
    document.body.innerHTML = "";

    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 2 }));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
    await waitFor(() => expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 1 票、入れたよ"));
    const card = screen.getByText(/票、入れたよ/).closest("li")!;
    expect(card).toHaveTextContent("タコクラゲ");
  });

  it("前の日の記録は出ない", async () => {
    localStorage.setItem("jf-voted:2000-01-01:1:old", "1");
    setup(3);
    await waitFor(() => screen.getByText("3"));
    expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();
    // 前の日の記録は、開いたときに、ブラウザからも消える(長く残さない)
    expect(localStorage.getItem("jf-voted:2000-01-01:1:old")).toBeNull();
  });

  it("最初の残り票の取得が終わっていなくても、JST 0:00 をまたいだら、前の日の印は消える", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date("2026-12-19T14:50:00Z")); // JST 23:50
      localStorage.setItem("jf-voted:2026-12-19:1:abc", "1");
      fetchMock.mockImplementationOnce(() => new Promise<Response>(() => {})); // GET が終わらない
      render(<VoteList siteUrl="https://example.com" items={ITEMS} />);
      expect(screen.getByText(/票、入れたよ/)).toHaveTextContent("きょう 1 票、入れたよ");

      await act(async () => {
        await vi.advanceTimersByTimeAsync(11 * 60 * 1000); // JST 0:01
      });
      expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();
      expect(localStorage.getItem("jf-voted:2026-12-19:1:abc")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("ブラウザに保存できなくても、投票はできる(印が出ないだけ)", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    setup(3, [201, { remaining: 2 }]);
    await waitFor(() => screen.getByText("3"));
    await vote(/^ミズクラゲを応援する/);
    await waitFor(() => expect(notice()).toHaveTextContent("ミズクラゲに1票入れました!"));
    expect(screen.queryByText(/票、入れたよ/)).not.toBeInTheDocument();
    vi.restoreAllMocks();
  });
});

describe("名前でさがす・並べ替え(#140)", () => {
  const MORE: VoteItem[] = [
    { id: 3, slug: "ankurage", name: "アンドンクラゲ", summary: "箱", color: "#7ee8e0", imageFile: null, imageAlt: null, votes: 1 },
    ...ITEMS,
  ];
  const names = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
  const renderMore = () => {
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    render(<VoteList siteUrl="https://example.com" items={MORE} />);
  };

  it("最初は、渡された順(サーバーが返した、票の多い順)のまま、全部出る。さがす言葉が空なら、案内は出ない", async () => {
    renderMore();
    expect(names()).toEqual(["アンドンクラゲ", "ミズクラゲ", "タコクラゲ"]);
    expect(document.querySelector(".vote-found")).toHaveTextContent("");
    expect(screen.getByRole("button", { name: "いまの順位順" })).toHaveAttribute("aria-pressed", "true");
  });

  it("ひらがなで、カタカナの名前が見つかる。件数が、読み上げ用の案内に出る", async () => {
    renderMore();
    fireEvent.change(screen.getByLabelText("クラゲの名前でさがす"), { target: { value: "みず" } });
    expect(names()).toEqual(["ミズクラゲ"]);
    expect(document.querySelector(".vote-found")).toHaveTextContent("3匹のうち、1匹が見つかりました。");
  });

  it("合うクラゲがいないときは、そのことと、さがし方を伝える。クリアで元に戻る", async () => {
    renderMore();
    fireEvent.change(screen.getByLabelText("クラゲの名前でさがす"), { target: { value: "ぞう" } });
    expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0);
    expect(document.querySelector(".vote-found")).toHaveTextContent("「ぞう」に合うクラゲは、いません。");

    fireEvent.click(screen.getByRole("button", { name: "クリア" }));
    expect(names()).toHaveLength(3);
    expect(screen.getByLabelText("クラゲの名前でさがす")).toHaveValue("");
    // クリアのボタンは消えるので、フォーカスは、検索入力に戻る(キーボードで続けて入力できる)
    expect(screen.getByLabelText("クラゲの名前でさがす")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "クリア" })).not.toBeInTheDocument();
  });

  it("50音順に並べ替えられる。順位順に戻せる", async () => {
    renderMore();
    fireEvent.click(screen.getByRole("button", { name: "50音順" }));
    expect(names()).toEqual(["アンドンクラゲ", "タコクラゲ", "ミズクラゲ"]);
    expect(screen.getByRole("button", { name: "50音順" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "いまの順位順" }));
    expect(names()).toEqual(["アンドンクラゲ", "ミズクラゲ", "タコクラゲ"]);
  });

  it("さがした結果の中でも投票できる(票数・押したカードの結果が正しく出る)", async () => {
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    fetchMock.mockImplementationOnce(() => reply(201, { remaining: 2 }));
    render(<VoteList siteUrl="https://example.com" items={MORE} />);
    await waitFor(() => screen.getByText("3"));
    fireEvent.change(screen.getByLabelText("クラゲの名前でさがす"), { target: { value: "たこ" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^タコクラゲを応援する/ }));
    });
    await waitFor(() => expect(notice()).toHaveTextContent("タコクラゲに1票入れました!"));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ jellyfishId: 2 });
  });

  it("詳細ページ用(compact)には、さがす・並べ替えを出さない", () => {
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    render(<VoteList siteUrl="https://example.com" items={ITEMS.slice(0, 1)} compact />);
    expect(screen.queryByLabelText("クラゲの名前でさがす")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "50音順" })).not.toBeInTheDocument();
  });
});

describe("VoteList のボット対策", () => {
  let options: Record<string, (value?: string) => unknown>;
  const api = (execute: () => void) => ({
    render: vi.fn((_: HTMLElement, o: typeof options) => {
      options = o;
      return "w1";
    }),
    execute: vi.fn(execute),
    reset: vi.fn(),
    remove: vi.fn(),
  });

  async function vote(turnstile: ReturnType<typeof api>, ...posts: Array<[number, unknown]>) {
    vi.stubGlobal("turnstile", turnstile);
    fetchMock.mockImplementationOnce(() => reply(200, { remaining: 3 }));
    for (const [status, body] of posts) fetchMock.mockImplementationOnce(() => reply(status, body));
    render(<VoteList siteUrl="https://example.com" items={ITEMS} turnstileSiteKey="site" />);
    await waitFor(() => screen.getByText("3"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /^ミズクラゲを応援する/ }));
    });
  }

  it("取ったトークンを付けて投票する", async () => {
    const turnstile = api(() => options.callback("tok"));
    await vote(turnstile, [201, { remaining: 2 }]);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ jellyfishId: 1, turnstileToken: "tok" });
    expect(turnstile.render).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ sitekey: "site", action: "vote" }));
  });

  it("確認に失敗したら投票せず、理由を出して、ボタンは押せるままにする", async () => {
    await vote(api(() => options["error-callback"]()));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(notice()).toHaveTextContent("ロボットでないことの確認ができませんでした");
    expect(screen.getByRole("button", { name: /^ミズクラゲを応援する/ })).toBeEnabled();
  });
});

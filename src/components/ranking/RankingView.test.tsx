import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { RankingPageData } from "@/lib/vote/page-data";
import { RankingView } from "./RankingView";

afterEach(cleanup);

describe("RankingView の締切の表示", () => {
  it("日数の項目がない古いキャッシュのデータでは、締切を出さない", () => {
    // デプロイの前に作られたキャッシュには daysToResult がない(型では表せないので、キャストする)
    const stale = {
      status: "ready",
      election: { id: 1, slug: "now", title: "第1回", startsOn: "2000-01-01", endsOn: "2999-12-31", createdAt: new Date() },
      open: false,
      items: [],
      total: 0,
      rounds: [],
      voting: false,
    } as unknown as Exclude<RankingPageData, { status: "not_found" }>;
    render(<RankingView data={stale} />);
    expect(screen.getByRole("heading", { level: 1, name: "開票結果" })).toBeInTheDocument();
    expect(screen.queryByText(/開票まで|最終日/)).toBeNull();
  });
});

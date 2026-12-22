import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DaysToResult } from "./DaysToResult";

afterEach(cleanup);

describe("DaysToResult", () => {
  it("2日以上は「開票まで あと N 日」、最終日は「きょうが投票の最終日」", () => {
    const { container, rerender } = render(<DaysToResult days={2} />);
    expect(container.textContent).toBe("開票まで あと 2 日");
    rerender(<DaysToResult days={1} />);
    expect(container.textContent).toBe("きょうが投票の最終日");
  });
});

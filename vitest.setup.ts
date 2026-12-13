import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// unstable_cache は Next のサーバーの中でしか動かない(テストでは毎回そのまま読む)。
// revalidateTag・updateTag は、呼ばれたかをテストで確かめられるよう空の関数にする
vi.mock("next/cache", () => ({
  unstable_cache: <A extends unknown[], R>(fn: (...args: A) => Promise<R>) => fn,
  revalidateTag: vi.fn(),
  updateTag: vi.fn(),
}));

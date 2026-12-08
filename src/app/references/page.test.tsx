import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/layout/Footer";
import ReferencesPage from "./page";
import { REFERENCE_GROUPS } from "./sites";

const sites = REFERENCE_GROUPS.flatMap((g) => g.sites);

describe("参考サイト", () => {
  it("グループごとに、サイト名のリンクと説明を出す", () => {
    render(<ReferencesPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("参考サイト");
    for (const group of REFERENCE_GROUPS) {
      expect(screen.getByRole("heading", { level: 2, name: group.heading })).toBeInTheDocument();
    }
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(sites.length);
    for (const site of sites) {
      const link = screen.getByRole("link", { name: new RegExp(site.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) });
      expect(link).toHaveAttribute("href", site.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
      expect(within(link.closest("li")!).getByText(site.note)).toBeInTheDocument();
    }
  });

  it("リンクは https で、重複がない", () => {
    const urls = sites.map((s) => s.url);
    expect(urls.every((u) => u.startsWith("https://"))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("フッターから参考サイトへ行ける", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "参考サイト" })).toHaveAttribute("href", "/references");
  });
});

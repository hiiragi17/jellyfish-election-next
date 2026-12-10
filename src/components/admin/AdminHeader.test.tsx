// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DoneNotice } from "./AdminHeader";

describe("DoneNotice", () => {
  it("決まった結果だけを知らせる", () => {
    expect(renderToStaticMarkup(<DoneNotice done="created" />)).toContain("追加しました。");
    expect(renderToStaticMarkup(<DoneNotice done="updated" />)).toContain("保存しました。");
    expect(renderToStaticMarkup(<DoneNotice done="deleted" />)).toContain("削除しました。");
  });

  it("知らない値・Object のプロパティ名・複数の値では何も出さない(描画で落ちない)", () => {
    for (const done of ["__proto__", "constructor", "toString", "hasOwnProperty", "other", ""]) {
      expect(renderToStaticMarkup(<DoneNotice done={done} />)).toBe("");
    }
    expect(renderToStaticMarkup(<DoneNotice done={["created", "updated"]} />)).toBe("");
    expect(renderToStaticMarkup(<DoneNotice />)).toBe("");
  });
});

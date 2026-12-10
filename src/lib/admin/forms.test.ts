import { describe, expect, it } from "vitest";
import { parseElectionForm, parseJellyfishForm } from "./forms";

function fd(values: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(values)) f.set(k, v);
  return f;
}

const validJellyfish = {
  slug: "mizukurage",
  name: " ミズクラゲ ",
  summary: "身近なクラゲ",
  description: "",
  scientificName: "Aurelia coerulea",
  taxClass: "鉢虫綱",
  imageFile: "",
  imageAlt: "使わない説明",
  color: "#FF9ECB",
  sortOrder: "3",
};

describe("parseJellyfishForm", () => {
  it("前後の空白を落とし、空の任意項目は null、色は小文字にする。写真がなければ説明文も残さない", () => {
    const r = parseJellyfishForm(fd(validJellyfish));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({
      slug: "mizukurage",
      name: "ミズクラゲ",
      scientificName: "Aurelia coerulea",
      taxClass: "鉢虫綱",
      phylum: null,
      imageFile: null,
      imageAlt: null,
      color: "#ff9ecb",
      sortOrder: 3,
    });
  });

  it("必須の項目が空・URL 名の形が違う・色や並び順がおかしいときは、項目ごとのエラーと入力を返す", () => {
    const r = parseJellyfishForm(fd({ ...validJellyfish, slug: "Mizu Kurage", name: "", summary: "", color: "red", sortOrder: "1.5" }));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["color", "name", "slug", "sortOrder", "summary"]);
    expect(r.values.slug).toBe("Mizu Kurage");
  });

  it("写真はファイル名だけを受け付け、指定したら説明文も要る", () => {
    for (const bad of ["../secret.png", "dir/a.webp", "a.gif", ".hidden.png", "https://example.com/a.jpg"]) {
      const r = parseJellyfishForm(fd({ ...validJellyfish, imageFile: bad }));
      expect(r.ok && bad).toBe(false);
      if (!r.ok) expect(r.errors.imageFile).toBeDefined();
    }
    const noAlt = parseJellyfishForm(fd({ ...validJellyfish, imageFile: "mizu.webp", imageAlt: "" }));
    expect(noAlt.ok).toBe(false);
    if (!noAlt.ok) expect(noAlt.errors).toEqual({ imageAlt: expect.any(String) });
    const ok = parseJellyfishForm(fd({ ...validJellyfish, imageFile: "mizu_01.photo.webp", imageAlt: "水槽のミズクラゲ" }));
    expect(ok.ok && ok.value.imageAlt).toBe("水槽のミズクラゲ");
  });

  it("長すぎる入力を断る", () => {
    const r = parseJellyfishForm(fd({ ...validJellyfish, name: "あ".repeat(41), habitat: "い".repeat(201) }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["habitat", "name"]);
  });
});

describe("parseElectionForm", () => {
  const valid = { slug: "2027-spring", title: "第2回 クラゲ総選挙", startsOn: "2027-03-01", endsOn: "2027-03-31" };

  it("正しい入力をそのまま返す。開始日と終了日が同じ日でもよい", () => {
    expect(parseElectionForm(fd(valid))).toEqual({ ok: true, value: valid });
    expect(parseElectionForm(fd({ ...valid, endsOn: valid.startsOn })).ok).toBe(true);
  });

  it("終了日が開始日より前・実在しない日付・空の名前を断る", () => {
    const before = parseElectionForm(fd({ ...valid, endsOn: "2027-02-28" }));
    expect(!before.ok && before.errors).toEqual({ endsOn: expect.any(String) });
    const bad = parseElectionForm(fd({ ...valid, title: " ", startsOn: "2027-02-30", endsOn: "" }));
    expect(!bad.ok && Object.keys(bad.errors).sort()).toEqual(["endsOn", "startsOn", "title"]);
  });
});

export type NavItem = { href: string; label: string };

/** 上部ナビ。投票=/vote(#6)、開票結果=/ranking(#8)、図鑑=/jellyfish(#56)、水槽=/tank(#93)、おみくじ=/omikuji。 */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/vote", label: "投票する" },
  { href: "/ranking", label: "開票結果" },
  { href: "/jellyfish", label: "クラゲ図鑑" },
  { href: "/tank", label: "水槽をつくる" },
  { href: "/omikuji", label: "おみくじ" },
];

/** 現在のパスがナビ項目に当たるか(配下のページも含む)。 */
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

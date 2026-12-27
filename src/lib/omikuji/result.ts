/**
 * おみくじの結果を、共有の URL(`/omikuji/<コード>`)に載せる。結果は DB に保存しないので、URL が中身を持つ。
 * 書き換えれば好きな結果の画像を作れるが、遊びなので許容する。読める値は、決まった形だけにする。
 */
import { FORTUNES, type Draw } from "./omikuji";

const CODE = /^(20\d{2})-(\d)-([a-z0-9-]{1,64})$/;

export function encodeResult({ year, fortune, slug }: Draw): string {
  return `${year}-${fortune}-${slug}`;
}

export function parseResult(code: string): Draw | null {
  const match = CODE.exec(code);
  if (!match) return null;
  const [, year, fortune, slug] = match;
  return Number(fortune) < FORTUNES.length ? { year, fortune: Number(fortune), slug } : null;
}

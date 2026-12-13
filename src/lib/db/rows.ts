/** `db.execute` の結果は、Neon も PGlite も node-postgres も `{ rows }` の形。共通の型がないので、ここで取り出す。 */
export function rowsOf<T>(result: unknown): T[] {
  const rows = (result as { rows?: unknown }).rows;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

import { Client } from "pg";
import { E2E_DATABASE_URL } from "./env";

/** クラゲの id(DB が振るので、slug から引く)。 */
export async function jellyfishIdOf(slug: string): Promise<number> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: number }>("select id from jellyfishes where slug = $1", [slug]);
    if (!rows[0]) throw new Error(`クラゲが見つかりません: ${slug}`);
    return rows[0].id;
  } finally {
    await client.end();
  }
}

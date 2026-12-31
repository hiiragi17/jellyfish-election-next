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

/** テストで足したクラゲを消す(途中で失敗しても、後のテストの「48種」の前提を崩さないため)。無ければ何もしない。 */
export async function deleteJellyfishBySlug(slug: string): Promise<void> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query("delete from jellyfishes where slug = $1", [slug]);
  } finally {
    await client.end();
  }
}

/**
 * 終わった回を、票つきで作る(開票演出 #17 のテスト用)。期間は過去なので、受付中の回には影響しない。
 * `votes` は [クラゲの slug, 票数] の並び。後で removeRound で消すこと。
 */
export async function createFinishedRound(slug: string, title: string, votes: [string, number][]): Promise<void> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: number }>(
      "insert into elections (slug, title, starts_on, ends_on) values ($1, $2, '2000-01-01', '2000-01-31') returning id",
      [slug, title],
    );
    const electionId = rows[0].id;
    for (const [jellyfishSlug, count] of votes) {
      await client.query(
        `insert into votes (election_id, jellyfish_id, voter_hash, ip_hash, voter_slot, ip_slot)
         select $1, j.id, $2 || '-v-' || n, $2 || '-i-' || n, 1, 1
         from jellyfishes j, generate_series(1, $3::int) n where j.slug = $2`,
        [electionId, jellyfishSlug, count],
      );
    }
  } finally {
    await client.end();
  }
}

/** createFinishedRound で作った回を、票ごと消す。無ければ何もしない。 */
export async function removeRound(slug: string): Promise<void> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query("delete from votes where election_id in (select id from elections where slug = $1)", [slug]);
    await client.query("delete from elections where slug = $1", [slug]);
  } finally {
    await client.end();
  }
}

/** あるクラゲへのコメントをすべて消す(コメントのテストの後片付け)。 */
export async function deleteCommentsFor(slug: string): Promise<void> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query("delete from comments where jellyfish_id = (select id from jellyfishes where slug = $1)", [slug]);
  } finally {
    await client.end();
  }
}

/** 荒らし対策(#80)の NG ワードとブロックを空にする(ほかのテストのコメントが断られないように)。 */
export async function clearModeration(): Promise<void> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    await client.query("delete from ng_words");
    await client.query("delete from comment_blocks");
    await client.query("delete from vote_blocks");
  } finally {
    await client.end();
  }
}

/** 回の終了日(YYYY-MM-DD)。 */
export async function endsOnOf(slug: string): Promise<string> {
  const client = new Client({ connectionString: E2E_DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ ends_on: string }>("select ends_on::text from elections where slug = $1", [slug]);
    if (!rows[0]) throw new Error(`回が見つかりません: ${slug}`);
    return rows[0].ends_on;
  } finally {
    await client.end();
  }
}

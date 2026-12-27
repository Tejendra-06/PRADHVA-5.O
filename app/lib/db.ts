import "server-only";
import { Pool, type QueryResultRow } from "pg";

// Kept on globalThis so hot reloads in development reuse one pool.
const store = globalThis as typeof globalThis & { pradhvaPool?: Pool };

function getPool() {
  if (!store.pradhvaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. See .env.example.");
    store.pradhvaPool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 8000 });
    // Without a listener, a dropped idle connection would crash the process.
    store.pradhvaPool.on("error", (error) => console.error("Idle database connection failed:", error));
  }
  return store.pradhvaPool;
}

export async function query<Row extends QueryResultRow>(text: string, values: unknown[] = []) {
  return (await getPool().query<Row>(text, values)).rows;
}

/** Runs queries that must all take effect or none. Use the `run` it passes, not query(), for them. */
export async function transaction<Result>(work: (run: typeof query) => Promise<Result>) {
  const client = await getPool().connect();
  let broken = false;
  try {
    await client.query("begin");
    const result = await work(async (text, values = []) => (await client.query(text, values)).rows);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => { broken = true; });
    throw error;
  } finally {
    client.release(broken);
  }
}

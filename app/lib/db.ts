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

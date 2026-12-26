import "server-only";
import { headers } from "next/headers";
import { query } from "./db";

/**
 * Counts one attempt and says whether it is still within the limit.
 * Kept in the database because each Vercel server has its own memory. One statement, so simultaneous attempts all count.
 */
export async function withinLimit(key: string, limit: number, seconds: number) {
  const [{ hits }] = await query<{ hits: number }>(
    `insert into rate_limits as r (key, hits, resets_at) values ($1, 1, now() + $2 * interval '1 second')
     on conflict (key) do update set
       hits = case when r.resets_at <= now() then 1 else least(r.hits, 1000000) + 1 end,
       resets_at = case when r.resets_at <= now() then excluded.resets_at else r.resets_at end
     returning hits`,
    [key, seconds],
  );
  return hits <= limit;
}

/** Forgets one key, and tidies away every count that has run out. */
export async function clearLimit(key: string) {
  await query("delete from rate_limits where key = $1 or resets_at <= now()", [key]);
}

/** Vercel sets these headers itself. Behind another host, make sure visitors can't send their own. */
export async function visitorAddress() {
  const list = await headers();
  return list.get("x-real-ip") ?? list.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

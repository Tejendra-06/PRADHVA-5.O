import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  process.exit(1);
}

async function connect(connectionString) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  return client;
}

let client;
try {
  client = await connect(url);
} catch (error) {
  if (error.code !== "3D000") throw error; // 3D000: database does not exist
  const adminUrl = new URL(url);
  const name = decodeURIComponent(adminUrl.pathname.slice(1));
  adminUrl.pathname = "/postgres";
  const admin = await connect(adminUrl.href);
  await admin.query(`create database ${pg.escapeIdentifier(name)}`);
  await admin.end();
  console.log(`Created database "${name}".`);
  client = await connect(url);
}

await client.query(await readFile(new URL("../db/schema.sql", import.meta.url), "utf8"));
await client.end();
console.log("Database is ready.");
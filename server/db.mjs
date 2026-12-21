// Postgres, used by the newsletter. DATABASE_URL is the everyday role (read and write rows).
// MIGRATION_DATABASE_URL is the owner role, used once at start to apply server/migrations/.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

import { fail } from "./http.mjs";

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

const pool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 })
  : null;
pool?.on("error", (err) => console.error("Database connection lost:", err.message));

export const query = async (sql, params) => {
  if (!pool) throw fail(503, "The database is not connected yet.");
  return (await pool.query(sql, params)).rows;
};

export const dbReady = async () => {
  if (!pool) return false;
  try {
    await pool.query("select 1");
    return true;
  } catch (_) {
    return false;
  }
};

export const migrate = async () => {
  const url = process.env.MIGRATION_DATABASE_URL;
  if (!url) return;
  const client = new pg.Client({ connectionString: url, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    await client.query("select pg_advisory_lock(7565071)");
    await client.query("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
    const done = new Set((await client.query("select name from schema_migrations")).rows.map((r) => r.name));
    for (const name of fs.readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await client.query("begin");
      try {
        await client.query(fs.readFileSync(path.join(DIR, name), "utf8"));
        await client.query("insert into schema_migrations (name) values ($1)", [name]);
        await client.query("commit");
      } catch (err) {
        await client.query("rollback");
        throw err;
      }
      console.log(`Applied migration ${name}`);
    }
  } catch (err) {
    // The pages still work without the database, so start anyway and say what is wrong.
    console.error("Migration failed:", err.message);
  } finally {
    await client.end().catch(() => {});
  }
};

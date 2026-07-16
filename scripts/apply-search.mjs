import { readFileSync } from "node:fs";
import { config } from "dotenv";
import pg from "pg";

config();

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("Thiếu DIRECT_URL (hoặc DATABASE_URL) trong .env");
  process.exit(1);
}

const sql = readFileSync(new URL("../prisma/sql/search.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url, ssl: url.includes("localhost") ? false : { rejectUnauthorized: false } });

try {
  await client.connect();
  await client.query(sql);
  console.log("Đã áp dụng full-text search (tsvector + GIN + trigram).");
} catch (err) {
  console.error("Lỗi khi áp dụng search.sql:", err.message);
  process.exit(1);
} finally {
  await client.end();
}

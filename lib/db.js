import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);

export async function initDB() {
  await sql`
    CREATE TABLE IF NOT EXISTS products (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        TEXT NOT NULL,
      description TEXT NOT NULL,
      price       NUMERIC(10,2) NOT NULL,
      category    TEXT NOT NULL,
      image_url   TEXT,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )`;
}

export default sql;

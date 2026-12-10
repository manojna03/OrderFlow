
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not configured");
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on("error", (error) => {
  console.error("Order database pool error:", error);
});

export async function connectDatabase(): Promise<void> {
  await pool.query("SELECT 1");

  console.log(
    "Order Service connected to PostgreSQL"
  );
}

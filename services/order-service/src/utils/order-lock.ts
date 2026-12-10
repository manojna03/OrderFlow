import dotenv from "dotenv";
import { Pool } from "pg";
import { AppError } from "../errors";

dotenv.config();

const lockPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

lockPool.on("error", (error) => {
  console.error("Order lock pool error:", error);
});

export async function withOrderLock<T>(
  orderId: string,
  operation: () => Promise<T>
): Promise<T> {
  const client = await lockPool.connect();

  const lockKey =
    `orderflow:order:${orderId.toLowerCase()}`;

  let acquired = false;
  let destroyConnection = false;

  try {
    const result = await client.query<{
      acquired: boolean;
    }>(
      `
      SELECT pg_try_advisory_lock(
        hashtextextended($1::text, 0)
      ) AS acquired
      `,
      [lockKey]
    );

    acquired = result.rows[0].acquired;

    if (!acquired) {
      throw new AppError(
        409,
        "Order is currently being processed"
      );
    }

    return await operation();

  } catch (error) {
    if (!acquired && !(error instanceof AppError)) {
      destroyConnection = true;
    }

    throw error;

  } finally {
    try {
      if (acquired) {
        const result = await client.query<{
          released: boolean;
        }>(
          `
          SELECT pg_advisory_unlock(
            hashtextextended($1::text, 0)
          ) AS released
          `,
          [lockKey]
        );

        if (!result.rows[0].released) {
          destroyConnection = true;
        }
      }
    } catch (error) {
      destroyConnection = true;

      console.error(
        "Failed to release order lock:",
        error
      );
    } finally {
      client.release(destroyConnection);
    }
  }
}

export async function closeOrderLockPool() {
  await lockPool.end();
}

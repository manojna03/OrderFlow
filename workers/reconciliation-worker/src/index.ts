
import dotenv from "dotenv";

import {
  pool,
} from "../../../services/order-service/src/db";

import {
  getRecoveryCandidates,
  recoverOrder,
} from "../../../services/order-service/src/services/order-recovery.service";

import {
  closeOrderLockPool,
} from "../../../services/order-service/src/utils/order-lock";
import { setTimeout as delay } from "node:timers/promises";
dotenv.config();

const POLL_INTERVAL_MS = 10_000;
const MINIMUM_ORDER_AGE_SECONDS = 30;
const BATCH_SIZE = 20;

let stopping = false;

const shutdownController = new AbortController();

async function sleep(ms: number): Promise<void> {
  try {
    await delay(ms, undefined, {
      signal: shutdownController.signal,
    });
  } catch (error) {
    if (!shutdownController.signal.aborted) {
      throw error;
    }
  }
}


async function processRecoveryBatch() {
  const candidates = await getRecoveryCandidates(
    MINIMUM_ORDER_AGE_SECONDS,
    BATCH_SIZE
  );

  if (candidates.length === 0) {
    return;
  }

  console.log(
    `[Reconciliation] Found ${candidates.length} recoverable orders`
  );

  for (const candidate of candidates) {
    if (stopping) {
      break;
    }

    try {
      const order = await recoverOrder(
        candidate.id,
        MINIMUM_ORDER_AGE_SECONDS
      );

      if (order) {
        console.log(
          `[Reconciliation] Order ${candidate.id}, ` +
          `current status: ${order.status}`
        );
      }
    } catch (error) {
      console.error(
        `[Reconciliation] Recovery error for ${candidate.id}:`,
        error
      );
    }
  }
}


async function main() {
  try {
    await pool.query("SELECT 1");

    console.log(
      "[Reconciliation] PostgreSQL connected"
    );

    console.log(
      "[Reconciliation] Worker started"
    );

    console.log(
      `[Reconciliation] Poll interval: ${POLL_INTERVAL_MS}ms`
    );

    console.log(
      `[Reconciliation] Minimum order age: ${MINIMUM_ORDER_AGE_SECONDS}s`
    );

    console.log(
      `[Reconciliation] Batch size: ${BATCH_SIZE}`
    );

    while (!stopping) {
      try {
        await processRecoveryBatch();
      } catch (error) {
        console.error(
          "[Reconciliation] Batch processing failed:",
          error
        );
      }

      if (!stopping) {
        await sleep(POLL_INTERVAL_MS);
      }
    }

  } finally {
    console.log(
      "[Reconciliation] Closing database connections"
    );

    await Promise.all([
      pool.end(),
      closeOrderLockPool(),
    ]);

    console.log(
      "[Reconciliation] Worker stopped"
    );
  }
}

function shutdown() {
  if (stopping) {
    return;
  }

  console.log(
    "[Reconciliation] Shutdown requested"
  );

  stopping = true;

  shutdownController.abort();
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch((error) => {
  console.error(
    "[Reconciliation] Fatal error:",
    error
  );

  process.exitCode = 1;
});

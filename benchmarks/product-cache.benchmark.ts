
import { performance } from "node:perf_hooks";

const PRODUCT_ID =
  "13693577-835c-4c29-abad-26814155e84e";

const URL =
  `http://localhost:3001/products/${PRODUCT_ID}`;

const TOTAL_REQUESTS = 1000;
const CONCURRENCY = 20;
const WARMUP_REQUESTS = 20;

const latencies: number[] = [];

let successfulRequests = 0;
let failedRequests = 0;
let nextRequest = 0;

async function sendRequest(): Promise<void> {
  const start = performance.now();

  try {
    const response = await fetch(URL, {
      signal: AbortSignal.timeout(5000),
    });

    const body = await response.json();

    if (
      !response.ok ||
      body.success !== true ||
      body.data?.id !== PRODUCT_ID
    ) {
      throw new Error(
        `Invalid response: HTTP ${response.status}`
      );
    }

    const latency = performance.now() - start;

    latencies.push(latency);

    successfulRequests++;

  } catch {
    failedRequests++;
  }
}

async function worker(): Promise<void> {
  while (true) {
    const requestNumber = nextRequest++;

    if (requestNumber >= TOTAL_REQUESTS) {
      return;
    }

    await sendRequest();
  }
}

function percentile(
  sortedValues: number[],
  percentage: number
): number {
  if (sortedValues.length === 0) {
    return 0;
  }

  const index = Math.max(
    0,
    Math.ceil(
      (percentage / 100) * sortedValues.length
    ) - 1
  );

  return sortedValues[index];
}

async function main() {
  console.log("\nOrderFlow Performance Benchmark");
  console.log("--------------------------------");

  console.log("Endpoint:", URL);
  console.log("Total requests:", TOTAL_REQUESTS);
  console.log("Concurrency:", CONCURRENCY);

  console.log("\nWarming up...");

  for (let i = 0; i < WARMUP_REQUESTS; i++) {
    const response = await fetch(URL, {
      signal: AbortSignal.timeout(5000),
    });

    const body = await response.json();

    if (
      !response.ok ||
      body.success !== true ||
      body.data?.id !== PRODUCT_ID
    ) {
      throw new Error("Warm-up request failed");
    }
  }

  console.log("Starting benchmark...\n");

  const start = performance.now();

  await Promise.all(
    Array.from(
      { length: CONCURRENCY },
      () => worker()
    )
  );

  const duration = performance.now() - start;

  const sorted = [...latencies].sort(
    (a, b) => a - b
  );

  const average =
    sorted.length > 0
      ? sorted.reduce(
          (sum, value) => sum + value,
          0
        ) / sorted.length
      : 0;

  const throughput =
    successfulRequests / (duration / 1000);

  console.table({
    totalRequests: TOTAL_REQUESTS,
    successfulRequests,
    failedRequests,
    concurrency: CONCURRENCY,

    durationMs: duration.toFixed(2),

    averageLatencyMs: average.toFixed(2),

    p50LatencyMs:
      percentile(sorted, 50).toFixed(2),

    p95LatencyMs:
      percentile(sorted, 95).toFixed(2),

    p99LatencyMs:
      percentile(sorted, 99).toFixed(2),

    requestsPerSecond:
      throughput.toFixed(2),
  });

  if (failedRequests > 0) {
    process.exitCode = 1;
  }

  console.log("\nBenchmark completed.");
}

main().catch((error) => {
  console.error("Benchmark failed:", error);
  process.exitCode = 1;
});

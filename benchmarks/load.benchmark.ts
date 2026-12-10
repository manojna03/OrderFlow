
import autocannon from "autocannon";
import { setTimeout as delay } from "node:timers/promises";

const BASE_URL = "http://127.0.0.1:3001";

const PRODUCT_ID =
  process.env.BENCHMARK_PRODUCT_ID ||
  "13693577-835c-4c29-abad-26814155e84e";

const URL = `${BASE_URL}/products/${PRODUCT_ID}`;

async function runBenchmark(connections: number) {
  console.log(
    `\nRunning benchmark with ${connections} connections`
  );

  const result = await autocannon({
    url: URL,
    connections,
    duration: 10,
    pipelining: 1,
    timeout: 10,
  });

  const summary = {
    connections,
    totalRequests: result.requests.total,
    requestsPerSecond: result.requests.average,
    averageLatencyMs: result.latency.average,
    p50LatencyMs: result.latency.p50,
    p97_5LatencyMs: result.latency.p97_5,
    p99LatencyMs: result.latency.p99,
    maxLatencyMs: result.latency.max,
    throughputMBps: Number(
      (result.throughput.average / 1024 / 1024)
        .toFixed(2)
    ),
    successfulResponses: result["2xx"],
    non2xx: result.non2xx,
    errors: result.errors,
    timeouts: result.timeouts,
  };

  console.table([summary]);

  return summary;
}

async function main() {
  console.log("================================");
  console.log("OrderFlow Performance Benchmark");
  console.log("================================");

  console.log(`Target: ${URL}`);

  const response = await fetch(URL);

  if (!response.ok) {
    throw new Error(
      `Benchmark endpoint returned ${response.status}`
    );
  }

  // Warm up the endpoint and Redis cache.
  for (let i = 0; i < 20; i++) {
    const warmup = await fetch(URL);

    if (!warmup.ok) {
      throw new Error("Warmup request failed");
    }

    await warmup.arrayBuffer();
  }

  const results = [];

  for (const connections of [10, 25, 50, 100]) {
    results.push(
      await runBenchmark(connections)
    );

    await delay(2000);
  }

  console.log("\n===== FINAL BENCHMARK RESULTS =====");

  console.table(results);

  const totalRequests = results.reduce(
    (sum, result) => sum + result.totalRequests,
    0
  );

  const totalErrors = results.reduce(
    (sum, result) =>
      sum +
      result.errors +
      result.timeouts +
      result.non2xx,
    0
  );

  console.log("Total completed requests:", totalRequests);
  console.log("Total reported failures:", totalErrors);

  if (totalErrors > 0) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  console.error("Benchmark failed:", error);
  process.exitCode = 1;
});


import {
  redisClient,
  connectRedis,
  closeRedis,
  isRedisAvailable,
} from "./redis";

async function main() {
  try {
    await connectRedis();

    console.log(
      "Redis available:",
      isRedisAvailable()
    );

    const pong = await redisClient.ping();

    console.log("Redis ping:", pong);

    await redisClient.set(
      "orderflow:test:connection",
      "Redis is working",
      { EX: 60 }
    );

    console.log("Test value stored");

    const value = await redisClient.get(
      "orderflow:test:connection"
    );

    console.log("Retrieved value:", value);

    const ttl = await redisClient.ttl(
      "orderflow:test:connection"
    );

    console.log("Remaining TTL:", ttl);

    await redisClient.del(
      "orderflow:test:connection"
    );

    console.log("Test key deleted");

    console.log("Redis test successful");
  } finally {
    await closeRedis();
  }
}

main().catch((error) => {
  console.error("Redis test failed:", error);
  process.exitCode = 1;
});

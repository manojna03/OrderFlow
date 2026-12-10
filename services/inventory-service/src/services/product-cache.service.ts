
import {
  redisClient,
  isRedisAvailable,
} from "../../../../shared/cache/redis";

const PRODUCT_CACHE_TTL = 60;
const CACHE_TIMEOUT = 500;

const metrics = {
  hits: 0,
  misses: 0,
  errors: 0,
  writes: 0,
  invalidations: 0,
};

function productCacheKey(productId: string) {
  return `orderflow:product:${productId}`;
}

async function withTimeout<T>(
  operation: Promise<T>
): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;

  try {
    return await Promise.race([
      operation,

      new Promise<T>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Cache operation timed out"));
        }, CACHE_TIMEOUT);
      }),
    ]);
  } finally {
    clearTimeout(timer!);
  }
}

export async function getCachedProduct(
  productId: string
) {
  if (!isRedisAvailable()) {
    metrics.misses++;
    return null;
  }

  try {
    const value = await withTimeout(
      redisClient.get(productCacheKey(productId))
    );

    if (!value) {
      metrics.misses++;

      console.log("Cache MISS:", productId);

      return null;
    }

    const product = JSON.parse(value);

    metrics.hits++;

    console.log("Cache HIT:", productId);

    return product;

  } catch (error) {
    metrics.errors++;
    metrics.misses++;

    console.error("Cache read failed:", error);

    return null;
  }
}

export async function cacheProduct(
  productId: string,
  product: unknown
): Promise<void> {
  if (!isRedisAvailable()) {
    return;
  }

  try {
    await withTimeout(
      redisClient.set(
        productCacheKey(productId),
        JSON.stringify(product),
        { EX: PRODUCT_CACHE_TTL }
      )
    );

    metrics.writes++;

    console.log("Product cached:", productId);

  } catch (error) {
    metrics.errors++;

    console.error("Cache write failed:", error);
  }
}

export async function invalidateProductCache(
  productId: string
): Promise<void> {
  if (!isRedisAvailable()) {
    return;
  }

  try {
    await withTimeout(
      redisClient.del(productCacheKey(productId))
    );

    metrics.invalidations++;

    console.log("Cache invalidated:", productId);

  } catch (error) {
    metrics.errors++;

    console.error("Cache invalidation failed:", error);
  }
}

export function getCacheMetrics() {
  const totalRequests =
    metrics.hits + metrics.misses;

  const hitRate =
    totalRequests === 0
      ? 0
      : (metrics.hits / totalRequests) * 100;

  return {
    ...metrics,
    totalRequests,
    hitRate: Number(hitRate.toFixed(2)),
    redisAvailable: isRedisAvailable(),
  };
}


import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import morgan from "morgan";

import { createProxyMiddleware } from "http-proxy-middleware";

import { createRateLimiters } from "./middleware/rate-limit.middleware";

import {
  connectRedis,
  closeRedis,
} from "../../shared/cache/redis";

import { requestId } from "./middleware/request-id.middleware";
import monitoringRoutes from "./routes/monitoring.routes";

dotenv.config();

const PORT = Number(process.env.GATEWAY_PORT || 3000);

const INVENTORY_URL =
  process.env.INVENTORY_SERVICE_URL ||
  "http://127.0.0.1:3001";

const ORDER_URL =
  process.env.ORDER_SERVICE_URL ||
  "http://127.0.0.1:3002";

const USER_URL =
  process.env.USER_SERVICE_URL ||
  "http://127.0.0.1:3003";

// Reusable proxy function

function createServiceProxy(
  target: string,
  paths: string[]
) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,

    pathFilter: (pathname) =>
      paths.some(
        (path) =>
          pathname === path ||
          pathname.startsWith(path + "/")
      ),

    proxyTimeout: 10000,
    timeout: 15000,

    on: {
      proxyReq: (proxyReq) => {
        proxyReq.removeHeader("x-service-token");
      },

      error: (_error, _req, res) => {
        if ("writeHead" in res) {
          if (!res.headersSent) {
            res.writeHead(502, {
              "Content-Type": "application/json",
            });

            res.end(
              JSON.stringify({
                success: false,
                message: "Upstream service unavailable",
              })
            );
          } else {
            res.end();
          }
        }
      },
    },
  });
}

// Gateway initialization

async function startGateway() {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      connectRedis(),

      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(
            new Error("Redis startup timed out")
          );
        }, 5000);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }

  const {
    globalLimiter,
    authLimiter,
  } = createRateLimiters();

  const app = express();

  // Security middleware

  app.disable("x-powered-by");

  app.use(helmet());
  app.use(cors());
  app.use(requestId);

  // Request logging

  morgan.token("request-id", (req) => {
    return String(
      req.headers["x-request-id"] || "-"
    );
  });

  app.use(
    morgan(
      ":request-id :method :url :status :response-time ms"
    )
  );

  // Redis-backed global rate limiter

  app.use(globalLimiter);

  // Redis-backed authentication rate limiter

  app.use("/auth/login", authLimiter);
  app.use("/auth/register", authLimiter);

  // Gateway root endpoint

  app.get("/", (_req, res) => {
    res.json({
      success: true,
      message: "Welcome to OrderFlow API Gateway",
      version: "1.0.0",
    });
  });

  // Gateway health endpoint

  app.get("/health", (_req, res) => {
    res.status(200).json({
      service: "api-gateway",
      status: "healthy",
      timestamp: new Date().toISOString(),
    });
  });
  // Administrator system monitoring

app.use("/monitoring", monitoringRoutes);
  // Inventory Service routing

  app.use(
    createServiceProxy(
      INVENTORY_URL,
      ["/products"]
    )
  );

  // Order Service routing

  app.use(
    createServiceProxy(
      ORDER_URL,
      ["/orders"]
    )
  );

  // User Service routing

  app.use(
    createServiceProxy(
      USER_URL,
      ["/auth", "/users"]
    )
  );

  // Unknown routes

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      message: "Route not found",
    });
  });

  // Gateway error handling

  const errorHandler: express.ErrorRequestHandler = (
    error,
    _req,
    res,
    next
  ) => {
    console.error("Gateway error:", error);

    if (res.headersSent) {
      next(error);
      return;
    }

    res.status(503).json({
      success: false,
      message: "Gateway temporarily unavailable",
    });
  };

  app.use(errorHandler);

  // Start API Gateway

  app.listen(PORT, "127.0.0.1", () => {
    console.log(
      `API Gateway running on port ${PORT}`
    );
  });
}

// Initialize Gateway

startGateway().catch(async (error) => {
  console.error(
    "API Gateway startup failed:",
    error
  );

  await closeRedis().catch(console.error);

  process.exit(1);
});

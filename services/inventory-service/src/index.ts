import productRoutes from "./routes/product.routes";
import { errorHandler } from "./middleware/error.middleware";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import dotenv from "dotenv";
import reservationRoutes from "./routes/reservation.routes";
import { connectRedis } from "../../../shared/cache/redis";
import { connectDatabase, pool } from "./db";
import { getCacheMetrics } from "./services/product-cache.service";

dotenv.config();

const app = express();

const PORT = Number(
  process.env.INVENTORY_PORT || 3001
);

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use("/products", productRoutes);
app.use("/inventory", reservationRoutes);
// Health check API
app.get("/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      service: "inventory-service",
      status: "healthy",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      service: "inventory-service",
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

// Root API
app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to OrderFlow Inventory Service",
  });
});

// Start server
app.get("/metrics/cache", (_req, res) => {
  res.json({
    success: true,
    data: getCacheMetrics(),
  });
});
app.use(errorHandler);
async function startServer() {
  try {
    await connectDatabase();
    void connectRedis().catch((error) => {
  console.error("Redis initialization failed:", error);
});
    app.listen(PORT, "127.0.0.1", () => {
      console.log(
        `Inventory Service running on port ${PORT}`
      );
    });
  } catch (error) {
    console.error("Failed to start service:", error);
    process.exit(1);
  }
}

startServer();

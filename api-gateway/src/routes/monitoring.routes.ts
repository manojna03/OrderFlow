
import { Router } from "express";

import {
  authenticate,
  requireAdmin,
} from "../../../shared/auth/authenticate";

import {
  getSystemMonitoring,
} from "../services/monitoring.service";

const router = Router();

router.get(
  "/",
  authenticate,
  requireAdmin,
  async (_req, res) => {
    try {
      const monitoring = await getSystemMonitoring();

      res.setHeader("Cache-Control", "no-store");

      res.status(200).json({
        success: true,
        data: monitoring,
      });
    } catch (error) {
      console.error("Monitoring error:", error);

      res.status(503).json({
        success: false,
        message: "Monitoring temporarily unavailable",
      });
    }
  }
);

export default router;

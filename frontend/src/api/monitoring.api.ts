
import { api } from "./client";

import type {
  SystemMonitoringData,
} from "../types/monitoring";

export async function getSystemMonitoring() {
  const response = await api.get<{
    success: boolean;
    data: SystemMonitoringData;
  }>("/monitoring");

  return response.data.data;
}

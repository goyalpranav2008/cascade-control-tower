import { useEffect, useState } from "react";
import type { AlertLevel, HubData, RoutingStatus } from "../types";

const HUB_NAMES = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad"];

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function fluctuate(
  value: number,
  min: number,
  max: number,
  delta: number,
): number {
  const change = (Math.random() - 0.5) * 2 * delta;
  return Math.min(max, Math.max(min, Math.round(value + change)));
}

function getAlertLevel(riskScore: number): AlertLevel {
  if (riskScore >= 95) return "red";
  if (riskScore >= 85) return "orange";
  if (riskScore >= 70) return "yellow";
  return "normal";
}

function getRoutingStatus(riskScore: number): RoutingStatus {
  if (riskScore > 90) return "blocked";
  if (riskScore >= 70) return "limited";
  return "accept";
}

function calcRiskScore(
  utilization: number,
  queueLength: number,
  predictedLoad30m: number,
): number {
  const raw =
    utilization * 0.5 + (queueLength / 200) * 30 + predictedLoad30m * 0.2;
  return Math.min(100, Math.round(raw));
}

function generateInitialHub(name: string, index: number): HubData {
  const utilization = randomBetween(50, 98);
  const queueLength = randomBetween(10, 200);
  const predictedLoad30m = randomBetween(50, 98);
  const riskScore = calcRiskScore(utilization, queueLength, predictedLoad30m);
  return {
    id: `hub-${index}`,
    name,
    utilization,
    queueLength,
    trucksPerMin: randomBetween(2, 15),
    scanRate: randomBetween(1000, 8000),
    riskScore,
    predictedLoad30m,
    routingStatus: getRoutingStatus(riskScore),
    alertLevel: getAlertLevel(riskScore),
  };
}

function updateHub(hub: HubData): HubData {
  const utilization = fluctuate(hub.utilization, 50, 98, 5);
  const queueLength = fluctuate(hub.queueLength, 10, 200, 20);
  const predictedLoad30m = fluctuate(hub.predictedLoad30m, 50, 98, 4);
  const riskScore = calcRiskScore(utilization, queueLength, predictedLoad30m);
  return {
    ...hub,
    utilization,
    queueLength,
    trucksPerMin: fluctuate(hub.trucksPerMin, 2, 15, 2),
    scanRate: fluctuate(hub.scanRate, 1000, 8000, 500),
    riskScore,
    predictedLoad30m,
    routingStatus: getRoutingStatus(riskScore),
    alertLevel: getAlertLevel(riskScore),
  };
}

export interface SimulationState {
  hubs: HubData[];
  lastUpdated: Date;
}

export function useSimulation(): SimulationState {
  const [state, setState] = useState<SimulationState>(() => ({
    hubs: HUB_NAMES.map((name, i) => generateInitialHub(name, i)),
    lastUpdated: new Date(),
  }));

  useEffect(() => {
    const interval = setInterval(() => {
      setState((prev) => ({
        hubs: prev.hubs.map(updateHub),
        lastUpdated: new Date(),
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return state;
}

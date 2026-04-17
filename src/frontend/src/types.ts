export type AlertLevel = "normal" | "yellow" | "orange" | "red";
export type RoutingStatus = "accept" | "limited" | "blocked";
export type CrisisLevel = "normal" | "yellow" | "orange" | "red";
export type Tier = "Standard" | "Priority" | "PeakReserved" | "Surge";

export interface HubData {
  id: string;
  name: string;
  utilization: number;
  queueLength: number;
  trucksPerMin: number;
  scanRate: number;
  riskScore: number;
  predictedLoad30m: number;
  routingStatus: RoutingStatus;
  alertLevel: AlertLevel;
}

export interface Booking {
  orderId: string;
  hub: string;
  tier: Tier;
  quantity: number;
  date: string;
  merchantName: string;
  price: number;
  status: "Confirmed" | "Cancelled" | "Pending";
  deliveryWindow: string;
}

export interface CrisisDecision {
  id: string;
  timestamp: number;
  action: string;
  reroute: string;
  reason: string;
  managerName: string;
}

export interface CompensationEvent {
  id: string;
  orderId: string;
  merchantName: string;
  delayHours: number;
  compensationType: "FullRefund" | "CreditBonus" | "FreeUpgrade";
  amount: number;
  timestamp: number;
  status: "Processed" | "Pending" | "Failed";
}

export interface TruckReroute {
  truckId: string;
  sourceHub: string;
  destHub: string;
  reason: string;
  reroutes: number;
}

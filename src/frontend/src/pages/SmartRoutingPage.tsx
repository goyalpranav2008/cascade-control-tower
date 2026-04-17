import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { useSimulation } from "../hooks/useSimulation";
import type { HubData, TruckReroute } from "../types";

// ── Risk bar helpers ──────────────────────────────────────────────────────────

function riskColor(score: number) {
  if (score >= 95) return { bar: "bg-red-500", text: "text-red-400" };
  if (score >= 85) return { bar: "bg-orange-500", text: "text-orange-400" };
  if (score >= 70) return { bar: "bg-yellow-500", text: "text-yellow-400" };
  return { bar: "bg-emerald-500", text: "text-emerald-400" };
}

function RiskBar({ score }: { score: number }) {
  const { bar, text } = riskColor(score);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-border">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${bar}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className={`font-mono text-xs w-7 text-right ${text}`}>
        {score}
      </span>
    </div>
  );
}

function RoutingBadge({ status }: { status: HubData["routingStatus"] }) {
  const variants: Record<string, string> = {
    accept: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    limited: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    blocked: "bg-red-500/15 text-red-400 border-red-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-xs font-semibold tracking-widest uppercase ${variants[status]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "accept"
            ? "bg-emerald-400"
            : status === "limited"
              ? "bg-yellow-400"
              : "bg-red-400"
        }`}
      />
      {status}
    </span>
  );
}

function RerouteBadge({ count }: { count: number }) {
  const cls =
    count >= 3
      ? "bg-red-500/15 text-red-400 border-red-500/30"
      : count === 2
        ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/30"
        : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded border font-mono text-xs font-bold ${cls}`}
    >
      {count}
    </span>
  );
}

function TruckStatusBadge({ reroutes }: { reroutes: number }) {
  if (reroutes >= 2) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded border font-mono text-xs font-semibold bg-red-500/15 text-red-400 border-red-500/30">
        BLOCKED
      </span>
    );
  }
  if (reroutes === 1) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded border font-mono text-xs font-semibold bg-yellow-500/15 text-yellow-400 border-yellow-500/30">
        REROUTING
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded border font-mono text-xs font-semibold bg-cyan-500/15 text-cyan-400 border-cyan-500/30">
      IN TRANSIT
    </span>
  );
}

// ── Truck simulation ─────────────────────────────────────────────────────────

const HUB_NAMES = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad"];
const REROUTE_REASONS = [
  "High risk score",
  "Capacity exceeded",
  "Queue overflow",
  "Predicted overload",
  "Emergency redirect",
  "Priority rerouting",
];

function randomHub(exclude?: string) {
  const options = HUB_NAMES.filter((h) => h !== exclude);
  return options[Math.floor(Math.random() * options.length)];
}

function generateTrucks(): TruckReroute[] {
  const count = 7 + Math.floor(Math.random() * 3); // 7–9
  return Array.from({ length: count }, (_, i) => {
    const source = randomHub();
    return {
      truckId: `TRK-${String(1000 + i * 137 + 42).padStart(4, "0")}`,
      sourceHub: source,
      destHub: randomHub(source),
      reason: REROUTE_REASONS[i % REROUTE_REASONS.length],
      reroutes: Math.floor(Math.random() * 3),
    };
  });
}

function updateTrucks(prev: TruckReroute[]): TruckReroute[] {
  return prev.map((t) => {
    // Small chance to increment reroutes or change destination
    const rand = Math.random();
    if (rand < 0.15 && t.reroutes < 2) {
      const newDest = randomHub(t.destHub);
      return {
        ...t,
        destHub: newDest,
        reroutes: t.reroutes + 1,
        reason:
          REROUTE_REASONS[Math.floor(Math.random() * REROUTE_REASONS.length)],
      };
    }
    return t;
  });
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  accent,
  ocid,
}: {
  label: string;
  value: string | number;
  accent?: "cyan" | "yellow" | "red" | "green";
  ocid: string;
}) {
  const colorMap: Record<string, string> = {
    cyan: "text-cyan-400",
    yellow: "text-yellow-400",
    red: "text-red-400",
    green: "text-emerald-400",
  };
  const valueColor = accent ? colorMap[accent] : "text-foreground";
  return (
    <div
      data-ocid={ocid}
      className="flex-1 min-w-[140px] bg-card border border-border rounded p-4"
    >
      <p className="text-muted-foreground font-mono text-xs uppercase tracking-widest mb-1">
        {label}
      </p>
      <p className={`font-display text-2xl font-bold ${valueColor}`}>{value}</p>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function SmartRoutingPage() {
  const { hubs } = useSimulation();
  const [trucks, setTrucks] = useState<TruckReroute[]>(generateTrucks);

  useEffect(() => {
    const id = setInterval(() => setTrucks((prev) => updateTrucks(prev)), 3000);
    return () => clearInterval(id);
  }, []);

  // Sort hubs by risk score descending
  const sortedHubs = [...hubs].sort((a, b) => b.riskScore - a.riskScore);

  // Stats
  const totalTrucks = trucks.length;
  const rerouted = trucks.filter((t) => t.reroutes > 0).length;
  const loopBlocks = trucks.filter((t) => t.reroutes >= 2).length;
  const blockedHubs = hubs.filter((h) => h.routingStatus === "blocked").length;
  const networkHealth = blockedHubs >= 2 ? "DEGRADED" : "STABLE";
  const anyLoopRisk = trucks.some((t) => t.reroutes >= 2);

  return (
    <div className="p-6 space-y-6" data-ocid="smart_routing.page">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded flex items-center justify-center bg-cyan-500/10 border border-cyan-500/30">
            <span className="text-cyan-400 text-sm">⟳</span>
          </div>
          <div>
            <h2 className="text-xl font-display font-bold text-foreground tracking-wide">
              SMART ROUTING ENGINE
            </h2>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Dynamic risk scoring · Loop-free rerouting · Real-time hub
              allocation
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {anyLoopRisk && (
            <Badge className="font-mono text-xs bg-red-500/15 text-red-400 border border-red-500/30 rounded">
              LOOP PREVENTION ACTIVE
            </Badge>
          )}
          <span className="flex items-center gap-1.5 px-3 py-1 rounded border border-emerald-500/30 bg-emerald-500/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono text-xs text-emerald-400 font-semibold tracking-widest">
              LIVE
            </span>
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div data-ocid="smart_routing.stats.row" className="flex flex-wrap gap-3">
        <StatCard
          label="Total Trucks Routing"
          value={totalTrucks}
          accent="cyan"
          ocid="smart_routing.stats.total_trucks"
        />
        <StatCard
          label="Trucks Rerouted"
          value={rerouted}
          accent={rerouted > 4 ? "yellow" : "green"}
          ocid="smart_routing.stats.rerouted"
        />
        <StatCard
          label="Loop Prevention Blocks"
          value={loopBlocks}
          accent={loopBlocks > 0 ? "red" : "green"}
          ocid="smart_routing.stats.loop_blocks"
        />
        <StatCard
          label="Network Health"
          value={networkHealth}
          accent={networkHealth === "STABLE" ? "green" : "red"}
          ocid="smart_routing.stats.network_health"
        />
      </div>

      {/* Risk Score Table */}
      <div
        className="bg-card border border-border rounded"
        data-ocid="smart_routing.risk_table"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-display font-semibold text-sm text-foreground tracking-wide uppercase">
            Hub Risk Scores
          </h3>
          <span className="font-mono text-xs text-muted-foreground">
            Sorted by risk ↓
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "Hub Name",
                  "Current Load %",
                  "Predicted 30-min %",
                  "Risk Score",
                  "Queue Factor",
                  "Routing Status",
                ].map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2.5 text-left font-mono text-xs text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sortedHubs.map((hub, idx) => {
                const queueFactor = Math.round((hub.queueLength / 200) * 100);
                return (
                  <tr
                    key={hub.id}
                    data-ocid={`smart_routing.risk_table.item.${idx + 1}`}
                    className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                  >
                    <td className="px-4 py-3 font-display font-semibold text-foreground">
                      {hub.name}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-mono text-sm ${hub.utilization >= 85 ? "text-red-400" : hub.utilization >= 70 ? "text-yellow-400" : "text-emerald-400"}`}
                      >
                        {hub.utilization}%
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-mono text-sm ${hub.predictedLoad30m >= 85 ? "text-orange-400" : hub.predictedLoad30m >= 70 ? "text-yellow-400" : "text-foreground"}`}
                      >
                        {hub.predictedLoad30m}%
                      </span>
                    </td>
                    <td className="px-4 py-3 w-40">
                      <RiskBar score={hub.riskScore} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1 rounded-full bg-border">
                          <div
                            className="h-1 rounded-full bg-cyan-500"
                            style={{ width: `${queueFactor}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">
                          {hub.queueLength}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <RoutingBadge status={hub.routingStatus} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Active Reroutes Panel */}
      <div
        className="bg-card border border-border rounded"
        data-ocid="smart_routing.reroutes_panel"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="font-display font-semibold text-sm text-foreground tracking-wide uppercase">
            Active Reroutes
          </h3>
          <div className="flex items-center gap-2">
            {anyLoopRisk && (
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-red-500/30 bg-red-500/10">
                <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                <span className="font-mono text-xs text-red-400 font-semibold tracking-wider">
                  LOOP PREVENTION ACTIVE
                </span>
              </span>
            )}
            <span className="font-mono text-xs text-muted-foreground">
              {totalTrucks} trucks monitored
            </span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {[
                  "Truck ID",
                  "Source Hub",
                  "Destination Hub",
                  "Reason",
                  "Reroute Count",
                  "Status",
                ].map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2.5 text-left font-mono text-xs text-muted-foreground uppercase tracking-widest whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {trucks.map((truck, idx) => (
                <tr
                  key={truck.truckId}
                  data-ocid={`smart_routing.reroutes_panel.item.${idx + 1}`}
                  className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs text-cyan-400 font-semibold">
                    {truck.truckId}
                  </td>
                  <td className="px-4 py-3 font-display text-sm text-foreground">
                    {truck.sourceHub}
                  </td>
                  <td className="px-4 py-3 font-display text-sm text-foreground">
                    <span className="flex items-center gap-1.5">
                      <span className="text-muted-foreground text-xs">→</span>
                      {truck.destHub}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs font-mono">
                    {truck.reason}
                  </td>
                  <td className="px-4 py-3">
                    <RerouteBadge count={truck.reroutes} />
                  </td>
                  <td className="px-4 py-3">
                    <TruckStatusBadge reroutes={truck.reroutes} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

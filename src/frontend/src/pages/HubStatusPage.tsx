import { useEffect, useRef, useState } from "react";
import { useSimulation } from "../hooks/useSimulation";
import type { AlertLevel, HubData, RoutingStatus } from "../types";

// ── helpers ────────────────────────────────────────────────────────────────

const ALERT_HEX: Record<AlertLevel, string> = {
  normal: "#22c55e",
  yellow: "#f59e0b",
  orange: "#f97316",
  red: "#ef4444",
};

const ALERT_LABEL: Record<AlertLevel, string> = {
  normal: "NORMAL",
  yellow: "YELLOW ALERT",
  orange: "ORANGE ALERT",
  red: "RED ALERT",
};

const ALERT_ICON: Record<AlertLevel, string> = {
  normal: "🟢",
  yellow: "🟡",
  orange: "🟠",
  red: "🔴",
};

const ROUTE_LABEL: Record<RoutingStatus, string> = {
  accept: "ACCEPTING",
  limited: "LIMITED",
  blocked: "BLOCKED",
};

const ROUTE_COLOR: Record<RoutingStatus, string> = {
  accept: "#22c55e",
  limited: "#f59e0b",
  blocked: "#ef4444",
};

const CITY_ICON: Record<string, string> = {
  Mumbai: "🏙️",
  Delhi: "🏛️",
  Bangalore: "🌆",
  Chennai: "⛵",
  Hyderabad: "🏯",
};

function fmt(n: number, decimals = 0) {
  return n.toLocaleString("en-IN", { maximumFractionDigits: decimals });
}

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

// ── CircularGauge ──────────────────────────────────────────────────────────

function CircularGauge({ value, color }: { value: number; color: string }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const progress = circ - (value / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width="96"
        height="96"
        className="-rotate-90"
        aria-label={`${value}% utilization`}
        role="img"
      >
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="8"
        />
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeDasharray={circ}
          strokeDashoffset={progress}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <span
        className="absolute text-lg font-display font-bold"
        style={{ color }}
      >
        {value}%
      </span>
    </div>
  );
}

// ── TrendArrow ─────────────────────────────────────────────────────────────

function TrendArrow({
  current,
  predicted,
}: { current: number; predicted: number }) {
  const delta = predicted - current;
  const up = delta > 2;
  const down = delta < -2;
  const color = up ? "#ef4444" : down ? "#22c55e" : "#06b6d4";
  const symbol = up ? "▲" : down ? "▼" : "→";
  return (
    <span className="font-mono text-xs font-bold" style={{ color }}>
      {symbol} {predicted}%
    </span>
  );
}

// ── SummaryCard ────────────────────────────────────────────────────────────

function SummaryCard({
  label,
  value,
  sub,
  color,
  ocid,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  ocid: string;
}) {
  return (
    <div
      className="rounded border border-border bg-card p-4 flex flex-col gap-1 shadow-elevation"
      data-ocid={ocid}
    >
      <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
        {label}
      </p>
      <p
        className="text-3xl font-display font-bold leading-none"
        style={{ color: color ?? "inherit" }}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  );
}

// ── AlertPanel ─────────────────────────────────────────────────────────────

function AlertPanel({ hubs }: { hubs: HubData[] }) {
  const active = hubs
    .filter((h) => h.alertLevel !== "normal")
    .sort((a, b) => b.riskScore - a.riskScore);

  const timeToOverload = (h: HubData) => {
    const mins = Math.max(1, Math.round(((100 - h.riskScore) / 100) * 45));
    return mins;
  };

  return (
    <div
      className="rounded border border-border bg-card shadow-elevation flex flex-col"
      data-ocid="hub_status.alert_panel"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <span className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
          Active Alerts
        </span>
        <span
          className="text-xs font-mono font-bold px-2 py-0.5 rounded-full"
          style={{
            background:
              active.length > 0
                ? "rgba(239,68,68,0.15)"
                : "rgba(34,197,94,0.12)",
            color: active.length > 0 ? "#ef4444" : "#22c55e",
          }}
        >
          {active.length} ACTIVE
        </span>
      </div>
      <div className="flex flex-col divide-y divide-border overflow-auto max-h-[340px]">
        {active.length === 0 ? (
          <div className="px-4 py-6 text-center text-muted-foreground text-sm">
            ✅ All hubs operating normally
          </div>
        ) : (
          active.map((hub, i) => (
            <AlertItem
              key={hub.id}
              hub={hub}
              index={i}
              timeToOverload={timeToOverload(hub)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function AlertItem({
  hub,
  index,
  timeToOverload,
}: {
  hub: HubData;
  index: number;
  timeToOverload: number;
}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), index * 80);
    return () => clearTimeout(t);
  }, [index]);

  const color = ALERT_HEX[hub.alertLevel];
  const icon = ALERT_ICON[hub.alertLevel];

  return (
    <div
      className="px-4 py-3 transition-smooth"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateX(0)" : "translateX(-8px)",
        borderLeft: `3px solid ${color}`,
      }}
      data-ocid={`hub_status.alert_item.${index + 1}`}
    >
      <p className="text-sm font-mono">
        <span className="mr-1">{icon}</span>
        <span className="font-bold" style={{ color }}>
          {hub.name} Hub
        </span>
        <span className="text-foreground">
          : {hub.riskScore}% overload probability in{" "}
          <span className="font-bold" style={{ color }}>
            {timeToOverload} min
          </span>
        </span>
      </p>
      <p className="text-xs text-muted-foreground mt-0.5 font-mono">
        Util: {hub.utilization}% · Queue: {hub.queueLength} ·{" "}
        {ROUTE_LABEL[hub.routingStatus]}
      </p>
    </div>
  );
}

// ── HubCard ────────────────────────────────────────────────────────────────

function HubCard({ hub, index }: { hub: HubData; index: number }) {
  const alertColor = ALERT_HEX[hub.alertLevel];
  const routeColor = ROUTE_COLOR[hub.routingStatus];
  const cityIcon = CITY_ICON[hub.name] ?? "🏢";
  const isAlert = hub.alertLevel !== "normal";

  return (
    <div
      className="rounded border bg-card shadow-elevation flex flex-col overflow-hidden transition-smooth"
      style={{
        borderColor: isAlert ? alertColor : "var(--color-border)",
        boxShadow: isAlert ? `0 0 16px ${alertColor}22` : undefined,
      }}
      data-ocid={`hub_status.hub_card.${index + 1}`}
    >
      {/* Card Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-border"
        style={{
          background: isAlert ? `${alertColor}12` : "rgba(255,255,255,0.03)",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">{cityIcon}</span>
          <div>
            <h3 className="text-base font-display font-bold text-foreground leading-none">
              {hub.name} Hub
            </h3>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              {hub.id.toUpperCase()}
            </p>
          </div>
        </div>
        <span
          className="text-xs font-mono font-bold px-2.5 py-1 rounded"
          style={{
            background: `${alertColor}20`,
            color: alertColor,
            border: `1px solid ${alertColor}50`,
          }}
          data-ocid={`hub_status.alert_badge.${index + 1}`}
        >
          {ALERT_LABEL[hub.alertLevel]}
        </span>
      </div>

      {/* Gauge + Stats */}
      <div className="flex items-center gap-4 px-4 py-4">
        <div className="flex flex-col items-center gap-1">
          <CircularGauge value={hub.utilization} color={alertColor} />
          <p className="text-xs text-muted-foreground font-mono">UTILIZATION</p>
        </div>

        <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2.5">
          <StatRow
            label="Queue Length"
            value={fmt(hub.queueLength)}
            unit="pkgs"
          />
          <StatRow
            label="Trucks/Min"
            value={fmt(hub.trucksPerMin)}
            unit="/min"
          />
          <StatRow label="Scan Rate" value={fmt(hub.scanRate)} unit="/sec" />
          <RiskStatRow riskScore={hub.riskScore} />
          <div className="col-span-2 flex items-center justify-between border-t border-border pt-2 mt-0.5">
            <span className="text-xs text-muted-foreground font-mono">
              30m PREDICTED LOAD
            </span>
            <TrendArrow
              current={hub.utilization}
              predicted={hub.predictedLoad30m}
            />
          </div>
        </div>
      </div>

      {/* Footer — routing status */}
      <div
        className="px-4 py-2.5 border-t border-border flex items-center justify-between"
        style={{ background: `${routeColor}10` }}
      >
        <span className="text-xs text-muted-foreground font-mono">
          ROUTING STATUS
        </span>
        <span
          className="text-xs font-mono font-bold px-3 py-1 rounded-full"
          style={{
            background: `${routeColor}20`,
            color: routeColor,
            border: `1px solid ${routeColor}50`,
          }}
          data-ocid={`hub_status.routing_tag.${index + 1}`}
        >
          ● {ROUTE_LABEL[hub.routingStatus]}
        </span>
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  unit,
}: { label: string; value: string; unit: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground font-mono leading-none">
        {label}
      </p>
      <p className="text-sm font-display font-bold text-foreground mt-0.5">
        {value}
        <span className="text-xs font-normal text-muted-foreground ml-0.5">
          {unit}
        </span>
      </p>
    </div>
  );
}

function RiskStatRow({ riskScore }: { riskScore: number }) {
  const color =
    riskScore >= 95
      ? "#ef4444"
      : riskScore >= 85
        ? "#f97316"
        : riskScore >= 70
          ? "#f59e0b"
          : "#22c55e";
  return (
    <div>
      <p className="text-xs text-muted-foreground font-mono leading-none">
        Risk Score
      </p>
      <p className="text-sm font-display font-bold mt-0.5" style={{ color }}>
        {riskScore}
        <span className="text-xs font-normal text-muted-foreground ml-0.5">
          /100
        </span>
      </p>
    </div>
  );
}

// ── LiveBadge ──────────────────────────────────────────────────────────────

function LiveBadge() {
  return (
    <span
      className="flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded border"
      style={{
        color: "#22c55e",
        borderColor: "rgba(34,197,94,0.4)",
        background: "rgba(34,197,94,0.1)",
      }}
      data-ocid="hub_status.live_badge"
    >
      <span className="relative flex h-2 w-2">
        <span
          className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
          style={{ background: "#22c55e" }}
        />
        <span
          className="relative inline-flex rounded-full h-2 w-2"
          style={{ background: "#22c55e" }}
        />
      </span>
      LIVE
    </span>
  );
}

// ── HubStatusPage ──────────────────────────────────────────────────────────

export default function HubStatusPage() {
  const { hubs, lastUpdated } = useSimulation();
  const [displayTime, setDisplayTime] = useState(() => formatTime(lastUpdated));
  const prevUpdatedRef = useRef<Date>(lastUpdated);

  useEffect(() => {
    if (lastUpdated !== prevUpdatedRef.current) {
      prevUpdatedRef.current = lastUpdated;
      setDisplayTime(formatTime(lastUpdated));
    }
  }, [lastUpdated]);

  // Summary stats
  const totalHubs = hubs.length;
  const criticalCount = hubs.filter(
    (h) => h.alertLevel === "red" || h.alertLevel === "orange",
  ).length;
  const avgUtil = Math.round(
    hubs.reduce((s, h) => s + h.utilization, 0) / totalHubs,
  );
  const atRiskCount = hubs.filter((h) => h.alertLevel !== "normal").length;

  return (
    <div className="flex flex-col gap-5 p-5" data-ocid="hub_status.page">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-display font-bold tracking-[0.08em] text-foreground uppercase">
              Hub Status Monitor
            </h1>
            <p className="text-xs font-mono text-muted-foreground mt-0.5">
              Real-time overload prediction · Early warning system
            </p>
          </div>
          <LiveBadge />
        </div>
        <div
          className="text-xs font-mono text-muted-foreground px-3 py-1.5 rounded border border-border bg-card"
          data-ocid="hub_status.last_updated"
        >
          Last updated: <span className="text-foreground">{displayTime}</span>
        </div>
      </div>

      {/* Summary Stats Row */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        data-ocid="hub_status.summary_row"
      >
        <SummaryCard
          label="Total Active Hubs"
          value={totalHubs}
          sub="All regions"
          color="#06b6d4"
          ocid="hub_status.stat_total_hubs"
        />
        <SummaryCard
          label="Critical Alerts"
          value={criticalCount}
          sub="Red + Orange level"
          color={criticalCount > 0 ? "#ef4444" : "#22c55e"}
          ocid="hub_status.stat_critical"
        />
        <SummaryCard
          label="Avg Utilization"
          value={`${avgUtil}%`}
          sub="Across all hubs"
          color={
            avgUtil >= 85 ? "#ef4444" : avgUtil >= 70 ? "#f59e0b" : "#06b6d4"
          }
          ocid="hub_status.stat_avg_util"
        />
        <SummaryCard
          label="Hubs at Risk"
          value={atRiskCount}
          sub="Non-normal alert level"
          color={atRiskCount > 0 ? "#f97316" : "#22c55e"}
          ocid="hub_status.stat_at_risk"
        />
      </div>

      {/* Main content: Hub Cards grid + Alert Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4">
        {/* Hub Cards */}
        <div
          className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          data-ocid="hub_status.hub_grid"
        >
          {hubs.map((hub, i) => (
            <HubCard key={hub.id} hub={hub} index={i} />
          ))}
        </div>

        {/* Alert Panel */}
        <div className="flex flex-col gap-0">
          <div className="mb-2 px-1">
            <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
              Alert Notifications
            </p>
          </div>
          <AlertPanel hubs={hubs} />
        </div>
      </div>
    </div>
  );
}

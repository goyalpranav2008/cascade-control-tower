import { Activity, CheckCircle, Cpu, Radio, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSimulation } from "../hooks/useSimulation";

const TARGET = 65000;
const MAX_HISTORY = 60;

function formatNum(n: number): string {
  return n.toLocaleString("en-IN");
}

function throughputColor(pct: number): string {
  if (pct >= 80) return "text-emerald-400";
  if (pct >= 50) return "text-yellow-400";
  return "text-red-400";
}

function barColor(pct: number): string {
  if (pct >= 80) return "bg-emerald-500";
  if (pct >= 50) return "bg-yellow-500";
  return "bg-red-500";
}

function borderColor(pct: number): string {
  if (pct >= 80) return "border-emerald-500/40";
  if (pct >= 50) return "border-yellow-500/40";
  return "border-red-500/40";
}

function buildPath(data: number[], w: number, h: number, maxY: number): string {
  if (data.length < 2) return "";
  const points = data.map((v, i) => {
    const x = (i / (MAX_HISTORY - 1)) * w;
    const y = h - (v / maxY) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M ${points.join(" L ")}`;
}

function buildFillPath(
  data: number[],
  w: number,
  h: number,
  maxY: number,
): string {
  if (data.length < 2) return "";
  const line = buildPath(data, w, h, maxY);
  const lastX = ((data.length - 1) / (MAX_HISTORY - 1)) * w;
  return `${line} L ${lastX.toFixed(1)},${h} L 0,${h} Z`;
}

const SCAN_LINE_POSITIONS = Array.from(
  { length: 25 },
  (_, i) => `pos-${i + 1}`,
) as string[];

function ScanLines({ active }: { active: number }) {
  return (
    <div className="flex flex-wrap gap-[2px] mt-1">
      {SCAN_LINE_POSITIONS.map((pos, i) => (
        <div
          key={pos}
          className={`w-2 h-2 rounded-[1px] transition-colors duration-500 ${
            i < active ? "bg-primary" : "bg-muted-foreground/20"
          }`}
        />
      ))}
    </div>
  );
}

const ARCH_ITEMS = [
  {
    icon: Activity,
    label: "Parallel Scanning",
    desc: "25 lines active per hub",
    stat: "125 total lines",
  },
  {
    icon: Cpu,
    label: "Edge Computing",
    desc: "5 hubs processing locally",
    stat: "0ms latency",
  },
  {
    icon: Zap,
    label: "Async Processing",
    desc: "0 blocked operations",
    stat: "Non-blocking I/O",
  },
  {
    icon: Radio,
    label: "Event Streaming",
    desc: "Real-time pipeline active",
    stat: "Kafka-like streams",
  },
];

export default function ThroughputMonitorPage() {
  const { hubs } = useSimulation();
  const tickRef = useRef(0);

  const [history, setHistory] = useState<number[]>(() =>
    Array.from({ length: MAX_HISTORY }, (_, i) =>
      Math.round(
        30000 + (i / MAX_HISTORY) * 28000 + (Math.random() - 0.5) * 3000,
      ),
    ),
  );
  const [peakToday, setPeakToday] = useState(0);
  const [hourSamples, setHourSamples] = useState<number[]>([]);
  const [displayThroughput, setDisplayThroughput] = useState<number>(() =>
    Math.round(55000 + (Math.random() - 0.5) * 5000),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      tickRef.current += 1;
      const raw = hubs.reduce((sum, h) => sum + h.scanRate, 0);
      const sf = 1.55 + Math.sin(tickRef.current * 0.3) * 0.08;
      const val = Math.min(TARGET + 500, Math.round(raw * sf));

      setDisplayThroughput(val);
      setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), val]);
      setPeakToday((prev) => Math.max(prev, val));
      setHourSamples((prev) => [...prev.slice(-1199), val]);
    }, 3000);
    return () => clearInterval(interval);
  }, [hubs]);

  const pct = Math.min(100, Math.round((displayThroughput / TARGET) * 100));
  const headroom = Math.max(0, 100 - pct);
  const avgHour =
    hourSamples.length > 0
      ? Math.round(hourSamples.reduce((a, b) => a + b, 0) / hourSamples.length)
      : displayThroughput;
  const efficiency = Math.min(
    100,
    Math.round((displayThroughput / TARGET) * 100),
  );

  const chartW = 800;
  const chartH = 120;
  const maxY = 70000;
  const targetY = chartH - (TARGET / maxY) * chartH;
  const linePath = buildPath(history, chartW, chartH, maxY);
  const fillPath = buildFillPath(history, chartW, chartH, maxY);

  return (
    <div
      data-ocid="throughput.page"
      className="p-6 space-y-6 min-h-screen bg-background"
    >
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-wider uppercase text-foreground">
            Throughput Monitor
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-mono">
            REAL-TIME SCANNING CAPACITY · UPDATES EVERY 3S
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded border border-primary/40 bg-primary/5">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-xs font-mono text-primary">LIVE</span>
        </div>
      </div>

      {/* ── SECTION 1: Live Gauge ── */}
      <div
        data-ocid="throughput.gauge.panel"
        className={`rounded border ${borderColor(pct)} bg-card p-6 shadow-elevation`}
      >
        <div className="flex items-end justify-between mb-4">
          <div>
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">
              Live Scan Rate
            </div>
            <div
              className={`text-6xl font-display font-bold tabular-nums leading-none ${throughputColor(pct)}`}
            >
              {formatNum(displayThroughput)}
            </div>
            <div className="text-sm font-mono text-muted-foreground mt-1">
              scans / sec
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-widest">
              Target
            </div>
            <div className="text-2xl font-display font-semibold text-foreground tabular-nums">
              {formatNum(TARGET)}
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              scans / sec
            </div>
          </div>
        </div>

        <div className="relative h-5 rounded bg-muted overflow-hidden mb-2">
          <div
            className={`h-full rounded transition-all duration-700 ${barColor(pct)}`}
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs font-mono">
          <span className="text-muted-foreground">0</span>
          <span className={throughputColor(pct)}>{pct}% OF TARGET</span>
          <span className="text-muted-foreground">{formatNum(TARGET)}</span>
        </div>

        <div className="mt-3 flex gap-6">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground uppercase">
              Capacity Headroom:
            </span>
            <span
              className={`text-sm font-mono font-bold ${
                headroom < 10
                  ? "text-red-400"
                  : headroom < 30
                    ? "text-yellow-400"
                    : "text-emerald-400"
              }`}
            >
              {headroom}%
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground uppercase">
              Status:
            </span>
            <span
              className={`text-sm font-mono font-bold uppercase ${throughputColor(pct)}`}
            >
              {pct >= 80 ? "OPTIMAL" : pct >= 50 ? "DEGRADED" : "CRITICAL"}
            </span>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Per-Hub Cards ── */}
      <div>
        <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">
          Per-Hub Throughput
        </h2>
        <div
          data-ocid="throughput.hub.list"
          className="grid grid-cols-2 gap-3 lg:grid-cols-5"
        >
          {hubs.map((hub, idx) => {
            const activeLines = Math.max(
              1,
              Math.round((hub.scanRate / 8000) * 25),
            );
            const hubPct = Math.min(
              100,
              Math.round((hub.scanRate / 8000) * 100),
            );
            const isQueuing = hub.queueLength > 100;
            return (
              <div
                key={hub.id}
                data-ocid={`throughput.hub.item.${idx + 1}`}
                className="bg-card border border-border rounded p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-xs font-display font-bold text-foreground uppercase tracking-wide">
                    {hub.name}
                  </span>
                  <span
                    className={`text-[9px] font-mono px-1 py-0.5 rounded leading-tight ${
                      isQueuing
                        ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/30"
                        : "bg-primary/10 text-primary border border-primary/30"
                    }`}
                  >
                    {isQueuing ? "QUEUE BUILDING" : "PROCESSING LOCALLY"}
                  </span>
                </div>

                <div>
                  <div className="text-xl font-mono font-bold text-primary tabular-nums">
                    {formatNum(hub.scanRate)}
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">
                    scans/sec
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                    <span>{activeLines}/25 lines</span>
                    <span>Q:{hub.queueLength}</span>
                  </div>
                  <ScanLines active={activeLines} />
                </div>

                <div className="h-1 bg-muted rounded overflow-hidden">
                  <div
                    className="h-full bg-primary/70 transition-all duration-700"
                    style={{ width: `${hubPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── SECTION 3: History Chart ── */}
      <div
        data-ocid="throughput.chart.panel"
        className="bg-card border border-border rounded p-5 shadow-elevation"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
            Throughput History (Last 60s)
          </h2>
          <div className="flex items-center gap-4 text-[10px] font-mono text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 h-0.5 bg-primary" />
              CURRENT
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-5 border-t border-dashed border-red-400" />
              TARGET 65K
            </span>
          </div>
        </div>

        <div className="relative w-full overflow-hidden">
          <div className="flex">
            {/* Y-axis */}
            <div
              className="flex flex-col justify-between text-[9px] font-mono text-muted-foreground pr-2 flex-shrink-0"
              style={{ height: chartH + 20 }}
            >
              <span>70K</span>
              <span>52K</span>
              <span>35K</span>
              <span>17K</span>
              <span>0</span>
            </div>

            {/* Chart area */}
            <div className="flex-1 min-w-0">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full"
                style={{ height: chartH }}
                preserveAspectRatio="none"
                aria-label="Throughput history line chart"
                role="img"
              >
                <defs>
                  <linearGradient id="cyanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="oklch(0.68 0.15 200)"
                      stopOpacity="0.25"
                    />
                    <stop
                      offset="100%"
                      stopColor="oklch(0.68 0.15 200)"
                      stopOpacity="0.02"
                    />
                  </linearGradient>
                </defs>

                {/* Grid lines */}
                {[0.25, 0.5, 0.75].map((f) => (
                  <line
                    key={f}
                    x1="0"
                    y1={chartH * (1 - f)}
                    x2={chartW}
                    y2={chartH * (1 - f)}
                    stroke="oklch(0.3 0 0)"
                    strokeWidth="0.5"
                    strokeDasharray="4,4"
                  />
                ))}

                {/* Target dashed line */}
                <line
                  x1="0"
                  y1={targetY}
                  x2={chartW}
                  y2={targetY}
                  stroke="oklch(0.67 0.22 25)"
                  strokeWidth="1.5"
                  strokeDasharray="6,4"
                />

                {/* Fill */}
                {fillPath && <path d={fillPath} fill="url(#cyanFill)" />}

                {/* Line */}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="oklch(0.68 0.15 200)"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {/* Current point */}
                {history.length > 0 && (
                  <circle
                    cx={((history.length - 1) / (MAX_HISTORY - 1)) * chartW}
                    cy={chartH - (history[history.length - 1] / maxY) * chartH}
                    r="4"
                    fill="oklch(0.68 0.15 200)"
                    stroke="oklch(0.14 0 0)"
                    strokeWidth="2"
                  />
                )}
              </svg>

              {/* X-axis */}
              <div className="flex justify-between text-[9px] font-mono text-muted-foreground mt-1">
                <span>−60s</span>
                <span>−45s</span>
                <span>−30s</span>
                <span>−15s</span>
                <span>now</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── SECTION 4: Architecture Status ── */}
      <div>
        <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">
          System Architecture
        </h2>
        <div
          data-ocid="throughput.arch.list"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {ARCH_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                data-ocid={`throughput.arch.item.${idx + 1}`}
                className="bg-card border border-emerald-500/20 rounded p-4 flex gap-3 items-start"
              >
                <div className="mt-0.5 w-8 h-8 rounded bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <CheckCircle className="w-3 h-3 text-emerald-400 flex-shrink-0" />
                    <span className="text-xs font-display font-semibold text-foreground truncate">
                      {item.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-tight">
                    {item.desc}
                  </p>
                  <p className="text-[10px] font-mono text-emerald-400/70 mt-1">
                    {item.stat}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── SECTION 5: Performance Stats Row ── */}
      <div
        data-ocid="throughput.stats.panel"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {[
          {
            label: "Current",
            value: formatNum(displayThroughput),
            unit: "scans/sec",
            color: throughputColor(pct),
            ocid: "throughput.stat.current",
          },
          {
            label: "Peak Today",
            value: formatNum(Math.max(peakToday, displayThroughput)),
            unit: "scans/sec",
            color: "text-foreground",
            ocid: "throughput.stat.peak",
          },
          {
            label: "Avg (Last Hour)",
            value: formatNum(avgHour),
            unit: "scans/sec",
            color: "text-foreground",
            ocid: "throughput.stat.avg",
          },
          {
            label: "Efficiency",
            value: `${efficiency}%`,
            unit: "of 65K target",
            color: throughputColor(efficiency),
            ocid: "throughput.stat.efficiency",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            data-ocid={stat.ocid}
            className="bg-card border border-border rounded p-4"
          >
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-2">
              {stat.label}
            </div>
            <div
              className={`text-2xl font-display font-bold tabular-nums ${stat.color}`}
            >
              {stat.value}
            </div>
            <div className="text-[10px] font-mono text-muted-foreground mt-0.5">
              {stat.unit}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

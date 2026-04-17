import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  RefreshCw,
  Shield,
  ShieldCheck,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  type CompensationEvent as BackendCompensationEvent,
  CompensationStatus,
  CompensationType,
  createActor,
} from "../backend";

// ──────────────────────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────────────────────

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function formatTimestamp(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function getCompensationLabel(type: CompensationType): string {
  if (type === CompensationType.FullRefund) return "FULL REFUND";
  if (type === CompensationType.CreditBonus) return "CREDIT BONUS";
  return "FREE UPGRADE";
}

function deriveCompensationType(delayHours: number): CompensationType {
  if (delayHours >= 48) return CompensationType.CreditBonus;
  if (delayHours >= 24) return CompensationType.FullRefund;
  return CompensationType.FreeUpgrade;
}

function calcCompensationAmount(type: CompensationType): number {
  if (type === CompensationType.CreditBonus) return 1950;
  if (type === CompensationType.FullRefund) return 1300;
  return 0;
}

// ──────────────────────────────────────────────────────────────────────────────
// Simulated seed data
// ──────────────────────────────────────────────────────────────────────────────

const SEED_EVENTS: BackendCompensationEvent[] = [
  {
    id: "evt-001",
    orderId: "ORD-2840",
    merchantName: "Arjun Textiles",
    delayHours: BigInt(52),
    compensationType: CompensationType.CreditBonus,
    amount: BigInt(1950),
    timestamp: BigInt(Date.now() - 1000 * 60 * 45),
    status: CompensationStatus.Processed,
  },
  {
    id: "evt-002",
    orderId: "ORD-2741",
    merchantName: "Priya Electronics",
    delayHours: BigInt(28),
    compensationType: CompensationType.FullRefund,
    amount: BigInt(1300),
    timestamp: BigInt(Date.now() - 1000 * 60 * 120),
    status: CompensationStatus.Processed,
  },
  {
    id: "evt-003",
    orderId: "ORD-2695",
    merchantName: "Delhi Fresh Mart",
    delayHours: BigInt(15),
    compensationType: CompensationType.FreeUpgrade,
    amount: BigInt(0),
    timestamp: BigInt(Date.now() - 1000 * 60 * 200),
    status: CompensationStatus.Processed,
  },
  {
    id: "evt-004",
    orderId: "ORD-2583",
    merchantName: "Chennai Spices",
    delayHours: BigInt(36),
    compensationType: CompensationType.FullRefund,
    amount: BigInt(1600),
    timestamp: BigInt(Date.now() - 1000 * 60 * 310),
    status: CompensationStatus.Pending,
  },
  {
    id: "evt-005",
    orderId: "ORD-2412",
    merchantName: "Mumbai Wholesale",
    delayHours: BigInt(72),
    compensationType: CompensationType.CreditBonus,
    amount: BigInt(2400),
    timestamp: BigInt(Date.now() - 1000 * 60 * 480),
    status: CompensationStatus.Processed,
  },
];

// ──────────────────────────────────────────────────────────────────────────────
// Circular gauge (SVG)
// ──────────────────────────────────────────────────────────────────────────────

function CircularGauge({
  pct,
  label,
  sublabel,
}: {
  pct: number;
  label: string;
  sublabel: string;
}) {
  const r = 72;
  const circ = 2 * Math.PI * r;
  const filled = circ * Math.min(1, pct / 100);
  const color =
    pct < 50
      ? "oklch(0.68 0.15 200)"
      : pct < 80
        ? "oklch(0.75 0.2 80)"
        : "oklch(0.67 0.22 25)";

  return (
    <div className="relative flex flex-col items-center">
      <svg
        width="180"
        height="180"
        viewBox="0 0 180 180"
        className="rotate-[-90deg]"
        role="img"
      >
        <title>Insurance pool gauge</title>
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke="oklch(0.25 0 0)"
          strokeWidth="14"
        />
        <circle
          cx="90"
          cy="90"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeDasharray={`${filled} ${circ - filled}`}
          strokeLinecap="round"
          className="transition-smooth"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <div className="text-xl font-display font-bold text-foreground">
          {label}
        </div>
        <div className="text-[10px] text-muted-foreground mt-1 max-w-[120px] text-center leading-tight">
          {sublabel}
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// SLA Card
// ──────────────────────────────────────────────────────────────────────────────

function SLACard({
  title,
  target,
  current,
  tier,
}: {
  title: string;
  target: number;
  current: number;
  tier: "priority" | "premium";
}) {
  const passing = current >= target;
  const diff = (current - target).toFixed(1);
  const diffNum = Number.parseFloat(diff);

  return (
    <Card className="p-5 bg-card border-border flex-1 min-w-0">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {tier === "premium" ? (
              <ShieldCheck className="w-4 h-4 text-primary" />
            ) : (
              <Shield className="w-4 h-4 text-primary" />
            )}
            <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
              {title}
            </span>
          </div>
          <div className="text-lg font-display font-semibold text-foreground">
            {target}% On-Time Guarantee
          </div>
        </div>
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wide border ${
            passing
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : "bg-destructive/15 text-destructive border-destructive/30"
          }`}
          data-ocid={`sla.${tier}.status`}
        >
          {passing ? (
            <CheckCircle className="w-3.5 h-3.5" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          {passing ? "PASSING" : "FAILING"}
        </div>
      </div>

      <div className="flex items-end gap-3 mb-3">
        <div
          className="text-4xl font-display font-bold text-foreground"
          data-ocid={`sla.${tier}.current_pct`}
        >
          {current.toFixed(1)}%
        </div>
        <div
          className={`text-sm font-mono mb-1.5 ${diffNum >= 0 ? "text-emerald-400" : "text-destructive"}`}
        >
          {diffNum >= 0 ? "+" : ""}
          {diff}% vs target
        </div>
      </div>

      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-smooth ${passing ? "bg-emerald-500" : "bg-destructive"}`}
          style={{ width: `${Math.min(100, current)}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground mt-1 font-mono">
        <span>0%</span>
        <span>Target: {target}%</span>
        <span>100%</span>
      </div>
    </Card>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Compensation type badge
// ──────────────────────────────────────────────────────────────────────────────

function CompTypeBadge({ type }: { type: CompensationType }) {
  if (type === CompensationType.FullRefund) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider bg-destructive/15 text-destructive border border-destructive/30">
        FULL REFUND
      </span>
    );
  }
  if (type === CompensationType.CreditBonus) {
    return (
      <span
        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider border"
        style={{
          background: "oklch(var(--alert-orange) / 0.12)",
          color: "oklch(var(--alert-orange))",
          borderColor: "oklch(var(--alert-orange) / 0.35)",
        }}
      >
        CREDIT BONUS
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono uppercase tracking-wider bg-primary/15 text-primary border border-primary/30">
      FREE UPGRADE
    </span>
  );
}

function StatusBadge({ status }: { status: CompensationStatus }) {
  if (status === CompensationStatus.Processed) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
        ISSUED
      </span>
    );
  }
  if (status === CompensationStatus.Pending) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-muted text-muted-foreground border border-border">
        PENDING
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider bg-muted/50 text-muted-foreground border border-border">
      FAILED
    </span>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Main Page
// ──────────────────────────────────────────────────────────────────────────────

export default function SLACompensationPage() {
  const { actor, isFetching } = useActor(createActor);
  const queryClient = useQueryClient();

  // SLA simulated metrics (auto-update every 3s)
  const [prioritySLA, setPrioritySLA] = useState(() => randomBetween(93, 97));
  const [premiumSLA, setPremiumSLA] = useState(() => randomBetween(97, 99.5));

  // Insurance pool simulation
  const [dailyRevenue] = useState(() =>
    Math.round(randomBetween(50000, 200000)),
  );
  const [poolConsumed, setPoolConsumed] = useState(() => randomBetween(15, 65));

  // Form state
  const [orderId, setOrderId] = useState("");
  const [merchantName, setMerchantName] = useState("");
  const [delayHours, setDelayHours] = useState("");
  const [preview, setPreview] = useState<CompensationType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Auto-update SLA metrics every 3s
  useEffect(() => {
    const id = setInterval(() => {
      setPrioritySLA(randomBetween(93, 97));
      setPremiumSLA(randomBetween(97, 99.5));
      setPoolConsumed((p) => Math.min(95, p + randomBetween(-2, 3)));
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // Update preview when delay hours changes
  useEffect(() => {
    const h = Number.parseFloat(delayHours);
    if (!Number.isNaN(h) && h > 0) {
      setPreview(deriveCompensationType(h));
    } else {
      setPreview(null);
    }
  }, [delayHours]);

  // Fetch compensation events
  const { data: events, isLoading: eventsLoading } = useQuery<
    BackendCompensationEvent[]
  >({
    queryKey: ["compensationEvents"],
    queryFn: async () => {
      if (!actor) return SEED_EVENTS;
      try {
        const backend = await actor.getCompensationEvents();
        return backend.length > 0 ? backend : SEED_EVENTS;
      } catch {
        return SEED_EVENTS;
      }
    },
    enabled: !isFetching,
    refetchInterval: 15000,
  });

  const allEvents = events ?? SEED_EVENTS;

  // Mutation
  const triggerMutation = useMutation({
    mutationFn: async ({
      oid,
      delay,
      merchant,
    }: {
      oid: string;
      delay: bigint;
      merchant: string;
    }) => {
      if (!actor) throw new Error("Backend not ready");
      return actor.triggerCompensation(oid, delay, merchant);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["compensationEvents"] });
      setOrderId("");
      setMerchantName("");
      setDelayHours("");
      setPreview(null);
      setSubmitSuccess(true);
      setTimeout(() => setSubmitSuccess(false), 4000);
    },
    onError: (err) => {
      setSubmitError(err instanceof Error ? err.message : "Submission failed");
    },
  });

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setSubmitError(null);
      const h = Number.parseFloat(delayHours);
      if (!orderId.trim() || !merchantName.trim() || Number.isNaN(h) || h <= 0)
        return;
      setSubmitting(true);
      try {
        await triggerMutation.mutateAsync({
          oid: orderId.trim(),
          delay: BigInt(Math.round(h)),
          merchant: merchantName.trim(),
        });
      } finally {
        setSubmitting(false);
      }
    },
    [orderId, merchantName, delayHours, triggerMutation],
  );

  // Derived values
  const totalAmount = allEvents.reduce((s, e) => s + Number(e.amount), 0);
  const insurancePool = Math.round(dailyRevenue * 0.025);
  const poolUsed = Math.round(insurancePool * (poolConsumed / 100));

  return (
    <div className="space-y-6 p-6" data-ocid="sla.page">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-display font-bold text-foreground tracking-tight">
            SLA &amp; Compensation
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 font-mono">
            Real-time SLA monitoring · Automated compensation engine · Insurance
            pool tracking
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          LIVE · updates every 3s
        </div>
      </div>

      {/* ── Row 1: SLA Summary Cards ─────────────────────────────────────── */}
      <section data-ocid="sla.summary.section">
        <div className="text-[11px] font-mono uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5" /> SERVICE LEVEL AGREEMENT STATUS
        </div>
        <div className="flex gap-4 flex-wrap">
          <SLACard
            title="Priority Tier"
            target={95}
            current={prioritySLA}
            tier="priority"
          />
          <SLACard
            title="Premium Tier"
            target={99}
            current={premiumSLA}
            tier="premium"
          />
        </div>
      </section>

      {/* ── Row 2: Compensation Rules + Insurance Pool ─────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Compensation Rules Matrix */}
        <div className="xl:col-span-2" data-ocid="sla.rules.section">
          <Card className="bg-card border-border overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              <span className="text-xs font-mono uppercase tracking-widest text-foreground font-semibold">
                AUTOMATED COMPENSATION RULES
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {[
                      "SCENARIO",
                      "ACTION",
                      "TRIGGER CONDITION",
                      "AUTO-EXECUTE",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-[10px] font-mono uppercase tracking-wider text-muted-foreground"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      scenario: "Delivery delayed > 24 hours",
                      action: "Full Refund (100%)",
                      trigger: "delayHours ≥ 24",
                      color: "destructive" as const,
                      ocid: "sla.rule.item.1",
                    },
                    {
                      scenario: "Delivery delayed > 48 hours",
                      action: "150% Credit Bonus",
                      trigger: "delayHours ≥ 48",
                      color: "orange" as const,
                      ocid: "sla.rule.item.2",
                    },
                    {
                      scenario: "Missed guaranteed slot",
                      action: "Free Tier Upgrade",
                      trigger: "SLA breach < target",
                      color: "primary" as const,
                      ocid: "sla.rule.item.3",
                    },
                  ].map((row) => (
                    <tr
                      key={row.ocid}
                      className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                      data-ocid={row.ocid}
                    >
                      <td className="px-4 py-3 text-foreground text-xs">
                        {row.scenario}
                      </td>
                      <td className="px-4 py-3">
                        {row.color === "orange" ? (
                          <span
                            className="text-xs font-semibold font-mono"
                            style={{ color: "oklch(var(--alert-orange))" }}
                          >
                            {row.action}
                          </span>
                        ) : (
                          <span
                            className={`text-xs font-semibold font-mono ${
                              row.color === "destructive"
                                ? "text-destructive"
                                : "text-primary"
                            }`}
                          >
                            {row.action}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                        {row.trigger}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded border-2 border-emerald-500 bg-emerald-500/20 flex items-center justify-center">
                            <CheckCircle className="w-2.5 h-2.5 text-emerald-400" />
                          </div>
                          <span className="text-[10px] font-mono text-emerald-400 uppercase">
                            ENABLED
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Insurance Pool Tracker */}
        <div data-ocid="sla.insurance.section">
          <Card className="bg-card border-border h-full">
            <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="text-xs font-mono uppercase tracking-widest text-foreground font-semibold">
                INSURANCE POOL
              </span>
            </div>
            <div className="p-4 flex flex-col items-center gap-4">
              <CircularGauge
                pct={poolConsumed}
                label={formatINR(insurancePool)}
                sublabel={`2.5% of ₹${(dailyRevenue / 1000).toFixed(0)}K daily rev`}
              />

              <div className="w-full space-y-3">
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground mb-1.5">
                    <span>POOL CONSUMED TODAY</span>
                    <span className="text-foreground">
                      {poolConsumed.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-smooth"
                      style={{
                        width: `${Math.min(100, poolConsumed)}%`,
                        background:
                          poolConsumed > 80
                            ? "oklch(0.67 0.22 25)"
                            : poolConsumed > 60
                              ? "oklch(0.75 0.2 80)"
                              : "oklch(0.68 0.15 200)",
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-muted/40 rounded p-2.5">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Reserved
                    </div>
                    <div className="text-sm font-display font-bold text-foreground mt-0.5">
                      {formatINR(insurancePool)}
                    </div>
                  </div>
                  <div className="bg-muted/40 rounded p-2.5">
                    <div className="text-[10px] font-mono text-muted-foreground uppercase">
                      Used
                    </div>
                    <div className="text-sm font-display font-bold text-destructive mt-0.5">
                      {formatINR(poolUsed)}
                    </div>
                  </div>
                </div>
                <div className="bg-muted/40 rounded p-2.5">
                  <div className="text-[10px] font-mono text-muted-foreground uppercase">
                    Remaining
                  </div>
                  <div className="text-sm font-display font-bold text-emerald-400 mt-0.5">
                    {formatINR(insurancePool - poolUsed)}
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* ── Row 3: Trigger Compensation Panel ──────────────────────────── */}
      <section data-ocid="sla.trigger.section">
        <Card className="bg-card border-border">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-primary" />
            <span className="text-xs font-mono uppercase tracking-widest text-foreground font-semibold">
              TRIGGER COMPENSATION
            </span>
          </div>
          <form onSubmit={handleSubmit} className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="orderId"
                  className="text-xs font-mono uppercase tracking-wider text-muted-foreground"
                >
                  Order ID
                </Label>
                <Input
                  id="orderId"
                  placeholder="e.g. ORD-3921"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="bg-input font-mono text-sm"
                  data-ocid="sla.trigger.input"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="merchantName"
                  className="text-xs font-mono uppercase tracking-wider text-muted-foreground"
                >
                  Merchant Name
                </Label>
                <Input
                  id="merchantName"
                  placeholder="e.g. Sunrise Electronics"
                  value={merchantName}
                  onChange={(e) => setMerchantName(e.target.value)}
                  className="bg-input font-mono text-sm"
                  data-ocid="sla.trigger.merchant_input"
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="delayHours"
                  className="text-xs font-mono uppercase tracking-wider text-muted-foreground"
                >
                  Delay Hours
                </Label>
                <Input
                  id="delayHours"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 36"
                  value={delayHours}
                  onChange={(e) => setDelayHours(e.target.value)}
                  className="bg-input font-mono text-sm"
                  data-ocid="sla.trigger.delay_input"
                />
              </div>
            </div>

            {/* Compensation preview */}
            {preview && (
              <div
                className={`mb-4 px-4 py-2.5 rounded border text-sm font-mono flex items-center gap-2 ${
                  preview === CompensationType.FullRefund
                    ? "bg-destructive/10 border-destructive/30 text-destructive"
                    : preview === CompensationType.FreeUpgrade
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : ""
                }`}
                style={
                  preview === CompensationType.CreditBonus
                    ? {
                        background: "oklch(var(--alert-orange) / 0.1)",
                        borderColor: "oklch(var(--alert-orange) / 0.35)",
                        color: "oklch(var(--alert-orange))",
                      }
                    : undefined
                }
                data-ocid="sla.trigger.preview"
              >
                <TrendingUp className="w-4 h-4 flex-shrink-0" />
                <span>
                  This will issue:{" "}
                  <strong>{getCompensationLabel(preview)}</strong>
                  {preview !== CompensationType.FreeUpgrade && (
                    <span className="ml-1 text-xs opacity-80">
                      (~{formatINR(calcCompensationAmount(preview))})
                    </span>
                  )}
                </span>
              </div>
            )}

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                type="submit"
                disabled={
                  submitting ||
                  !orderId.trim() ||
                  !merchantName.trim() ||
                  !delayHours ||
                  isFetching
                }
                className="font-mono text-xs uppercase tracking-wider"
                data-ocid="sla.trigger.submit_button"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />{" "}
                    Processing…
                  </span>
                ) : (
                  "Execute Compensation"
                )}
              </Button>
              {submitSuccess && (
                <span
                  className="text-xs font-mono text-emerald-400 flex items-center gap-1.5"
                  data-ocid="sla.trigger.success_state"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Compensation issued
                  successfully
                </span>
              )}
              {submitError && (
                <span
                  className="text-xs font-mono text-destructive flex items-center gap-1.5"
                  data-ocid="sla.trigger.error_state"
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> {submitError}
                </span>
              )}
            </div>
          </form>
        </Card>
      </section>

      {/* ── Row 4: Compensation Events Log ─────────────────────────────── */}
      <section data-ocid="sla.events.section">
        <Card className="bg-card border-border overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs font-mono uppercase tracking-widest text-foreground font-semibold">
                COMPENSATION EVENTS LOG
              </span>
            </div>
            <Badge variant="secondary" className="font-mono text-[10px]">
              {allEvents.length} events today
            </Badge>
          </div>

          {eventsLoading ? (
            <div className="p-4 space-y-2">
              {["skel-a", "skel-b", "skel-c", "skel-d"].map((k) => (
                <Skeleton key={k} className="h-9 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    {[
                      { label: "TIMESTAMP", right: false },
                      { label: "ORDER ID", right: false },
                      { label: "MERCHANT", right: false },
                      { label: "DELAY", right: true },
                      { label: "TYPE", right: false },
                      { label: "AMOUNT", right: true },
                      { label: "STATUS", right: false },
                    ].map(({ label, right }) => (
                      <th
                        key={label}
                        className={`px-4 py-2.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground ${right ? "text-right" : "text-left"}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allEvents.map((evt, i) => (
                    <tr
                      key={evt.id}
                      className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
                      data-ocid={`sla.event.item.${i + 1}`}
                    >
                      <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(Number(evt.timestamp))}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-foreground">
                        {evt.orderId}
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground truncate max-w-[140px]">
                        {evt.merchantName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-right text-muted-foreground">
                        {Number(evt.delayHours)}h
                      </td>
                      <td className="px-4 py-3">
                        <CompTypeBadge type={evt.compensationType} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-right text-foreground">
                        {Number(evt.amount) > 0
                          ? formatINR(Number(evt.amount))
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={evt.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                {/* Totals row */}
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/30">
                    <td
                      className="px-4 py-3 text-[10px] font-mono uppercase text-muted-foreground"
                      colSpan={2}
                    >
                      TOTALS TODAY
                    </td>
                    <td
                      className="px-4 py-3 text-xs font-semibold text-foreground font-mono"
                      colSpan={2}
                    >
                      {allEvents.length} compensations
                    </td>
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3 text-xs font-bold text-foreground font-mono text-right">
                      {formatINR(totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-[10px] font-mono text-muted-foreground">
                      {
                        allEvents.filter(
                          (e) => e.status === CompensationStatus.Processed,
                        ).length
                      }{" "}
                      issued
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}

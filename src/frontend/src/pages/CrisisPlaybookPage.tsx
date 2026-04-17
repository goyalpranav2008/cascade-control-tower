import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useActor } from "@caffeineai/core-infrastructure";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CrisisAction, type CrisisDecision, createActor } from "../backend";

type CrisisLevel = "normal" | "yellow" | "orange" | "red";

interface TimelineStep {
  minute: number;
  label: string;
  description: string;
  minLevel: CrisisLevel | "normal";
}

const TIMELINE_STEPS: TimelineStep[] = [
  {
    minute: 0,
    label: "Minute 0",
    description: "Prediction triggered — Reduce inbound flow by 20%",
    minLevel: "yellow",
  },
  {
    minute: 2,
    label: "Minute 2",
    description: "Human-in-the-loop — Manager override window (120 sec)",
    minLevel: "yellow",
  },
  {
    minute: 5,
    label: "Minute 5",
    description:
      "Stop non-priority trucks, Activate overflow hubs, Redirect traffic",
    minLevel: "orange",
  },
  {
    minute: 10,
    label: "Minute 10",
    description: "Circuit breaker ON — Premium only, Delay standard shipments",
    minLevel: "red",
  },
];

const SUGGESTED_REROUTES = [
  {
    id: "r1",
    label: "Reroute 15 trucks: Mumbai → Pune Hub",
    impact: "-12% load on Mumbai",
  },
  {
    id: "r2",
    label: "Reroute 8 trucks: Delhi NCR → Gurgaon Hub",
    impact: "-8% load on Delhi NCR",
  },
  {
    id: "r3",
    label: "Reroute 22 trucks: Chennai → Tambaram Hub",
    impact: "-18% load on Chennai",
  },
];

const LEVEL_ORDER: CrisisLevel[] = ["normal", "yellow", "orange", "red"];

function levelIndex(level: CrisisLevel): number {
  return LEVEL_ORDER.indexOf(level);
}

function stepStatus(
  step: TimelineStep,
  currentLevel: CrisisLevel,
  elapsedMinutes: number,
): "pending" | "active" | "completed" {
  if (currentLevel === "normal") return "pending";
  if (levelIndex(currentLevel) < levelIndex(step.minLevel)) return "pending";
  if (elapsedMinutes > step.minute + 1) return "completed";
  if (elapsedMinutes >= step.minute) return "active";
  return "pending";
}

function getCrisisConfig(level: CrisisLevel) {
  switch (level) {
    case "yellow":
      return {
        label: "YELLOW ALERT",
        threshold: "70%",
        bannerClass: "bg-alert-yellow border-alert-yellow",
        textClass: "text-alert-yellow",
        badgeClass:
          "bg-alert-yellow border border-alert-yellow text-alert-yellow",
        dot: "bg-yellow-400",
        premiumCount: 842,
        standardDelayed: 1240,
        blocked: 0,
      };
    case "orange":
      return {
        label: "ORANGE ALERT",
        threshold: "85%",
        bannerClass: "bg-alert-orange border-alert-orange",
        textClass: "text-alert-orange",
        badgeClass:
          "bg-alert-orange border border-alert-orange text-alert-orange",
        dot: "bg-orange-400",
        premiumCount: 612,
        standardDelayed: 2840,
        blocked: 380,
      };
    case "red":
      return {
        label: "RED ALERT",
        threshold: "95%",
        bannerClass: "bg-alert-red border-alert-red",
        textClass: "text-alert-red",
        badgeClass: "bg-alert-red border border-alert-red text-alert-red",
        dot: "bg-red-400",
        premiumCount: 318,
        standardDelayed: 4210,
        blocked: 1650,
      };
    default:
      return {
        label: "NORMAL OPERATIONS",
        threshold: "< 70%",
        bannerClass: "bg-muted border-border",
        textClass: "text-foreground",
        badgeClass: "bg-muted border border-border text-foreground",
        dot: "bg-green-400",
        premiumCount: 1240,
        standardDelayed: 0,
        blocked: 0,
      };
  }
}

function formatTimestamp(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  return new Date(ms).toLocaleTimeString("en-IN", { hour12: false });
}

export default function CrisisPlaybookPage() {
  const { actor, isFetching } = useActor(createActor);

  const [crisisLevel, setCrisisLevel] = useState<CrisisLevel>("normal");
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const [crisisStart, setCrisisStart] = useState<number>(Date.now());
  const [countdown, setCountdown] = useState(120);
  const [autoConfirmed, setAutoConfirmed] = useState(false);
  const [overrideResolved, setOverrideResolved] = useState(false);
  const [selectedReroute, setSelectedReroute] = useState("r1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [crisisLog, setCrisisLog] = useState<CrisisDecision[]>([]);
  const [localLog, setLocalLog] = useState<
    {
      timestamp: string;
      level: CrisisLevel;
      action: string;
      resolution: string;
      duration: string;
    }[]
  >([]);

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const levelCycleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch crisis log from backend
  useEffect(() => {
    if (!actor || isFetching) return;
    actor
      .getCrisisLog()
      .then(setCrisisLog)
      .catch(() => {});
  }, [actor, isFetching]);

  // Simulate level transitions every 30-60 seconds
  useEffect(() => {
    function scheduleNextTransition(fromLevel: CrisisLevel) {
      const delay = 30_000 + Math.random() * 30_000;
      levelCycleRef.current = setTimeout(() => {
        const nextLevels: CrisisLevel[] =
          fromLevel === "normal"
            ? ["yellow", "orange"]
            : fromLevel === "red"
              ? ["normal", "yellow"]
              : fromLevel === "orange"
                ? ["red", "yellow", "normal"]
                : ["orange", "normal"];
        const next = nextLevels[Math.floor(Math.random() * nextLevels.length)];
        setCrisisLevel(next);
        setCrisisStart(Date.now());
        setElapsedMinutes(0);
        setCountdown(120);
        setAutoConfirmed(false);
        setOverrideResolved(false);
        scheduleNextTransition(next);
      }, delay);
    }
    scheduleNextTransition("normal");
    return () => {
      if (levelCycleRef.current) clearTimeout(levelCycleRef.current);
    };
  }, []);

  // Elapsed minutes ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedMinutes(Math.floor((Date.now() - crisisStart) / 60_000));
    }, 5_000);
    return () => clearInterval(interval);
  }, [crisisStart]);

  // 120-second override countdown
  useEffect(() => {
    if (crisisLevel === "normal") {
      if (countdownRef.current) clearInterval(countdownRef.current);
      return;
    }
    setCountdown(120);
    setAutoConfirmed(false);
    setOverrideResolved(false);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current!);
          setAutoConfirmed(true);
          setOverrideResolved(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1_000);
    return () => {
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [crisisLevel]);

  function addLocalLog(level: CrisisLevel, action: string, reroute: string) {
    setLocalLog((prev) => [
      {
        timestamp: new Date().toLocaleTimeString("en-IN", { hour12: false }),
        level,
        action,
        resolution: reroute,
        duration: `${Math.floor((Date.now() - crisisStart) / 1_000)}s`,
      },
      ...prev.slice(0, 9),
    ]);
  }

  async function handleDecision(confirm: boolean) {
    if (overrideResolved || isSubmitting) return;
    setIsSubmitting(true);
    const reroute =
      SUGGESTED_REROUTES.find((r) => r.id === selectedReroute)?.label ?? "";
    try {
      if (actor) {
        await actor.submitCrisisDecision(
          confirm ? CrisisAction.confirm : CrisisAction.reject,
          reroute,
          confirm
            ? "Manager confirmed crisis reroute"
            : "Manager rejected crisis reroute",
          "Control Tower Manager",
        );
        // Refresh log
        actor
          .getCrisisLog()
          .then(setCrisisLog)
          .catch(() => {});
      }
      addLocalLog(crisisLevel, confirm ? "CONFIRMED" : "REJECTED", reroute);
      setOverrideResolved(true);
      if (countdownRef.current) clearInterval(countdownRef.current);
      toast.success(
        confirm
          ? "Reroute confirmed and dispatched"
          : "Reroute rejected — manual hold active",
      );
    } catch {
      toast.error("Failed to submit decision — retrying not available");
    } finally {
      setIsSubmitting(false);
    }
  }

  const cfg = getCrisisConfig(crisisLevel);
  const isActive = crisisLevel !== "normal";

  // Merged log: backend + local, last 10
  const mergedLog = [
    ...localLog.map((e) => ({
      timestamp: e.timestamp,
      level: e.level,
      action: e.action,
      resolution: e.resolution,
      duration: e.duration,
    })),
    ...crisisLog.map((d) => ({
      timestamp: formatTimestamp(d.timestamp),
      level: "yellow" as CrisisLevel,
      action: d.action === CrisisAction.confirm ? "CONFIRMED" : "REJECTED",
      resolution: d.reroute,
      duration: "—",
    })),
  ].slice(0, 10);

  return (
    <div className="p-5 space-y-5" data-ocid="crisis_playbook.page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={`w-3 h-3 rounded-full ${cfg.dot} ${isActive ? "animate-pulse" : ""}`}
          />
          <div>
            <h2 className="text-xl font-display font-bold text-foreground">
              Crisis Playbook
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Minute-by-minute crisis execution &amp; human-in-the-loop
              overrides
            </p>
          </div>
        </div>
        <Badge
          className={`font-mono text-xs px-3 py-1 ${cfg.badgeClass}`}
          data-ocid="crisis_playbook.level_badge"
        >
          {cfg.label}
        </Badge>
      </div>

      {/* Crisis Level Banner */}
      <div
        className={`rounded border-2 p-4 ${cfg.bannerClass} transition-smooth`}
        data-ocid="crisis_playbook.crisis_banner"
      >
        <div className="flex items-center justify-between">
          <div>
            <div
              className={`text-2xl font-display font-black tracking-wider ${cfg.textClass}`}
            >
              {cfg.label}
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              Capacity Threshold Triggered:{" "}
              <span className={`font-mono font-bold ${cfg.textClass}`}>
                {cfg.threshold}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground font-mono">
              ELAPSED
            </div>
            <div className="text-2xl font-mono font-bold text-foreground">
              {elapsedMinutes}m{" "}
              {Math.floor((Date.now() - crisisStart) / 1_000) % 60}s
            </div>
          </div>
        </div>
      </div>

      {/* Timeline + Override side-by-side */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Timeline */}
        <Card
          className="xl:col-span-3 bg-card border-border p-4"
          data-ocid="crisis_playbook.timeline_panel"
        >
          <h3 className="text-sm font-display font-semibold text-foreground mb-4 uppercase tracking-wider">
            Execution Timeline
          </h3>
          <div className="relative">
            {/* Vertical connector */}
            <div className="absolute left-5 top-5 bottom-5 w-px bg-border" />
            <div className="space-y-5">
              {TIMELINE_STEPS.map((step, i) => {
                const status = stepStatus(step, crisisLevel, elapsedMinutes);
                const isActive = status === "active";
                const isCompleted = status === "completed";
                return (
                  <div
                    key={step.minute}
                    className="relative flex items-start gap-4"
                    data-ocid={`crisis_playbook.timeline_step.${i + 1}`}
                  >
                    {/* Node */}
                    <div
                      className={`relative z-10 w-10 h-10 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-smooth
                        ${
                          isCompleted
                            ? "bg-green-900/40 border-green-500"
                            : isActive
                              ? "bg-primary/20 border-primary animate-pulse"
                              : "bg-muted border-border"
                        }`}
                    >
                      {isCompleted ? (
                        <svg
                          className="w-4 h-4 text-green-400"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                          aria-label="Completed"
                        >
                          <title>Completed</title>
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      ) : (
                        <span
                          className={`text-xs font-mono font-bold ${
                            isActive ? "text-primary" : "text-muted-foreground"
                          }`}
                        >
                          {step.minute}m
                        </span>
                      )}
                    </div>
                    {/* Content */}
                    <div
                      className={`flex-1 min-w-0 pt-1 ${isActive ? "opacity-100" : "opacity-70"}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-muted-foreground uppercase">
                          {step.label}
                        </span>
                        <span
                          className={`text-xs font-mono px-1.5 py-0.5 rounded uppercase tracking-wider
                          ${
                            isCompleted
                              ? "bg-green-900/30 text-green-400"
                              : isActive
                                ? "bg-primary/15 text-primary"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isCompleted
                            ? "COMPLETED"
                            : isActive
                              ? "ACTIVE"
                              : "PENDING"}
                        </span>
                      </div>
                      <p className="text-sm text-foreground mt-1 leading-snug">
                        {step.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Manager Override Panel */}
        <Card
          className="xl:col-span-2 bg-card border-border p-4 flex flex-col gap-4"
          data-ocid="crisis_playbook.override_panel"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-display font-semibold text-foreground uppercase tracking-wider">
              Manager Override
            </h3>
            {isActive && !overrideResolved && (
              <div
                className={`font-mono text-sm font-bold px-2 py-0.5 rounded border ${
                  countdown <= 30
                    ? "text-alert-red border-alert-red bg-alert-red"
                    : countdown <= 60
                      ? "text-alert-orange border-alert-orange bg-alert-orange"
                      : "text-alert-yellow border-alert-yellow bg-alert-yellow"
                }`}
                data-ocid="crisis_playbook.countdown_timer"
              >
                {Math.floor(countdown / 60)}:
                {String(countdown % 60).padStart(2, "0")}
              </div>
            )}
            {overrideResolved && autoConfirmed && (
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                AUTO-CONFIRMED
              </span>
            )}
          </div>

          {!isActive ? (
            <div
              className="flex-1 flex items-center justify-center text-center py-6"
              data-ocid="crisis_playbook.override_empty_state"
            >
              <div>
                <div className="text-3xl mb-2 opacity-30">🛡️</div>
                <p className="text-muted-foreground text-sm">
                  No active crisis
                </p>
                <p className="text-muted-foreground text-xs mt-1">
                  Override panel activates on Yellow+
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Countdown progress */}
              {!overrideResolved && (
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1 font-mono">
                    <span>Override window</span>
                    <span>{countdown}s remaining</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        countdown <= 30
                          ? "bg-alert-red"
                          : countdown <= 60
                            ? "bg-alert-orange"
                            : "bg-alert-yellow"
                      }`}
                      style={{ width: `${(countdown / 120) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Reroute options */}
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
                  Suggested Reroutes
                </p>
                {SUGGESTED_REROUTES.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() =>
                      !overrideResolved && setSelectedReroute(r.id)
                    }
                    disabled={overrideResolved}
                    className={`w-full text-left p-2.5 rounded border transition-smooth ${
                      selectedReroute === r.id
                        ? "border-primary bg-primary/10"
                        : "border-border bg-muted/30 hover:border-primary/40"
                    } disabled:opacity-60 disabled:cursor-not-allowed`}
                    data-ocid={`crisis_playbook.reroute_option.${SUGGESTED_REROUTES.indexOf(r) + 1}`}
                  >
                    <div className="text-xs font-mono text-foreground">
                      {r.label}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {r.impact}
                    </div>
                  </button>
                ))}
              </div>

              {/* Action buttons */}
              {!overrideResolved ? (
                <div className="grid grid-cols-2 gap-2 mt-auto">
                  <Button
                    size="sm"
                    onClick={() => handleDecision(true)}
                    disabled={isSubmitting}
                    className="bg-green-900/40 border border-green-600 text-green-400 hover:bg-green-900/60 font-mono text-xs font-bold"
                    data-ocid="crisis_playbook.confirm_button"
                  >
                    {isSubmitting ? "..." : "CONFIRM REROUTE"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDecision(false)}
                    disabled={isSubmitting}
                    className="border-alert-red text-alert-red hover:bg-alert-red font-mono text-xs font-bold"
                    data-ocid="crisis_playbook.cancel_button"
                  >
                    REJECT
                  </Button>
                </div>
              ) : (
                <div
                  className="mt-auto rounded border border-border bg-muted/30 p-3 text-center"
                  data-ocid="crisis_playbook.override_success_state"
                >
                  <p className="text-xs font-mono text-muted-foreground">
                    {autoConfirmed
                      ? "⏰ AUTO-CONFIRMED — override window elapsed"
                      : "✓ Decision submitted"}
                  </p>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Prioritization Status */}
      <div
        className="grid grid-cols-3 gap-3"
        data-ocid="crisis_playbook.prioritization_section"
      >
        <Card
          className="bg-card border-border p-4"
          data-ocid="crisis_playbook.premium_card"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Premium
            </span>
            <span className="w-2 h-2 rounded-full bg-green-400" />
          </div>
          <div className="text-2xl font-display font-black text-green-400">
            {cfg.premiumCount.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            shipments active
          </div>
          <div className="text-xs font-mono mt-2 text-green-400/60">
            HIGHEST PRIORITY
          </div>
        </Card>

        <Card
          className="bg-card border-border p-4"
          data-ocid="crisis_playbook.standard_delayed_card"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Standard
            </span>
            <span
              className={`w-2 h-2 rounded-full ${isActive ? "bg-yellow-400 animate-pulse" : "bg-muted-foreground"}`}
            />
          </div>
          <div
            className={`text-2xl font-display font-black ${cfg.standardDelayed > 0 ? "text-alert-yellow" : "text-foreground"}`}
          >
            {cfg.standardDelayed.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            shipments delayed
          </div>
          <div
            className={`text-xs font-mono mt-2 ${cfg.standardDelayed > 0 ? "text-alert-yellow/60" : "text-muted-foreground"}`}
          >
            {cfg.standardDelayed > 0 ? "QUEUED — DELAYED" : "NORMAL FLOW"}
          </div>
        </Card>

        <Card
          className="bg-card border-border p-4"
          data-ocid="crisis_playbook.blocked_card"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Blocked
            </span>
            <span
              className={`w-2 h-2 rounded-full ${cfg.blocked > 0 ? "bg-red-400 animate-pulse" : "bg-muted-foreground"}`}
            />
          </div>
          <div
            className={`text-2xl font-display font-black ${cfg.blocked > 0 ? "text-alert-red" : "text-foreground"}`}
          >
            {cfg.blocked.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            shipments blocked
          </div>
          <div
            className={`text-xs font-mono mt-2 ${cfg.blocked > 0 ? "text-alert-red/60" : "text-muted-foreground"}`}
          >
            {cfg.blocked > 0 ? "CIRCUIT BREAKER" : "NO BLOCKS"}
          </div>
        </Card>
      </div>

      {/* Crisis Event Log */}
      <Card
        className="bg-card border-border"
        data-ocid="crisis_playbook.event_log_panel"
      >
        <div className="px-4 py-3 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-display font-semibold text-foreground uppercase tracking-wider">
            Crisis Event Log
          </h3>
          <span className="text-xs font-mono text-muted-foreground">
            LAST 10 EVENTS
          </span>
        </div>
        {mergedLog.length === 0 ? (
          <div
            className="p-8 text-center text-muted-foreground text-sm"
            data-ocid="crisis_playbook.event_log_empty_state"
          >
            No crisis events recorded yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="text-left px-4 py-2 font-semibold uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="text-left px-4 py-2 font-semibold uppercase tracking-wider">
                    Level
                  </th>
                  <th className="text-left px-4 py-2 font-semibold uppercase tracking-wider">
                    Action
                  </th>
                  <th className="text-left px-4 py-2 font-semibold uppercase tracking-wider">
                    Resolution
                  </th>
                  <th className="text-right px-4 py-2 font-semibold uppercase tracking-wider">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody>
                {mergedLog.map((row, i) => (
                  <tr
                    key={`${row.timestamp}-${i}`}
                    className="border-b border-border/50 hover:bg-muted/20 transition-colors"
                    data-ocid={`crisis_playbook.log_row.${i + 1}`}
                  >
                    <td className="px-4 py-2 text-muted-foreground">
                      {row.timestamp}
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-xs font-bold uppercase
                          ${
                            row.level === "red"
                              ? "bg-alert-red text-alert-red"
                              : row.level === "orange"
                                ? "bg-alert-orange text-alert-orange"
                                : row.level === "yellow"
                                  ? "bg-alert-yellow text-alert-yellow"
                                  : "bg-muted text-muted-foreground"
                          }`}
                      >
                        {row.level}
                      </span>
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`font-bold ${
                          row.action === "CONFIRMED" ||
                          row.action === "AUTO-CONFIRMED"
                            ? "text-green-400"
                            : row.action === "REJECTED"
                              ? "text-alert-red"
                              : "text-foreground"
                        }`}
                      >
                        {row.action}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-foreground max-w-xs truncate">
                      {row.resolution}
                    </td>
                    <td className="px-4 py-2 text-right text-muted-foreground">
                      {row.duration}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

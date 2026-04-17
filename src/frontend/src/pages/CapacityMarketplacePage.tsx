import { useActor } from "@caffeineai/core-infrastructure";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  type Booking,
  type BookingConfirmation,
  Tier,
  createActor,
} from "../backend";

// ── Constants ────────────────────────────────────────────────────────────────

const HUBS = ["Mumbai", "Delhi", "Bangalore", "Chennai", "Hyderabad"];

interface TierConfig {
  key: Tier;
  label: string;
  basePrice: number;
  guarantee: string;
  badge?: string;
  accentColor: string;
}

const TIER_CONFIGS: TierConfig[] = [
  {
    key: Tier.Standard,
    label: "Standard",
    basePrice: 100,
    guarantee: "No guarantee",
    accentColor: "#64748b",
  },
  {
    key: Tier.Priority,
    label: "Priority",
    basePrice: 130,
    guarantee: "95% on-time",
    badge: "BEST VALUE",
    accentColor: "#06b6d4",
  },
  {
    key: Tier.PeakReserved,
    label: "Peak Reserved",
    basePrice: 160,
    guarantee: "99% on-time",
    accentColor: "#a78bfa",
  },
  {
    key: Tier.Surge,
    label: "Surge",
    basePrice: 200,
    guarantee: "99% on-time",
    badge: "PEAK",
    accentColor: "#f97316",
  },
];

type DemandLevel = "LOW" | "MEDIUM" | "HIGH";
const DEMAND_COLORS: Record<DemandLevel, string> = {
  LOW: "#22c55e",
  MEDIUM: "#f59e0b",
  HIGH: "#ef4444",
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function fluctuate(val: number, min: number, max: number, delta: number) {
  return Math.min(
    max,
    Math.max(min, Math.round(val + (Math.random() - 0.5) * 2 * delta)),
  );
}

function calcDynamicPrice(
  basePrice: number,
  fillPct: number,
  demandMultiplier: number,
) {
  return Math.round(basePrice * (1 + (fillPct / 100) * demandMultiplier));
}

function statusColor(status: string) {
  if (status === "Confirmed") return "#22c55e";
  if (status === "Pending") return "#f59e0b";
  if (status === "Delivered") return "#06b6d4";
  if (status === "Cancelled") return "#ef4444";
  return "#64748b";
}

function tierLabel(tier: Tier) {
  return TIER_CONFIGS.find((t) => t.key === tier)?.label ?? String(tier);
}

// ── Simulated market state ────────────────────────────────────────────────────

interface MarketState {
  fills: Record<Tier, number>;
  demandLevel: DemandLevel;
  demandMultiplier: number;
}

function initMarket(): MarketState {
  return {
    fills: {
      [Tier.Standard]: randomBetween(30, 70),
      [Tier.Priority]: randomBetween(50, 85),
      [Tier.PeakReserved]: randomBetween(60, 90),
      [Tier.Surge]: randomBetween(70, 95),
    },
    demandLevel: "HIGH",
    demandMultiplier: 1.4,
  };
}

function updateMarket(prev: MarketState): MarketState {
  const fills = {
    [Tier.Standard]: fluctuate(prev.fills[Tier.Standard], 20, 80, 6),
    [Tier.Priority]: fluctuate(prev.fills[Tier.Priority], 40, 90, 5),
    [Tier.PeakReserved]: fluctuate(prev.fills[Tier.PeakReserved], 50, 95, 4),
    [Tier.Surge]: fluctuate(prev.fills[Tier.Surge], 60, 98, 3),
  };
  const avgFill = Object.values(fills).reduce((a, b) => a + b, 0) / 4;
  const demandLevel: DemandLevel =
    avgFill > 72 ? "HIGH" : avgFill > 55 ? "MEDIUM" : "LOW";
  const demandMultiplier =
    demandLevel === "HIGH" ? 1.4 : demandLevel === "MEDIUM" ? 0.9 : 0.5;
  return { fills, demandLevel, demandMultiplier };
}

// ── Sub-components ────────────────────────────────────────────────────────────

function LiveBadge() {
  return (
    <span
      className="flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded border"
      style={{
        color: "#22c55e",
        borderColor: "rgba(34,197,94,0.4)",
        background: "rgba(34,197,94,0.1)",
      }}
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

function CapacityBar({ fill, color }: { fill: number; color: string }) {
  return (
    <div
      className="w-full h-1.5 rounded-full"
      style={{ background: "rgba(255,255,255,0.07)" }}
    >
      <div
        className="h-full rounded-full"
        style={{
          width: `${fill}%`,
          background: color,
          transition: "width 0.6s ease",
        }}
      />
    </div>
  );
}

function TierCard({
  config,
  fill,
  dynamicPrice,
  selected,
  onClick,
}: {
  config: TierConfig;
  fill: number;
  dynamicPrice: number;
  selected: boolean;
  onClick: () => void;
}) {
  const isUp = dynamicPrice > config.basePrice;
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded border text-left flex flex-col gap-3 p-4 transition-smooth focus:outline-none relative"
      style={{
        borderColor: selected ? config.accentColor : "var(--color-border)",
        background: selected ? `${config.accentColor}12` : "var(--color-card)",
        boxShadow: selected ? `0 0 18px ${config.accentColor}28` : undefined,
      }}
      data-ocid={`marketplace.tier_card.${config.key.toLowerCase()}`}
    >
      {/* Badge */}
      {config.badge && (
        <span
          className="absolute top-3 right-3 text-[10px] font-mono font-bold px-2 py-0.5 rounded"
          style={{
            background: `${config.accentColor}30`,
            color: config.accentColor,
            border: `1px solid ${config.accentColor}60`,
          }}
        >
          {config.badge}
        </span>
      )}

      <div>
        <p
          className="text-xs font-mono uppercase tracking-widest"
          style={{ color: config.accentColor }}
        >
          {config.label}
        </p>
        <div className="flex items-end gap-2 mt-1">
          <span
            className="text-2xl font-display font-bold"
            style={{ color: config.accentColor }}
          >
            ₹{dynamicPrice}
          </span>
          <span className="text-xs text-muted-foreground font-mono mb-0.5">
            /slot
          </span>
          {isUp && (
            <span
              className="text-[10px] font-mono font-bold mb-0.5"
              style={{ color: "#f97316" }}
            >
              ▲ SURGE
            </span>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {config.guarantee}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-muted-foreground">
            Capacity Fill
          </span>
          <span
            className="text-xs font-mono font-bold"
            style={{ color: config.accentColor }}
          >
            {fill}%
          </span>
        </div>
        <CapacityBar fill={fill} color={config.accentColor} />
      </div>
    </button>
  );
}

function DemandPanel({ market }: { market: MarketState }) {
  const color = DEMAND_COLORS[market.demandLevel];
  return (
    <div
      className="rounded border border-border bg-card p-4 flex flex-col gap-3 shadow-elevation"
      data-ocid="marketplace.demand_panel"
    >
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
        Dynamic Pricing Engine
      </p>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-xs text-muted-foreground font-mono">
            Demand Level
          </p>
          <p
            className="text-xl font-display font-bold mt-0.5"
            style={{ color }}
          >
            {market.demandLevel}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground font-mono">
            Price Multiplier
          </p>
          <p
            className="text-xl font-display font-bold mt-0.5"
            style={{ color }}
          >
            {market.demandMultiplier.toFixed(1)}x
          </p>
        </div>
      </div>
      <div className="border-t border-border pt-3 grid grid-cols-2 gap-2">
        {TIER_CONFIGS.map((tc) => (
          <div key={tc.key} className="flex items-center justify-between">
            <span className="text-xs font-mono text-muted-foreground truncate">
              {tc.label}
            </span>
            <span
              className="text-xs font-mono font-bold ml-1"
              style={{ color: tc.accentColor }}
            >
              {market.fills[tc.key]}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface ConfirmationModalProps {
  confirmation: BookingConfirmation;
  onClose: () => void;
}

function ConfirmationModal({ confirmation, onClose }: ConfirmationModalProps) {
  const tierCfg = TIER_CONFIGS.find((t) => t.key === confirmation.tier);
  const color = tierCfg?.accentColor ?? "#06b6d4";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)" }}
      data-ocid="marketplace.dialog"
    >
      <div className="w-full max-w-md rounded border border-border bg-card shadow-elevation p-6 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <p className="text-base font-display font-bold text-foreground">
                Booking Confirmed!
              </p>
              <p className="text-xs text-muted-foreground font-mono mt-0.5">
                Order successfully placed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-smooth text-lg leading-none px-2 py-1"
            data-ocid="marketplace.close_button"
            aria-label="Close confirmation"
          >
            ✕
          </button>
        </div>

        {/* Order details */}
        <div className="rounded border border-border bg-muted/30 p-4 flex flex-col gap-2.5">
          {[
            ["Order ID", confirmation.orderId],
            ["Hub", confirmation.hub],
            ["Tier", tierLabel(confirmation.tier)],
            ["Slots", String(confirmation.slots)],
            ["Price", `₹${Number(confirmation.price)}`],
            ["Delivery Window", confirmation.deliveryWindow],
            ["Status", confirmation.status],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between">
              <span className="text-xs font-mono text-muted-foreground">
                {label}
              </span>
              <span className="text-xs font-mono font-bold text-foreground">
                {value}
              </span>
            </div>
          ))}
        </div>

        <p className="text-sm text-center font-mono" style={{ color }}>
          🎉 Thank you! Your slot is reserved.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded font-display font-bold text-sm transition-smooth"
          style={{ background: color, color: "#0f172a" }}
          data-ocid="marketplace.confirm_button"
        >
          Done
        </button>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = statusColor(status);
  return (
    <span
      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded"
      style={{
        background: `${color}20`,
        color,
        border: `1px solid ${color}50`,
      }}
    >
      {status.toUpperCase()}
    </span>
  );
}

// ── Revenue Stats Strip ───────────────────────────────────────────────────────

function RevenueStrip({ bookings }: { bookings: Booking[] }) {
  const total = bookings.length;
  const premium = bookings.filter(
    (b) =>
      b.tier === Tier.Priority ||
      b.tier === Tier.PeakReserved ||
      b.tier === Tier.Surge,
  ).length;
  const premiumAdoption = total === 0 ? 0 : Math.round((premium / total) * 100);
  const surgeRevenue = bookings
    .filter((b) => b.tier === Tier.Surge)
    .reduce((sum, b) => sum + Number(b.price) * Number(b.quantity), 0);
  const totalRevenue = bookings.reduce(
    (sum, b) => sum + Number(b.price) * Number(b.quantity),
    0,
  );
  const insurancePool = Math.round(totalRevenue * 0.025);

  const stats = [
    {
      label: "Premium Adoption",
      value: `${premiumAdoption}%`,
      color: "#a78bfa",
      ocid: "marketplace.stat_adoption",
    },
    {
      label: "Daily Surge Revenue",
      value: `₹${surgeRevenue.toLocaleString("en-IN")}`,
      color: "#f97316",
      ocid: "marketplace.stat_surge_revenue",
    },
    {
      label: "Insurance Pool (2.5%)",
      value: `₹${insurancePool.toLocaleString("en-IN")}`,
      color: "#06b6d4",
      ocid: "marketplace.stat_insurance",
    },
    {
      label: "Total Bookings",
      value: String(total),
      color: "#22c55e",
      ocid: "marketplace.stat_total",
    },
  ];

  return (
    <div
      className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      data-ocid="marketplace.revenue_strip"
    >
      {stats.map((s) => (
        <div
          key={s.label}
          className="rounded border border-border bg-card p-4 flex flex-col gap-1 shadow-elevation"
          data-ocid={s.ocid}
        >
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest leading-snug">
            {s.label}
          </p>
          <p
            className="text-2xl font-display font-bold leading-none"
            style={{ color: s.color }}
          >
            {s.value}
          </p>
        </div>
      ))}
    </div>
  );
}

// ── Booking Form ─────────────────────────────────────────────────────────────

interface FormState {
  hub: string;
  tier: Tier;
  date: string;
  quantity: number;
  merchantName: string;
}

const today = new Date().toISOString().split("T")[0];

function BookingForm({
  market,
  onBooked,
}: {
  market: MarketState;
  onBooked: (c: BookingConfirmation) => void;
}) {
  const { actor, isFetching } = useActor(createActor);
  const queryClient = useQueryClient();

  const [form, setForm] = useState<FormState>({
    hub: "Mumbai",
    tier: Tier.Priority,
    date: today,
    quantity: 5,
    merchantName: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const tierCfg = TIER_CONFIGS.find((t) => t.key === form.tier)!;
  const dynamicPrice = calcDynamicPrice(
    tierCfg.basePrice,
    market.fills[form.tier],
    market.demandMultiplier,
  );
  const totalPrice = dynamicPrice * form.quantity;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!actor || isFetching) return;
    if (!form.merchantName.trim()) {
      setError("Merchant name is required.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const confirmation = await actor.bookSlot(
        form.hub,
        form.tier,
        BigInt(form.quantity),
        form.date,
        form.merchantName.trim(),
      );
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      onBooked(confirmation);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Booking failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    "w-full rounded border border-border bg-muted/30 px-3 py-2 text-sm text-foreground font-mono focus:outline-none focus:border-primary transition-smooth placeholder:text-muted-foreground";

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded border border-border bg-card shadow-elevation p-5 flex flex-col gap-4"
      data-ocid="marketplace.booking_form"
    >
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
        Book a Slot
      </p>

      {/* Hub + Merchant Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="form-hub"
            className="text-xs font-mono text-muted-foreground uppercase tracking-widest"
          >
            Hub
          </label>
          <select
            id="form-hub"
            className={inputCls}
            value={form.hub}
            onChange={(e) => setForm((p) => ({ ...p, hub: e.target.value }))}
            data-ocid="marketplace.hub.select"
          >
            {HUBS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="form-merchant"
            className="text-xs font-mono text-muted-foreground uppercase tracking-widest"
          >
            Merchant Name
          </label>
          <input
            id="form-merchant"
            type="text"
            className={inputCls}
            placeholder="e.g. Ravi Enterprises"
            value={form.merchantName}
            onChange={(e) =>
              setForm((p) => ({ ...p, merchantName: e.target.value }))
            }
            data-ocid="marketplace.merchant_name.input"
          />
        </div>
      </div>

      {/* Date + Quantity */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="form-date"
            className="text-xs font-mono text-muted-foreground uppercase tracking-widest"
          >
            Date
          </label>
          <input
            id="form-date"
            type="date"
            className={inputCls}
            min={today}
            value={form.date}
            onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
            data-ocid="marketplace.date.input"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="form-quantity"
            className="text-xs font-mono text-muted-foreground uppercase tracking-widest"
          >
            Quantity (1–50)
          </label>
          <input
            id="form-quantity"
            type="number"
            min={1}
            max={50}
            className={inputCls}
            value={form.quantity}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                quantity: Math.min(50, Math.max(1, Number(e.target.value))),
              }))
            }
            data-ocid="marketplace.quantity.input"
          />
        </div>
      </div>

      {/* Tier radio */}
      <div className="flex flex-col gap-1.5">
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
          Tier
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TIER_CONFIGS.map((tc) => {
            const dynPrice = calcDynamicPrice(
              tc.basePrice,
              market.fills[tc.key],
              market.demandMultiplier,
            );
            const isSelected = form.tier === tc.key;
            return (
              <label
                key={tc.key}
                className="flex flex-col gap-1 rounded border cursor-pointer p-2.5 transition-smooth"
                style={{
                  borderColor: isSelected
                    ? tc.accentColor
                    : "var(--color-border)",
                  background: isSelected
                    ? `${tc.accentColor}12`
                    : "var(--color-muted)",
                }}
                data-ocid={`marketplace.tier_radio.${tc.key.toLowerCase()}`}
              >
                <input
                  type="radio"
                  name="tier"
                  value={tc.key}
                  checked={isSelected}
                  onChange={() => setForm((p) => ({ ...p, tier: tc.key }))}
                  className="sr-only"
                />
                <span
                  className="text-xs font-mono font-bold"
                  style={{ color: tc.accentColor }}
                >
                  {tc.label}
                </span>
                <span className="text-sm font-display font-bold text-foreground">
                  ₹{dynPrice}
                </span>
                <span className="text-[10px] text-muted-foreground leading-snug">
                  {tc.guarantee}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Price summary */}
      <div
        className="rounded border px-4 py-3 flex items-center justify-between"
        style={{
          borderColor: tierCfg.accentColor,
          background: `${tierCfg.accentColor}0d`,
        }}
        data-ocid="marketplace.price_summary"
      >
        <span className="text-sm font-mono text-muted-foreground">
          Total for {form.quantity} slot{form.quantity !== 1 ? "s" : ""} at ₹
          {dynamicPrice}/slot
        </span>
        <span
          className="text-xl font-display font-bold"
          style={{ color: tierCfg.accentColor }}
        >
          ₹{totalPrice.toLocaleString("en-IN")}
        </span>
      </div>

      {error && (
        <p
          className="text-xs font-mono text-destructive"
          data-ocid="marketplace.form.error_state"
        >
          ⚠ {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || isFetching || !actor}
        className="w-full py-3 rounded font-display font-bold text-sm tracking-wide transition-smooth disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ background: tierCfg.accentColor, color: "#0f172a" }}
        data-ocid="marketplace.book_now.primary_button"
      >
        {submitting ? "Booking…" : isFetching ? "Connecting…" : "BOOK NOW"}
      </button>
    </form>
  );
}

// ── Bookings Table ────────────────────────────────────────────────────────────

function BookingsTable({
  bookings,
  loading,
}: { bookings: Booking[]; loading: boolean }) {
  const colCls = "px-3 py-2 text-xs font-mono whitespace-nowrap";
  const headCls = `${colCls} text-muted-foreground uppercase tracking-widest`;

  return (
    <div
      className="rounded border border-border bg-card shadow-elevation flex flex-col"
      data-ocid="marketplace.bookings_table"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
          My Bookings
        </p>
        {loading && (
          <span
            className="text-xs font-mono text-muted-foreground"
            data-ocid="marketplace.bookings.loading_state"
          >
            Loading…
          </span>
        )}
      </div>

      {!loading && bookings.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-3 py-12 text-center"
          data-ocid="marketplace.bookings.empty_state"
        >
          <span className="text-3xl">📦</span>
          <p className="text-sm font-mono text-muted-foreground">
            No bookings yet — reserve your first slot above
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                {[
                  "Order ID",
                  "Hub",
                  "Tier",
                  "Slots",
                  "Date",
                  "Merchant",
                  "Price",
                  "Status",
                  "Window",
                ].map((h) => (
                  <th key={h} className={headCls}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {bookings.map((b, i) => {
                const tierCfg = TIER_CONFIGS.find((t) => t.key === b.tier);
                const color = tierCfg?.accentColor ?? "#64748b";
                return (
                  <tr
                    key={b.orderId}
                    className="hover:bg-muted/20 transition-smooth"
                    data-ocid={`marketplace.booking.item.${i + 1}`}
                  >
                    <td className={colCls} style={{ color: "#06b6d4" }}>
                      {b.orderId.slice(0, 8)}…
                    </td>
                    <td className={colCls}>{b.hub}</td>
                    <td className={colCls} style={{ color }}>
                      {tierLabel(b.tier)}
                    </td>
                    <td className={`${colCls} text-right`}>
                      {String(b.quantity)}
                    </td>
                    <td className={colCls}>{b.date}</td>
                    <td
                      className={colCls}
                      style={{ maxWidth: 120 }}
                      title={b.merchantName}
                    >
                      <span
                        className="block truncate"
                        style={{ maxWidth: 110 }}
                      >
                        {b.merchantName}
                      </span>
                    </td>
                    <td
                      className={`${colCls} text-right font-bold text-foreground`}
                    >
                      ₹
                      {(Number(b.price) * Number(b.quantity)).toLocaleString(
                        "en-IN",
                      )}
                    </td>
                    <td className={colCls}>
                      <StatusBadge status={b.status} />
                    </td>
                    <td className={colCls}>{b.deliveryWindow}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CapacityMarketplacePage() {
  const { actor, isFetching } = useActor(createActor);
  const queryClient = useQueryClient();

  // Simulated market state
  const [market, setMarket] = useState<MarketState>(initMarket);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    tickRef.current = setInterval(() => setMarket(updateMarket), 3000);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, []);

  // Selected tier for tier cards
  const [selectedTier, setSelectedTier] = useState<Tier>(Tier.Priority);

  // Confirmation modal
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null,
  );

  // Backend bookings
  const { data: bookings = [], isLoading: bookingsLoading } = useQuery<
    Booking[]
  >({
    queryKey: ["bookings"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getBookings();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15000,
  });

  const dynPrices: Record<Tier, number> = {
    [Tier.Standard]: calcDynamicPrice(
      100,
      market.fills[Tier.Standard],
      market.demandMultiplier,
    ),
    [Tier.Priority]: calcDynamicPrice(
      130,
      market.fills[Tier.Priority],
      market.demandMultiplier,
    ),
    [Tier.PeakReserved]: calcDynamicPrice(
      160,
      market.fills[Tier.PeakReserved],
      market.demandMultiplier,
    ),
    [Tier.Surge]: calcDynamicPrice(
      200,
      market.fills[Tier.Surge],
      market.demandMultiplier,
    ),
  };

  return (
    <div className="flex flex-col gap-5 p-5" data-ocid="marketplace.page">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-xl font-display font-bold tracking-[0.08em] text-foreground uppercase">
              Capacity Marketplace
            </h1>
            <p className="text-xs font-mono text-muted-foreground mt-0.5">
              Dynamic tiered pricing · Merchant slot booking · Revenue
              intelligence
            </p>
          </div>
          <LiveBadge />
        </div>
      </div>

      {/* Revenue Stats */}
      <RevenueStrip bookings={bookings} />

      {/* Tier Cards Row */}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground px-0.5">
          Pricing Tiers — click to select
        </p>
        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          data-ocid="marketplace.tier_cards"
        >
          {TIER_CONFIGS.map((tc) => (
            <TierCard
              key={tc.key}
              config={tc}
              fill={market.fills[tc.key]}
              dynamicPrice={dynPrices[tc.key]}
              selected={selectedTier === tc.key}
              onClick={() => setSelectedTier(tc.key)}
            />
          ))}
        </div>
      </div>

      {/* Demand Panel + Booking Form */}
      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
        <DemandPanel market={market} />
        <BookingForm market={market} onBooked={setConfirmation} />
      </div>

      {/* Bookings Table */}
      <BookingsTable
        bookings={bookings}
        loading={bookingsLoading && !bookings.length}
      />

      {/* Confirmation Modal */}
      {confirmation && (
        <ConfirmationModal
          confirmation={confirmation}
          onClose={() => {
            setConfirmation(null);
            queryClient.invalidateQueries({ queryKey: ["bookings"] });
          }}
        />
      )}
    </div>
  );
}

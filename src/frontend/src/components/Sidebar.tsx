import { Link, useRouterState } from "@tanstack/react-router";

interface NavItem {
  label: string;
  icon: string;
  to: string;
  ocid: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Hub Status", icon: "📡", to: "/", ocid: "nav.hub_status" },
  { label: "Smart Routing", icon: "🔀", to: "/routing", ocid: "nav.routing" },
  { label: "Crisis Playbook", icon: "🚨", to: "/crisis", ocid: "nav.crisis" },
  {
    label: "Capacity Marketplace",
    icon: "📦",
    to: "/marketplace",
    ocid: "nav.marketplace",
  },
  { label: "SLA & Compensation", icon: "⚖️", to: "/sla", ocid: "nav.sla" },
  {
    label: "Throughput Monitor",
    icon: "⚡",
    to: "/throughput",
    ocid: "nav.throughput",
  },
];

export function Sidebar() {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;

  return (
    <aside
      className="flex flex-col h-full w-[220px] shrink-0 border-r border-border"
      style={{ background: "#1a1d2e" }}
    >
      {/* Logo */}
      <div className="px-5 pt-6 pb-5 border-b border-border">
        <div
          className="text-xl font-display font-bold tracking-widest"
          style={{ color: "#06b6d4" }}
        >
          CASCADE
        </div>
        <div className="text-[10px] font-mono tracking-[0.2em] text-muted-foreground mt-0.5 uppercase">
          Control Tower
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive =
            item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              data-ocid={item.ocid}
              className={[
                "flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-smooth border-l-4",
                isActive
                  ? "border-cyan-400 bg-cyan-400/10 text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-white/5",
              ].join(" ")}
            >
              <span className="text-base leading-none">{item.icon}</span>
              <span className="leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* System Status */}
      <div className="px-4 pb-5 pt-3 border-t border-border">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-mono font-semibold tracking-widest text-emerald-400 uppercase">
            System Online
          </span>
        </div>
      </div>
    </aside>
  );
}

import { useEffect, useState } from "react";
import { Sidebar } from "./Sidebar";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateStr = now.toLocaleDateString("en-IN", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const timeStr = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "#0f1117", color: "#e5e7eb" }}
    >
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Header */}
        <header
          className="flex items-center justify-between px-6 py-3 border-b border-border shrink-0"
          style={{ background: "#1a1d2e" }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-1 h-5 rounded-sm"
              style={{ background: "#06b6d4" }}
            />
            <h1 className="text-base font-display font-semibold tracking-wide text-foreground">
              Cascade Control Tower
            </h1>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
            <span>{dateStr}</span>
            <span
              className="px-2 py-0.5 rounded text-xs font-semibold"
              style={{ background: "#06b6d4", color: "#0f1117" }}
            >
              {timeStr}
            </span>
          </div>
        </header>

        {/* Main content */}
        <main
          className="flex-1 overflow-y-auto"
          style={{ background: "#0f1117" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

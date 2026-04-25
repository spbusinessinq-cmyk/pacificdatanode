import React, { ReactNode } from "react";

interface Props {
  id: string;
  title: string;
  subtitle?: string;
  badge?: number | string;
  open: boolean;
  onToggle: (id: string) => void;
  children: ReactNode;
  actions?: ReactNode;
}

export default function CollapsiblePanel({ id, title, subtitle, badge, open, onToggle, children, actions }: Props) {
  return (
    <div className="panel" style={{ margin: "0 24px 8px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          cursor: "pointer",
          userSelect: "none",
          borderBottom: open ? "1px solid #1e2535" : "none",
        }}
        onClick={() => onToggle(id)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 10, color: "#334155", fontWeight: 700, transition: "transform 0.15s", display: "inline-block", transform: open ? "rotate(90deg)" : "rotate(0deg)" }}>▶</span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: open ? "#e2e8f0" : "#475569" }}>{title}</span>
          {badge !== undefined && (
            <span style={{ fontSize: 9, padding: "1px 6px", background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.2)", color: "#93c5fd", borderRadius: 10, letterSpacing: "0.06em" }}>
              {badge}
            </span>
          )}
          {subtitle && (
            <span style={{ fontSize: 10, color: "#334155", letterSpacing: "0.04em" }}>{subtitle}</span>
          )}
        </div>
        {actions && (
          <div onClick={(e) => e.stopPropagation()}>
            {actions}
          </div>
        )}
      </div>
      {open && <div>{children}</div>}
    </div>
  );
}

import React, { useState } from "react";

export type SectionId =
  | "overview"
  | "visuals"
  | "signals"
  | "sources"
  | "protocols"
  | "briefs"
  | "runs"
  | "tools";

interface NavItem {
  id: SectionId;
  label: string;
  icon: string;
}

interface Props {
  active: SectionId;
  onSelect: (id: SectionId) => void;
  signalsBadge?: string;
  errorsBadge?: number;
}

const NAV: NavItem[] = [
  { id: "overview",   label: "Overview",   icon: "◈" },
  { id: "visuals",    label: "Visuals",    icon: "▦" },
  { id: "signals",    label: "Signals",    icon: "≡" },
  { id: "sources",    label: "Sources",    icon: "⬡" },
  { id: "protocols",  label: "Protocols",  icon: "⬢" },
  { id: "briefs",     label: "Briefs",     icon: "▤" },
  { id: "runs",       label: "Runs",       icon: "↺" },
  { id: "tools",      label: "Tools",      icon: "◇" },
];

function NavButton({ item, isActive, badge, onSelect }: {
  item: NavItem;
  isActive: boolean;
  badge?: string | number;
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  const bg = isActive
    ? "rgba(59,130,246,0.10)"
    : hovered
    ? "rgba(59,130,246,0.05)"
    : "transparent";

  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 14px 10px 10px",
        background: bg,
        borderTop: "none",
        borderRight: "none",
        borderBottom: "none",
        borderLeft: isActive ? "2px solid #3b82f6" : "2px solid transparent",
        cursor: "pointer",
        textAlign: "left",
        fontFamily: "inherit",
        transition: "background 0.12s",
        outline: "none",
      }}
    >
      <span style={{
        fontSize: 13,
        color: isActive ? "#3b82f6" : "#334155",
        flexShrink: 0,
        width: 16,
        textAlign: "center",
      }}>
        {item.icon}
      </span>
      <span style={{
        fontSize: 11,
        fontWeight: isActive ? 700 : 500,
        letterSpacing: "0.04em",
        color: isActive ? "#e2e8f0" : "#64748b",
        flex: 1,
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        minWidth: 0,
      }}>
        {item.label}
      </span>
      {badge !== undefined && (
        <span style={{
          fontSize: 8,
          fontWeight: 700,
          padding: "1px 5px",
          background: item.id === "sources" ? "rgba(239,68,68,0.15)" : "rgba(59,130,246,0.12)",
          color: item.id === "sources" ? "#ef4444" : "#3b82f6",
          borderRadius: 2,
          letterSpacing: "0.04em",
          flexShrink: 0,
        }}>
          {badge}
        </span>
      )}
    </button>
  );
}

export default function NavRail({ active, onSelect, signalsBadge, errorsBadge }: Props) {
  return (
    <nav style={{
      width: 180,
      flexShrink: 0,
      background: "#080a0f",
      borderRight: "1px solid #1a2030",
      display: "flex",
      flexDirection: "column",
      overflowY: "auto",
      overflowX: "hidden",
    }}>
      <div style={{ padding: "12px 12px 8px", borderBottom: "1px solid #1a2030" }}>
        <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#2d3748" }}>
          Navigation
        </div>
      </div>

      <div style={{ flex: 1, padding: "4px 0" }}>
        {NAV.map((item) => {
          const badge = item.id === "signals"
            ? signalsBadge
            : item.id === "sources" && errorsBadge && errorsBadge > 0
            ? errorsBadge
            : undefined;

          return (
            <NavButton
              key={item.id}
              item={item}
              isActive={active === item.id}
              badge={badge}
              onSelect={() => onSelect(item.id)}
            />
          );
        })}
      </div>

      <div style={{ padding: "10px 14px", borderTop: "1px solid #1a2030" }}>
        <div style={{ fontSize: 8, color: "#2d3748", letterSpacing: "0.08em", lineHeight: 1.6 }}>
          PACIFIC DATA NODE<br />
          Signal Collection Engine
        </div>
      </div>
    </nav>
  );
}

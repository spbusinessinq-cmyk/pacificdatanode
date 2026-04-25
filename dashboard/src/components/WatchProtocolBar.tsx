import React from "react";
import { PROTOCOLS } from "../constants/protocols";
import { Stats } from "../api";

interface Props {
  selected: string;
  onSelect: (id: string) => void;
  stats: Stats | null;
}

function protocolCount(protocolId: string, stats: Stats | null): number {
  if (!stats) return 0;
  if (protocolId === "all") return stats.totalSignals;
  const proto = PROTOCOLS.find((p) => p.id === protocolId);
  if (!proto || proto.categories.length === 0) return stats.totalSignals;
  return stats.categoryCounts
    .filter((c) => proto.categories.includes(c.category))
    .reduce((sum, c) => sum + c.n, 0);
}

export default function WatchProtocolBar({ selected, onSelect, stats }: Props) {
  return (
    <div style={{
      background: "#0a0c10",
      borderBottom: "1px solid #1e2535",
      overflowX: "auto",
    }}>
      <div style={{
        display: "flex",
        gap: 0,
        padding: "0 24px",
        minWidth: "max-content",
      }}>
        {PROTOCOLS.map((proto) => {
          const isActive = selected === proto.id;
          const count = protocolCount(proto.id, stats);
          return (
            <button
              key={proto.id}
              onClick={() => onSelect(proto.id)}
              title={proto.description}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
                padding: "10px 14px",
                background: "none",
                border: "none",
                borderBottom: isActive ? `2px solid ${proto.color}` : "2px solid transparent",
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s",
                minWidth: 80,
              }}
            >
              <span style={{
                fontSize: 14,
                color: isActive ? proto.color : "#334155",
                transition: "color 0.15s",
              }}>
                {proto.icon}
              </span>
              <span style={{
                fontSize: 9,
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: isActive ? proto.color : "#475569",
                transition: "color 0.15s",
                lineHeight: 1,
              }}>
                {proto.name.replace("watch", "").replace("Watch", "") || proto.name}
              </span>
              {count > 0 && (
                <span style={{
                  fontSize: 8,
                  color: isActive ? proto.color : "#334155",
                  letterSpacing: "0.04em",
                }}>
                  {count.toLocaleString()}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { API, CollectResult } from "../api";

interface Props {
  apiStatus: "ok" | "error" | "checking";
  lastRefreshed: string;
  onCollectDone: (result?: CollectResult) => void;
  onBriefOpen: () => void;
  activeSources?: number;
  lastInserted?: number;
  lastDuplicates?: number;
  posture?: "NORMAL" | "ELEVATED" | "HIGH";
}

const POSTURE_COLORS = {
  NORMAL: "#22c55e",
  ELEVATED: "#f59e0b",
  HIGH: "#ef4444",
};

export default function Header({ apiStatus, lastRefreshed, onCollectDone, onBriefOpen, activeSources, lastInserted, lastDuplicates, posture = "NORMAL" }: Props) {
  const [collecting, setCollecting] = useState(false);
  const [collectResult, setCollectResult] = useState<CollectResult | null>(null);
  const [collectError, setCollectError] = useState<string | null>(null);

  async function handleCollect() {
    setCollecting(true);
    setCollectResult(null);
    setCollectError(null);
    try {
      const res = await API.collectNow();
      setCollectResult(res);
      onCollectDone(res);
    } catch (err: unknown) {
      setCollectError((err as Error).message);
    } finally {
      setCollecting(false);
    }
  }

  const postureColor = POSTURE_COLORS[posture];

  return (
    <header style={{ background: "#0a0c10", borderBottom: "1px solid #1e2535", flexShrink: 0 }}>
      {/* Main command bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 24px", flexWrap: "wrap", gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#3b82f6", whiteSpace: "nowrap" }}>
              ◈ PACIFIC DATA NODE
            </span>
            <span style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "#334155", whiteSpace: "nowrap" }}>
              Signal Collection · Watch Protocols · Brief Builder
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {/* Posture */}
          <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 8px", background: `${postureColor}10`, border: `1px solid ${postureColor}30`, borderRadius: 2 }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: postureColor, display: "inline-block", boxShadow: `0 0 6px ${postureColor}80`, flexShrink: 0 }} />
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.12em", color: postureColor }}>
              {posture}
            </span>
          </div>

          {/* API status */}
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span className={`dot ${apiStatus === "ok" ? "dot-green" : apiStatus === "error" ? "dot-red" : "dot-gray"}`} />
            <span style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "#475569" }}>
              {apiStatus === "ok" ? "API Online" : apiStatus === "error" ? "API Offline" : "Checking"}
            </span>
          </div>

          {lastRefreshed && (
            <span style={{ fontSize: 9, color: "#334155", whiteSpace: "nowrap" }}>Updated {lastRefreshed}</span>
          )}

          <button className="btn btn-green" onClick={handleCollect} disabled={collecting} style={{ fontSize: 10 }}>
            {collecting ? "⟳ COLLECTING…" : "▶ COLLECT NOW"}
          </button>
          <button className="btn btn-primary" onClick={onBriefOpen} style={{ fontSize: 10 }}>
            ◈ GENERATE BRIEF
          </button>
        </div>
      </div>

      {/* Operator readout */}
      <div style={{ padding: "3px 24px 6px", fontSize: 9, color: "#475569", letterSpacing: "0.05em", borderTop: "1px solid rgba(30,37,53,0.5)", lineHeight: 1.4 }}>
        {activeSources !== undefined
          ? `${activeSources} active source${activeSources !== 1 ? "s" : ""} monitored.${lastInserted !== undefined ? ` Last run: ${lastInserted.toLocaleString()} new signal${lastInserted !== 1 ? "s" : ""} inserted` : ""}${lastDuplicates ? `, ${lastDuplicates.toLocaleString()} duplicate${lastDuplicates !== 1 ? "s" : ""} skipped` : ""}. Posture: `
          : "Signals deduplicated and scored. Current posture: "}
        <span style={{ color: postureColor, fontWeight: 700 }}>{posture}</span>.
      </div>

      {/* Collect result bar */}
      {collectResult && !collectError && (
        <div style={{ padding: "4px 24px 5px", fontSize: 10, background: "rgba(34,197,94,0.05)", borderTop: "1px solid rgba(34,197,94,0.1)", display: "flex", flexWrap: "wrap", gap: "4px 16px", alignItems: "center" }}>
          <span style={{ color: "#22c55e", fontWeight: 700, whiteSpace: "nowrap" }}>✓ Collection complete</span>
          <span style={{ color: "#475569", whiteSpace: "nowrap" }}>{collectResult.sourcesChecked} sources checked</span>
          <span style={{ color: "#475569", whiteSpace: "nowrap" }}>{collectResult.itemsFound.toLocaleString()} found</span>
          <span style={{ color: "#22c55e", whiteSpace: "nowrap" }}>{collectResult.itemsInserted.toLocaleString()} inserted</span>
          <span style={{ color: "#334155", whiteSpace: "nowrap" }}>{collectResult.duplicatesSkipped.toLocaleString()} duplicates skipped</span>
          {collectResult.maxTotalLimitHit && <span style={{ color: "#f59e0b", whiteSpace: "nowrap" }}>run limit reached</span>}
          {collectResult.errors.length > 0 && (
            <span style={{ color: "#f59e0b", whiteSpace: "nowrap" }}>
              {collectResult.errors.length} source{collectResult.errors.length !== 1 ? "s" : ""} need review
            </span>
          )}
        </div>
      )}
      {collectError && (
        <div style={{ padding: "4px 24px 5px", fontSize: 10, color: "#ef4444", background: "rgba(239,68,68,0.05)", borderTop: "1px solid rgba(239,68,68,0.1)", overflowWrap: "anywhere" }}>
          Collection error: {collectError}
        </div>
      )}
    </header>
  );
}

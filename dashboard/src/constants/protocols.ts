export interface WatchProtocol {
  id: string;
  name: string;
  description: string;
  categories: string[];
  color: string;
  icon: string;
}

export const PROTOCOLS: WatchProtocol[] = [
  {
    id: "all",
    name: "All Signals",
    description: "Monitor all collected signals across every source",
    categories: [],
    color: "#94a3b8",
    icon: "◈",
  },
  {
    id: "cyberwatch",
    name: "Cyberwatch",
    description: "Cyber threats, vulnerabilities, and security advisories",
    categories: ["Cybersecurity"],
    color: "#3b82f6",
    icon: "⬡",
  },
  {
    id: "govwatch",
    name: "Govwatch",
    description: "Government actions, policy, legislation, and regulation",
    categories: ["Government", "Policy"],
    color: "#8b5cf6",
    icon: "⬢",
  },
  {
    id: "techwatch",
    name: "Techwatch",
    description: "Technology developments, research, and industry news",
    categories: ["Technology"],
    color: "#06b6d4",
    icon: "◎",
  },
  {
    id: "orbitwatch",
    name: "Orbitwatch",
    description: "Science, space, and research developments",
    categories: ["Science"],
    color: "#22c55e",
    icon: "○",
  },
  {
    id: "conflictwatch",
    name: "Conflictwatch",
    description: "Defense, military, and conflict signals",
    categories: ["Defense"],
    color: "#ef4444",
    icon: "△",
  },
  {
    id: "marketwatch",
    name: "Marketwatch",
    description: "Economic indicators, financial news, and market signals",
    categories: ["Economy"],
    color: "#f59e0b",
    icon: "◇",
  },
  {
    id: "infrawatch",
    name: "Infrawatch",
    description: "Infrastructure, energy, and critical systems",
    categories: ["Infrastructure", "Energy"],
    color: "#f97316",
    icon: "◫",
  },
  {
    id: "justicewatch",
    name: "Justicewatch",
    description: "Justice, law enforcement, and regulatory actions",
    categories: ["Government"],
    color: "#ec4899",
    icon: "⊡",
  },
  {
    id: "fieldwatch",
    name: "Fieldwatch",
    description: "General news and world events from field sources",
    categories: ["General News", "World"],
    color: "#64748b",
    icon: "▣",
  },
];

export function getProtocol(id: string): WatchProtocol {
  return PROTOCOLS.find((p) => p.id === id) ?? PROTOCOLS[0];
}

export function protocolCategories(id: string): string[] {
  return getProtocol(id).categories;
}

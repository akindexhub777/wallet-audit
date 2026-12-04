"use client";

// GenLayer configuration for Studionet (hosted development environment)
// Chain ID 61999 — easiest for testing Intelligent Contracts

export const GENLAYER_CHAIN = {
  id: 61999,
  name: "GenLayer Studio",
  network: "studionet",
  nativeCurrency: {
    name: "GEN",
    symbol: "GEN",
    decimals: 18,
  },
  rpcUrls: {
    default: { http: ["https://studio.genlayer.com/api"] },
    public: { http: ["https://studio.genlayer.com/api"] },
  },
  blockExplorers: {
    default: {
      name: "GenLayer Studio Explorer",
      url: "https://explorer-studio.genlayer.com",
    },
  },
} as const;

// Deployed WalletAudit Intelligent Contract on GenLayer Studio (v0.2 fixed)
export const CONTRACT_ADDRESS =
  (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS as `0x${string}`) ||
  ("0x6eF055757584F04de4C75612B386cEa14BB702D9" as `0x${string}`);

export type TxSummary = {
  hash: string;
  from: string;
  to: string | null;
  value: string;
  timestamp?: number;
  method?: string;
  description?: string;
};

export type AuditVerdict = "compliant" | "borderline" | "violation";

export type AuditedTx = {
  hash: string;
  description: string;
  verdict: AuditVerdict;
  reason: string;
};

export type AuditReport = {
  wallet: string;
  mandate_summary: string;
  overall_score: number;
  summary: string;
  transactions: AuditedTx[];
  recommendations: string[];
};

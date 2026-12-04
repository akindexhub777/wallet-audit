"use client";

import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import { CONTRACT_ADDRESS } from "./genlayer";
import type { AuditReport, AuditedTx, AuditVerdict, TxSummary } from "./genlayer";

const MAX_TX_JSON = 12000; // must match the limit in WalletAudit.py

type OnChainReport = {
  id: number;
  wallet: string;
  submitter: string;
  mandate: string;
  score: number;
  counts: { compliant: number; borderline: number; violation: number };
  summary: string;
  transactions: { hash: string; verdict: AuditVerdict; reason: string }[];
};

// Keep only the fields the validators need, and trim until it fits the contract limit.
function buildPayload(transactions: TxSummary[]): { json: string; used: TxSummary[] } {
  let used = [...transactions];
  while (used.length > 0) {
    const json = JSON.stringify(
      used.map((t) => ({
        hash: t.hash,
        from: t.from,
        to: t.to,
        value_eth: t.value,
        method: t.method,
        description: t.description,
        timestamp: t.timestamp,
      }))
    );
    if (json.length <= MAX_TX_JSON) return { json, used };
    used = used.slice(0, -1);
  }
  throw new Error("Transactions data is too large to audit.");
}

export async function runOnChainAudit(params: {
  account: string;
  wallet: string;
  mandate: string;
  transactions: TxSummary[];
  onStep?: (step: "signing" | "judging") => void;
}): Promise<AuditReport> {
  const { account, wallet, mandate, transactions, onStep } = params;
  const { json, used } = buildPayload(transactions);

  // Passing the connected address makes genlayer-js sign through MetaMask.
  const client = createClient({
    chain: studionet,
    account: account as `0x${string}`,
  });

  onStep?.("signing");
  const txHash = await client.writeContract({
    address: CONTRACT_ADDRESS,
    functionName: "submit_audit",
    args: [wallet, mandate, json],
    value: BigInt(0),
  });

  onStep?.("judging");
  await client.waitForTransactionReceipt({
    hash: txHash,
    status: TransactionStatus.ACCEPTED,
    retries: 120,
    interval: 5000,
  });

  const raw = await client.readContract({
    address: CONTRACT_ADDRESS,
    functionName: "get_latest_audit_by_sender",
    args: [account],
  });

  const parsed: OnChainReport = typeof raw === "string" ? JSON.parse(raw) : (raw as any);
  if (!parsed || !parsed.transactions) {
    throw new Error("The contract returned no audit. The validators may not have reached consensus.");
  }

  const descByHash = new Map(used.map((t) => [t.hash, t.description || ""]));
  const audited: AuditedTx[] = parsed.transactions.map((t) => ({
    hash: t.hash,
    description: descByHash.get(t.hash) || "",
    verdict: t.verdict,
    reason: t.reason,
  }));

  const recommendations: string[] = [];
  if (parsed.counts.violation > 0) {
    recommendations.push(
      "Investigate the violating transactions and consider restricting this wallet's permissions."
    );
  }
  if (parsed.counts.borderline > 0) {
    recommendations.push(
      "Clarify the mandate for grey-area cases (e.g. list exact allowed contract addresses)."
    );
  }
  recommendations.push("Re-run the audit after any significant new activity.");

  return {
    wallet,
    mandate_summary: mandate.slice(0, 120) + (mandate.length > 120 ? "…" : ""),
    overall_score: parsed.score,
    summary: parsed.summary,
    transactions: audited,
    recommendations,
  };
}

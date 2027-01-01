"use client";

import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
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
        to: t.to,
        value_eth: t.value,
        description: t.description,
      }))
    );
    if (json.length <= MAX_TX_JSON) return { json, used };
    used = used.slice(0, -1);
  }
  throw new Error("Transactions data is too large to audit.");
}

// The hosted GenLayer Studio sometimes answers "Server busy: all execution slots occupied".
// That is temporary, so read-only calls are retried a few times before giving up.
const BUSY_PATTERN = /server busy|execution slots|llm_execution_error|timed out|timeout|fetch failed|network error/i;

async function withRetry<T>(
  fn: () => Promise<T>,
  tries = 6,
  pattern: RegExp = BUSY_PATTERN
): Promise<T> {
  let lastError: any;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e: any) {
      lastError = e;
      if (!pattern.test(String(e?.message || e))) throw e;
      await new Promise((resolve) => setTimeout(resolve, 4000 * (i + 1)));
    }
  }
  if (pattern.test(String(lastError?.message || lastError))) {
    throw new Error(
      "GenLayer Studio is overloaded right now (no free execution slot, or the AI model did not answer). Please retry in a minute."
    );
  }
  throw lastError;
}

// GenLayer Studio now requires every transaction to carry fees (genlayer-js >= 2).
// The fee deposit is taken from the sender balance, so a test account is topped up first.
async function estimateFees(client: any, args: string[]): Promise<any | undefined> {
  if (typeof client.estimateTransactionFeesForWrite !== "function") return undefined;
  const est = await withRetry(() =>
    client.estimateTransactionFeesForWrite({
      address: CONTRACT_ADDRESS,
      functionName: "submit_audit",
      args,
    })
  );
  const fees: any = { distribution: est.distribution, feeValue: est.feeValue };
  if (est.messageAllocations) fees.messageAllocations = est.messageAllocations;
  return fees;
}

async function topUp(account: string, needed: bigint): Promise<void> {
  try {
    await fetch("/api/fund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: account, needed: needed.toString() }),
    });
  } catch {
    // best effort: if funding fails, the transaction itself will report the problem
  }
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
  const args = [wallet, mandate, json];

  // Passing the connected address makes genlayer-js sign through MetaMask.
  const client: any = createClient({
    chain: studionet,
    account: account as any,
  });

  // Remember the id of the previous audit of this account, to prove the new one is fresh.
  let prevId = -1;
  try {
    const prevRaw = await withRetry(() =>
      client.readContract({
        address: CONTRACT_ADDRESS,
        functionName: "get_latest_audit_by_sender",
        args: [account],
      })
    );
    const prev: any = typeof prevRaw === "string" ? JSON.parse(prevRaw) : prevRaw;
    if (prev && typeof prev.id === "number") prevId = prev.id;
  } catch (e: any) {
    // no previous audit, unless Studio was busy (then stop: the freshness check needs this value)
    if (/busy|overloaded/i.test(String(e?.message || e))) throw e;
  }

  const fees = await estimateFees(client, args);
  if (fees && fees.feeValue) {
    await topUp(account, BigInt(fees.feeValue));
  }

  onStep?.("signing");
  const txHash = await withRetry(
    () =>
      client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: "submit_audit",
        args,
        value: BigInt(0),
        ...(fees ? { fees } : {}),
      }),
    4,
    /server busy|execution slots/i
  );

  onStep?.("judging");
  const receipt = await withRetry(() =>
    client.waitForTransactionReceipt({
      hash: txHash,
      waitUntil: "decided",
      retries: 120,
    })
  );
  if (receipt?.txExecutionResultName === "FINISHED_WITH_ERROR") {
    throw new Error("The contract rejected this audit. Check the address and the mandate, then retry.");
  }

  let parsed: OnChainReport | null = null;
  for (let attempt = 0; attempt < 8; attempt++) {
    const raw = await withRetry(() =>
      client.readContract({
        address: CONTRACT_ADDRESS,
        functionName: "get_latest_audit_by_sender",
        args: [account],
      })
    );
    const candidate: any = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (candidate && candidate.transactions && typeof candidate.id === "number" && candidate.id > prevId) {
      parsed = candidate as OnChainReport;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
  if (!parsed) {
    throw new Error(
      "The new audit was not recorded on-chain. The validators may not have reached consensus. Please retry."
    );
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
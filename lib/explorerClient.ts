"use client";

import type { TxSummary } from "./genlayer";

// Public Blockscout API for Ethereum mainnet.
// The call is made from the visitor's browser first: explorers often block
// requests that come from cloud servers (403), but accept normal browsers.
const BLOCKSCOUT = "https://eth.blockscout.com";
const MAX_TX = 15;

function short(addr: string): string {
  return addr ? addr.slice(0, 8) + "…" + addr.slice(-4) : "unknown";
}

function mapTransactions(address: string, items: any[]): TxSummary[] {
  const me = address.toLowerCase();
  return items.slice(0, MAX_TX).map((tx) => {
    const from = String(tx.from?.hash ?? "").toLowerCase();
    const outgoing = from === me;
    const counterparty = outgoing ? tx.to : tx.from;
    const label =
      counterparty?.name ||
      counterparty?.ens_domain_name ||
      (counterparty?.hash ? short(String(counterparty.hash)) : "contract creation");

    let valueEth = 0;
    try {
      valueEth = Number(BigInt(tx.value ?? "0")) / 1e18;
    } catch {
      valueEth = 0;
    }

    const method = tx.method ? String(tx.method) : undefined;
    const failed = tx.status === "error" ? " [failed]" : "";
    const description =
      valueEth.toFixed(4) +
      " ETH " +
      (outgoing ? "sent to" : "received from") +
      " " +
      label +
      (method ? " (" + method + ")" : "") +
      failed;

    return {
      hash: String(tx.hash),
      from: String(tx.from?.hash ?? ""),
      to: tx.to?.hash ? String(tx.to.hash) : null,
      value: valueEth.toFixed(6),
      timestamp: tx.timestamp ? Math.floor(Date.parse(tx.timestamp) / 1000) : undefined,
      method,
      description,
    };
  });
}

const NO_TX = "No transactions found for this address on Ethereum mainnet.";

export async function fetchTransactions(address: string): Promise<TxSummary[]> {
  // 1) Direct call from the browser
  try {
    const res = await fetch(BLOCKSCOUT + "/api/v2/addresses/" + address.toLowerCase() + "/transactions", {
      headers: { accept: "application/json" },
    });
    if (res.status === 404) {
      throw new Error(NO_TX);
    }
    if (res.ok) {
      const data = await res.json();
      const txs = mapTransactions(address, data.items ?? []);
      if (txs.length === 0) throw new Error(NO_TX);
      return txs;
    }
  } catch (e: any) {
    if (e?.message === NO_TX) throw e;
    // network or CORS problem: fall back to the server route below
  }

  // 2) Fallback: the server route
  const res = await fetch("/api/txs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to fetch transactions");
  }
  const data = (await res.json()) as { transactions: TxSummary[] };
  return data.transactions;
}

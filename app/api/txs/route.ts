import { NextRequest, NextResponse } from "next/server";
import type { TxSummary } from "@/lib/genlayer";

// Public Blockscout API for Ethereum mainnet (no API key needed).
const BLOCKSCOUT = process.env.BLOCKSCOUT_URL || "https://eth.blockscout.com";
const MAX_TX = 15;

function short(addr: string) {
  return addr ? `${addr.slice(0, 8)}…${addr.slice(-4)}` : "unknown";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = String(body.address || "").toLowerCase();

    if (!/^0x[a-f0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    }

    const res = await fetch(`${BLOCKSCOUT}/api/v2/addresses/${address}/transactions`, {
      headers: { accept: "application/json" },
      cache: "no-store",
    });

    if (res.status === 404) {
      return NextResponse.json(
        { error: "No transactions found for this address on Ethereum mainnet." },
        { status: 404 }
      );
    }
    if (res.status === 429) {
      return NextResponse.json(
        { error: "Explorer rate limit reached. Please retry in a few seconds." },
        { status: 429 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: `Explorer error (${res.status}). Please retry.` },
        { status: 502 }
      );
    }

    const data = await res.json();
    const items: any[] = (data.items ?? []).slice(0, MAX_TX);

    const transactions: TxSummary[] = items.map((tx) => {
      const from = String(tx.from?.hash ?? "").toLowerCase();
      const outgoing = from === address;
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
        `${valueEth.toFixed(4)} ETH ${outgoing ? "sent to" : "received from"} ${label}` +
        (method ? ` (${method})` : "") +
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

    if (transactions.length === 0) {
      return NextResponse.json(
        { error: "No transactions found for this address on Ethereum mainnet." },
        { status: 404 }
      );
    }

    return NextResponse.json({ transactions, source: "blockscout" });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: err?.message || "Failed to fetch transactions" },
      { status: 500 }
    );
  }
}

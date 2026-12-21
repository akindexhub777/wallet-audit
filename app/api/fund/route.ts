import { NextRequest, NextResponse } from "next/server";
import type { TxSummary } from "@/lib/genlayer";

// Public Blockscout API for Ethereum mainnet.
// Optional: set BLOCKSCOUT_API_KEY in Vercel to get higher limits.
const BLOCKSCOUT = process.env.BLOCKSCOUT_URL || "https://eth.blockscout.com";
const API_KEY = process.env.BLOCKSCOUT_API_KEY || "";
const MAX_TX = 15;
const MAX_ATTEMPTS = 3;

function short(addr: string) {
  return addr ? addr.slice(0, 8) + "…" + addr.slice(-4) : "unknown";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Calls the explorer and retries a few times when it answers 403 / 429 / 5xx.
async function fetchFromExplorer(address: string): Promise<Response> {
  let url = BLOCKSCOUT + "/api/v2/addresses/" + address + "/transactions";
  if (API_KEY) {
    url += "?apikey=" + encodeURIComponent(API_KEY);
  }

  let last: Response | null = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const res = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent": "WalletAudit/1.0 (+https://wallet-audit-rho.vercel.app)",
      },
      next: { revalidate: 300 }, // cache each address for 5 minutes
    });
    last = res;
    const retryable = res.status === 403 || res.status === 429 || res.status >= 500;
    if (!retryable) return res;
    if (attempt < MAX_ATTEMPTS) {
      await sleep(800 * attempt);
    }
  }
  return last as Response;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = String(body.address || "").toLowerCase();

    if (!/^0x[a-f0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    }

    const res = await fetchFromExplorer(address);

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
    if (res.status === 403) {
      return NextResponse.json(
        {
          error:
            "The explorer refused the request (403). Please retry in a minute. If it keeps happening, add a BLOCKSCOUT_API_KEY in the server settings.",
        },
        { status: 502 }
      );
    }
    if (!res.ok) {
      return NextResponse.json(
        { error: "Explorer error (" + res.status + "). Please retry." },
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

import { NextRequest, NextResponse } from "next/server";
import { studionet } from "genlayer-js/chains";

// Testnet helper: GenLayer Studio requires a fee deposit on every transaction.
// This route tops up the connected account on Studio (simulated funds, no real money).

const RPC_URL: string = (studionet as any).rpcUrls.default.http[0];

async function rpc(method: string, params: any[]): Promise<any> {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    cache: "no-store",
  });
  const json = await res.json();
  if (json.error) {
    throw new Error(String(json.error.message || "RPC error"));
  }
  return json.result;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = String(body.address || "");
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    }

    let needed = BigInt(0);
    try {
      needed = BigInt(String(body.needed || "0"));
    } catch {
      return NextResponse.json({ error: "Invalid amount" }, { status: 400 });
    }
    if (needed <= BigInt(0)) {
      return NextResponse.json({ funded: false, reason: "nothing needed" });
    }

    // Already enough balance? Then do nothing.
    try {
      const hex = await rpc("eth_getBalance", [address, "latest"]);
      if (BigInt(hex) >= needed * BigInt(3)) {
        return NextResponse.json({ funded: false, reason: "balance ok" });
      }
    } catch {
      // ignore and try to fund anyway
    }

    const amount = needed * BigInt(100);
    const attempts: any[] = [Number(amount), "0x" + amount.toString(16)];
    let lastError = "";
    for (const param of attempts) {
      try {
        await rpc("sim_fundAccount", [address, param]);
        return NextResponse.json({ funded: true });
      } catch (e: any) {
        lastError = String(e?.message || e).slice(0, 160);
      }
    }
    return NextResponse.json({ funded: false, error: lastError }, { status: 502 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Funding failed" }, { status: 500 });
  }
}

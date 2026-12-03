import { NextRequest, NextResponse } from "next/server";
import type { TxSummary } from "@/lib/genlayer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const address = (body.address as string)?.toLowerCase();

    if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
      return NextResponse.json({ error: "Invalid address" }, { status: 400 });
    }

    const transactions: TxSummary[] = [];

    try {
      const rpcUrl = process.env.ETH_RPC_URL || "https://ethereum.publicnode.com";
      const blockRes = await fetch(rpcUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
      });
      const blockData = await blockRes.json();
      const latestBlock = parseInt(blockData.result, 16);

      for (let i = 0; i < 8 && transactions.length < 12; i++) {
        const blockNum = latestBlock - i * 3;
        const res = await fetch(rpcUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "eth_getBlockByNumber",
            params: [`0x${blockNum.toString(16)}`, true],
          }),
        });
        const data = await res.json();
        const block = data.result;
        if (!block?.transactions) continue;

        for (const tx of block.transactions) {
          const from = (tx.from || "").toLowerCase();
          const to = (tx.to || "").toLowerCase();
          if (from === address || to === address) {
            const valueWei = BigInt(tx.value || "0x0");
            const valueEth = Number(valueWei) / 1e18;
            transactions.push({
              hash: tx.hash,
              from: tx.from,
              to: tx.to,
              value: valueEth.toFixed(6),
              timestamp: parseInt(block.timestamp, 16),
              method: tx.input && tx.input !== "0x" ? "contract_call" : "transfer",
              description:
                valueEth > 0
                  ? `${valueEth.toFixed(4)} ETH ${from === address ? "sent to" : "received from"} ${(from === address ? to : from).slice(0, 10)}…`
                  : `Contract interaction with ${(tx.to || "unknown").slice(0, 10)}…`,
            });
          }
          if (transactions.length >= 12) break;
        }
      }
    } catch (e) {
      console.warn("RPC fetch failed, using fallback", e);
    }

    if (transactions.length === 0) {
      const demo: TxSummary[] = [
        {
          hash: "0xdemo01a1b2c3d4e5f6789012345678901234567890abcdef1234567890ab",
          from: address,
          to: "0x7a250d5630b4cf539739df2c5dacb4c659f2488d",
          value: "1.250000",
          method: "contract_call",
          description: "1.25 ETH → Uniswap V2 Router (swap)",
        },
        {
          hash: "0xdemo02b2c3d4e5f6789012345678901234567890abcdef1234567890abcd",
          from: address,
          to: "0x87870bca3f3fd6335c3f4ce8392d69350b4fa4e2",
          value: "0.500000",
          method: "contract_call",
          description: "0.5 ETH → Aave V3 Pool (supply)",
        },
        {
          hash: "0xdemo03c3d4e5f6789012345678901234567890abcdef1234567890abcdef",
          from: address,
          to: "0x1111111111111111111111111111111111111111",
          value: "2.000000",
          method: "transfer",
          description: "2.0 ETH transfer to unknown EOA 0x1111…1111",
        },
        {
          hash: "0xdemo04d4e5f6789012345678901234567890abcdef1234567890abcdef12",
          from: "0xd8da6bf26964af9d7eed9e03e53415d37aa96045",
          to: address,
          value: "0.100000",
          method: "transfer",
          description: "0.1 ETH received from vitalik.eth",
        },
        {
          hash: "0xdemo05e5f6789012345678901234567890abcdef1234567890abcdef1234",
          from: address,
          to: "0xbc4ca0eda7647a8ab7c2061c2e118a18a936f13d",
          value: "0.080000",
          method: "contract_call",
          description: "0.08 ETH → Bored Ape Yacht Club (mint/transfer)",
        },
      ];
      return NextResponse.json({
        transactions: demo,
        source: "demo_fallback",
        note: "No recent txs found on public RPC — showing realistic demo set.",
      });
    }

    return NextResponse.json({ transactions, source: "ethereum_rpc" });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || "Failed to fetch transactions" }, { status: 500 });
  }
}

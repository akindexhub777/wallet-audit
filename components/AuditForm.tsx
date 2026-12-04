"use client";

import { useState } from "react";
import { useWallet } from "./WalletProvider";
import { Search, Loader2 } from "lucide-react";
import type { AuditReport, TxSummary } from "@/lib/genlayer";
import { runOnChainAudit } from "@/lib/auditClient";

type Props = { onReport: (report: AuditReport, txs: TxSummary[]) => void };

const EXAMPLE_MANDATES = [
  "Only interact with Uniswap and Aave. No transfers to unknown EOAs over 0.5 ETH. No NFT mints.",
  "This is a treasury wallet: only send funds to the multisig or approved DeFi protocols. Max single transfer 10 ETH.",
  "Personal wallet for daily use. Avoid high-risk protocols, memecoins, and bridges. Prefer ETH and major stablecoins.",
];

type Step = "idle" | "fetching" | "signing" | "judging";

const STEP_LABEL: Record<Step, string> = {
  idle: "",
  fetching: "Fetching real transactions…",
  signing: "Confirm the transaction in MetaMask…",
  judging: "GenLayer validators judging (this can take a minute or two)…",
};

export function AuditForm({ onReport }: Props) {
  const { isConnected, account, isCorrectNetwork, ensureNetwork, connect } = useWallet();
  const [walletAddress, setWalletAddress] = useState("");
  const [mandate, setMandate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("idle");

  const useMyWallet = () => {
    if (account) setWalletAddress(account);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isConnected || !account) {
      await connect();
      return;
    }
    if (!walletAddress || mandate.trim().length < 10) {
      setError("Please provide a wallet address and a mandate of at least 10 characters.");
      return;
    }
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      setError("Invalid EVM address format.");
      return;
    }

    setLoading(true);
    setStep("fetching");
    try {
      if (!isCorrectNetwork) {
        await ensureNetwork();
      }

      const txsRes = await fetch("/api/txs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: walletAddress }),
      });
      if (!txsRes.ok) {
        const data = await txsRes.json().catch(() => ({}));
        throw new Error(data.error || "Failed to fetch transactions");
      }
      const { transactions } = (await txsRes.json()) as { transactions: TxSummary[] };

      const report = await runOnChainAudit({
        account,
        wallet: walletAddress,
        mandate: mandate.trim(),
        transactions,
        onStep: (s) => setStep(s),
      });

      onReport(report, transactions);
    } catch (err: any) {
      const msg = String(err?.message || "Something went wrong");
      setError(/user rejected|denied/i.test(msg) ? "Transaction rejected in MetaMask." : msg);
    } finally {
      setLoading(false);
      setStep("idle");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="mb-1.5 block text-sm font-medium text-zinc-300">Wallet to audit</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="0x…"
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900/80 px-4 py-2.5 font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
          {isConnected && (
            <button
              type="button"
              onClick={useMyWallet}
              className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-700 transition whitespace-nowrap"
            >
              Use mine
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-medium text-zinc-300">
          Mandate <span className="font-normal text-zinc-500">(natural language rules)</span>
        </label>
        <textarea
          value={mandate}
          onChange={(e) => setMandate(e.target.value)}
          rows={4}
          placeholder="Describe the rules this wallet must follow…"
          className="w-full rounded-lg border border-zinc-700 bg-zinc-900/80 px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 resize-none"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {EXAMPLE_MANDATES.map((ex, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setMandate(ex)}
              className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs text-zinc-400 hover:border-zinc-500 hover:text-zinc-300 transition"
            >
              Example {i + 1}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || (isConnected && (!walletAddress || mandate.trim().length < 10))}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-900/30 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {STEP_LABEL[step]}
          </>
        ) : !isConnected ? (
          <>Connect wallet to audit</>
        ) : (
          <>
            <Search className="h-4 w-4" />
            Run Audit
          </>
        )}
      </button>

      <p className="text-center text-xs text-zinc-500">
        Real on-chain data · Subjective judgment by GenLayer Intelligent Contract
      </p>
    </form>
  );
}

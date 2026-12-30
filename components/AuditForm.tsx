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
  fetching: "Fetching real transactions\u2026",
  signing: "Confirm the transaction in MetaMask\u2026",
  judging: "GenLayer validators judging (this can take a minute or two)\u2026",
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
        <label className="mb-2 block text-[11px] font-medium tracking-[0.12em] uppercase text-frontier-muted">
          Wallet to audit
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="0x\u2026"
            className="input-frontier flex-1 px-4 py-3 font-mono text-sm"
          />
          {isConnected && (
            <button
              type="button"
              onClick={useMyWallet}
              className="btn-ghost px-3 py-2 text-[10px] whitespace-nowrap"
            >
              Use mine
            </button>
          )}
        </div>
      </div>

      <div>
        <label className="mb-2 block text-[11px] font-medium tracking-[0.12em] uppercase text-frontier-muted">
          Mandate <span className="normal-case tracking-normal font-normal opacity-70">(natural language)</span>
        </label>
        <textarea
          value={mandate}
          onChange={(e) => setMandate(e.target.value)}
          rows={4}
          placeholder="Describe the rules this wallet must follow\u2026"
          className="input-frontier w-full px-4 py-3 text-sm resize-none"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLE_MANDATES.map((ex, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setMandate(ex)}
              className="rounded-full border border-frontier-border bg-frontier-bg px-3 py-1 text-[10px] uppercase tracking-wider text-frontier-muted hover:border-frontier-lime/40 hover:text-frontier-lime transition"
            >
              Example {i + 1}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || (isConnected && (!walletAddress || mandate.trim().length < 10))}
        className="btn-lime flex w-full items-center justify-center gap-2 px-6 py-3.5 text-xs shadow-lime-sm"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="normal-case tracking-normal">{STEP_LABEL[step]}</span>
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

      <p className="text-center text-[10px] tracking-[0.14em] uppercase text-frontier-muted">
        Real on-chain data \u00b7 Subjective judgment by GenLayer
      </p>
    </form>
  );
}

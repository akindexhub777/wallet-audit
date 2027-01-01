"use client";

import { useState } from "react";
import { Header } from "@/components/Header";
import { AuditForm } from "@/components/AuditForm";
import { AuditReportView } from "@/components/AuditReport";
import type { AuditReport, TxSummary } from "@/lib/genlayer";
import { ArrowLeft } from "lucide-react";

export default function HomePage() {
  const [report, setReport] = useState<AuditReport | null>(null);
  const [txs, setTxs] = useState<TxSummary[]>([]);

  const handleReport = (r: AuditReport, t: TxSummary[]) => {
    setReport(r);
    setTxs(t);
  };

  const reset = () => {
    setReport(null);
    setTxs([]);
  };

  return (
    <div className="min-h-screen frontier-grid">
      <Header />

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        {!report ? (
          <>
            <div className="mb-12 text-center sm:text-left">
              <p className="kicker mb-5">00 &mdash; Wallet compliance &middot; GenLayer Studio</p>
              <h2 className="hero-line text-4xl sm:text-5xl md:text-6xl">
                <span className="hero-silver block">Audit the wallet.</span>
                <span className="hero-lime block mt-1">Own the mandate.</span>
              </h2>
              <p className="mt-6 max-w-xl text-sm sm:text-base text-frontier-muted leading-relaxed mx-auto sm:mx-0">
                Paste an address and write the rules in plain English. Real on-chain
                transactions are judged by GenLayer validators with AI consensus &mdash; not a
                rigid rule engine.
              </p>
            </div>

            <div className="glass glass-hover rounded-2xl p-6 sm:p-8 transition">
              <AuditForm onReport={handleReport} />
            </div>

            <div className="mt-14 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Real data",
                  desc: "Transactions pulled from public explorers, then submitted for judgment.",
                },
                {
                  step: "02",
                  title: "Natural language",
                  desc: "Your mandate is free-form English. No rigid rule DSL.",
                },
                {
                  step: "03",
                  title: "AI consensus",
                  desc: "Validators judge independently. Score is computed on-chain in code.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-frontier-border bg-frontier-card/60 p-5 glass-hover transition"
                >
                  <div className="kicker mb-2 text-frontier-lime/80">{item.step}</div>
                  <div className="font-medium text-white text-sm">{item.title}</div>
                  <p className="mt-2 text-xs text-frontier-muted leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={reset}
              className="mb-8 flex items-center gap-1.5 text-xs uppercase tracking-wider text-frontier-muted hover:text-frontier-lime transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              New audit
            </button>
            <AuditReportView report={report} txs={txs} />
          </>
        )}
      </main>

      <footer className="border-t border-frontier-border py-10 text-center">
        <p className="text-[11px] tracking-[0.14em] uppercase text-frontier-muted">
          Wallet Audit &middot; GenLayer Intelligent Contracts
        </p>
      </footer>
    </div>
  );
}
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
    <div className="min-h-screen">
      <Header />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {!report ? (
          <>
            <div className="mb-10 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                <span className="gradient-text">Audit any wallet</span>
                <br />
                <span className="text-zinc-100">against a written mandate</span>
              </h2>
              <p className="mt-4 text-zinc-400 max-w-xl mx-auto leading-relaxed">
                Paste an address and describe the rules in plain English.
                The app fetches real on-chain transactions, then GenLayer
                validators judge each one against your mandate with AI consensus.
              </p>
            </div>

            <div className="glass rounded-2xl p-6 sm:p-8">
              <AuditForm onReport={handleReport} />
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Real data",
                  desc: "The interface pulls actual on-chain transactions from public RPCs and explorers, then submits them for judgment.",
                },
                {
                  step: "02",
                  title: "Natural language",
                  desc: "Your mandate is free-form English. No rigid rule engine.",
                },
                {
                  step: "03",
                  title: "GenLayer consensus",
                  desc: "Multiple validators independently judge with LLMs (prompt_comparative). Score is computed in code.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
                >
                  <div className="text-xs font-mono text-sky-500 mb-1">
                    {item.step}
                  </div>
                  <div className="font-medium text-zinc-200">{item.title}</div>
                  <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              onClick={reset}
              className="mb-6 flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              New audit
            </button>
            <AuditReportView report={report} txs={txs} />
          </>
        )}
      </main>

      <footer className="border-t border-zinc-900 py-8 text-center text-xs text-zinc-600">
        Wallet Audit · Built on GenLayer Intelligent Contracts ·
      </footer>
    </div>
  );
}

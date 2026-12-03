"use client";

import type { AuditReport as Report, TxSummary } from "@/lib/genlayer";
import { shortAddress, cn } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck, Lightbulb } from "lucide-react";

type Props = { report: Report; txs: TxSummary[] };

const verdictConfig = {
  compliant: { icon: CheckCircle2, label: "Compliant", className: "badge-compliant" },
  borderline: { icon: AlertTriangle, label: "Borderline", className: "badge-borderline" },
  violation: { icon: XCircle, label: "Violation", className: "badge-violation" },
};

function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "#4ade80" : score >= 50 ? "#facc15" : "#f87171";
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#27272a" strokeWidth="6" />
        <circle cx="40" cy="40" r={radius} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="transition-all duration-700" />
      </svg>
      <span className="absolute text-xl font-bold" style={{ color }}>{score}</span>
    </div>
  );
}

export function AuditReportView({ report }: Props) {
  const counts = {
    compliant: report.transactions.filter((t) => t.verdict === "compliant").length,
    borderline: report.transactions.filter((t) => t.verdict === "borderline").length,
    violation: report.transactions.filter((t) => t.verdict === "violation").length,
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <ScoreRing score={report.overall_score} />
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              Audit Report
            </div>
            <h2 className="text-xl font-semibold text-zinc-100">{shortAddress(report.wallet, 6)}</h2>
            <p className="text-sm text-zinc-400 leading-relaxed">{report.summary}</p>
            <p className="text-xs text-zinc-500 italic">Mandate: {report.mandate_summary}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-center">
            <div className="text-2xl font-bold text-emerald-400">{counts.compliant}</div>
            <div className="text-xs text-emerald-500/80">Compliant</div>
          </div>
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-center">
            <div className="text-2xl font-bold text-amber-400">{counts.borderline}</div>
            <div className="text-xs text-amber-500/80">Borderline</div>
          </div>
          <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-center">
            <div className="text-2xl font-bold text-red-400">{counts.violation}</div>
            <div className="text-xs text-red-500/80">Violations</div>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-zinc-400">Transaction Verdicts</h3>
        <div className="space-y-3">
          {report.transactions.map((tx, i) => {
            const cfg = verdictConfig[tx.verdict];
            const Icon = cfg.icon;
            return (
              <div key={tx.hash + i} className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", cfg.className)}>
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                      <span className="font-mono text-xs text-zinc-500">{shortAddress(tx.hash, 5)}</span>
                    </div>
                    <p className="text-sm text-zinc-200">{tx.description}</p>
                    <p className="mt-1 text-xs text-zinc-500">{tx.reason}</p>
                  </div>
                </div>
              </div>
            );
          })}
          {report.transactions.length === 0 && (
            <p className="text-sm text-zinc-500 text-center py-6">No transactions found to evaluate.</p>
          )}
        </div>
      </div>

      {report.recommendations?.length > 0 && (
        <div className="glass rounded-2xl p-6">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-400">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            Recommendations
          </h3>
          <ul className="space-y-2">
            {report.recommendations.map((rec, i) => (
              <li key={i} className="flex gap-2 text-sm text-zinc-300 leading-relaxed">
                <span className="text-sky-400 font-medium">{i + 1}.</span>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

"use client";

import type { AuditReport as Report, TxSummary } from "@/lib/genlayer";
import { shortAddress, cn } from "@/lib/utils";
import { CheckCircle2, AlertTriangle, XCircle, Lightbulb } from "lucide-react";

type Props = { report: Report; txs: TxSummary[] };

const verdictConfig = {
  compliant: { icon: CheckCircle2, label: "Compliant", className: "badge-compliant" },
  borderline: { icon: AlertTriangle, label: "Borderline", className: "badge-borderline" },
  violation: { icon: XCircle, label: "Violation", className: "badge-violation" },
};

function ScoreRing({ score }: { score: number }) {
  const color = score >= 80 ? "#c8ff00" : score >= 50 ? "#facc15" : "#f87171";
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="#1a2332" strokeWidth="6" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
          style={{ filter: `drop-shadow(0 0 8px ${color}55)` }}
        />
      </svg>
      <span className="absolute text-xl font-semibold" style={{ color }}>
        {score}
      </span>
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
      <div className="glass rounded-2xl p-6 sm:p-8">
        <p className="kicker mb-4">01 &mdash; Audit report</p>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <ScoreRing score={report.overall_score} />
          <div className="flex-1 space-y-2">
            <h2 className="text-xl font-semibold text-white font-mono">
              {shortAddress(report.wallet, 6)}
            </h2>
            <p className="text-sm text-frontier-muted leading-relaxed">{report.summary}</p>
            <p className="text-xs text-frontier-olive italic">Mandate: {report.mandate_summary}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-frontier-lime/20 bg-frontier-lime/5 p-3 text-center">
            <div className="text-2xl font-semibold text-frontier-lime">{counts.compliant}</div>
            <div className="text-[10px] uppercase tracking-wider text-frontier-lime/70">Compliant</div>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-center">
            <div className="text-2xl font-semibold text-amber-400">{counts.borderline}</div>
            <div className="text-[10px] uppercase tracking-wider text-amber-500/70">Borderline</div>
          </div>
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-center">
            <div className="text-2xl font-semibold text-red-400">{counts.violation}</div>
            <div className="text-[10px] uppercase tracking-wider text-red-500/70">Violations</div>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6 sm:p-8">
        <h3 className="kicker mb-4">02 &mdash; Transaction verdicts</h3>
        <div className="space-y-3">
          {report.transactions.map((tx, i) => {
            const cfg = verdictConfig[tx.verdict];
            const Icon = cfg.icon;
            return (
              <div
                key={tx.hash + i}
                className="rounded-xl border border-frontier-border bg-frontier-bg/50 p-4 glass-hover transition"
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          cfg.className
                        )}
                      >
                        <Icon className="h-3 w-3" />
                        {cfg.label}
                      </span>
                      <span className="font-mono text-[11px] text-frontier-muted">
                        {shortAddress(tx.hash, 5)}
                      </span>
                    </div>
                    <p className="text-sm text-frontier-silver">{tx.description}</p>
                    <p className="mt-1 text-xs text-frontier-muted">{tx.reason}</p>
                  </div>
                </div>
              </div>
            );
          })}
          {report.transactions.length === 0 && (
            <p className="text-sm text-frontier-muted text-center py-6">No transactions evaluated.</p>
          )}
        </div>
      </div>

      {report.recommendations?.length > 0 && (
        <div className="glass rounded-2xl p-6 sm:p-8">
          <h3 className="kicker mb-4 flex items-center gap-2">
            <Lightbulb className="h-3.5 w-3.5 text-frontier-lime" />
            03 &mdash; Recommendations
          </h3>
          <ul className="space-y-2">
            {report.recommendations.map((rec, i) => (
              <li key={i} className="flex gap-2 text-sm text-frontier-silver leading-relaxed">
                <span className="text-frontier-lime font-medium tabular-nums">{i + 1}.</span>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

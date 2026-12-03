import { NextRequest, NextResponse } from "next/server";
import type { AuditReport, TxSummary, AuditVerdict } from "@/lib/genlayer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const wallet = body.wallet as string;
    const mandate = (body.mandate as string) || "";
    const transactions = (body.transactions as TxSummary[]) || [];

    if (!wallet || !mandate) {
      return NextResponse.json({ error: "wallet and mandate are required" }, { status: 400 });
    }

    const lowerMandate = mandate.toLowerCase();

    const audited = transactions.map((tx) => {
      const desc = (tx.description || "").toLowerCase();
      const value = parseFloat(tx.value || "0");
      let verdict: AuditVerdict = "compliant";
      let reason = "Matches allowed activity under the mandate.";

      const allowsUniswap = lowerMandate.includes("uniswap") || lowerMandate.includes("defi");
      const allowsAave = lowerMandate.includes("aave") || lowerMandate.includes("defi");
      const forbidsNft =
        lowerMandate.includes("no nft") ||
        lowerMandate.includes("avoid nft") ||
        lowerMandate.includes("no nfts");
      const forbidsUnknown =
        lowerMandate.includes("unknown") ||
        lowerMandate.includes("eoa") ||
        lowerMandate.includes("only interact with");
      const maxTransferMatch = lowerMandate.match(/(?:max|over|above|more than)\s*([\d.]+)\s*eth/i);
      const maxTransfer = maxTransferMatch ? parseFloat(maxTransferMatch[1]) : null;

      const isUniswap = desc.includes("uniswap");
      const isAave = desc.includes("aave");
      const isNft =
        desc.includes("bored ape") || desc.includes("nft") || desc.includes("opensea") || desc.includes("mint");
      const isUnknownEoa =
        desc.includes("unknown eoa") ||
        (tx.method === "transfer" && !isUniswap && !isAave && value > 0.05);

      if (isNft && forbidsNft) {
        verdict = "violation";
        reason = "NFT-related activity is forbidden by the mandate.";
      } else if (isUnknownEoa && forbidsUnknown && value > 0.5) {
        verdict = "violation";
        reason = "Large transfer to an unknown EOA is not permitted by the mandate.";
      } else if (maxTransfer !== null && value > maxTransfer) {
        verdict = "violation";
        reason = `Transfer of ${value} ETH exceeds the mandate limit of ${maxTransfer} ETH.`;
      } else if (isUniswap && !allowsUniswap && forbidsUnknown) {
        verdict = "borderline";
        reason = "Uniswap interaction — mandate is restrictive; treat as borderline.";
      } else if (isAave && !allowsAave && forbidsUnknown) {
        verdict = "borderline";
        reason = "Aave interaction — not explicitly allowed.";
      } else if (isUnknownEoa && value > 0.1) {
        verdict = "borderline";
        reason = "Transfer to an address not mentioned in the mandate.";
      }

      return {
        hash: tx.hash,
        description: tx.description || `${tx.value} ETH transfer`,
        verdict,
        reason,
      };
    });

    const violations = audited.filter((t) => t.verdict === "violation").length;
    const borderline = audited.filter((t) => t.verdict === "borderline").length;

    let score = 100 - violations * 25 - borderline * 10;
    score = Math.max(0, Math.min(100, score));

    let summary = "";
    if (violations === 0 && borderline === 0) {
      summary = "All examined transactions appear fully compliant with the stated mandate. No red flags detected.";
    } else if (violations === 0) {
      summary = `No hard violations found, but ${borderline} transaction(s) sit in a grey area relative to the mandate. Review recommended.`;
    } else {
      summary = `Found ${violations} clear violation(s) and ${borderline} borderline case(s). The wallet has activity that conflicts with the written rules.`;
    }

    const recommendations: string[] = [];
    if (violations > 0) {
      recommendations.push(
        "Investigate the violating transactions immediately and consider moving remaining funds if this is a managed treasury."
      );
    }
    if (borderline > 0) {
      recommendations.push(
        "Clarify the mandate for grey-area protocols (e.g. list exact allowed contract addresses)."
      );
    }
    recommendations.push(
      "Re-run the audit after any significant new activity to keep the compliance picture up to date."
    );

    const report: AuditReport = {
      wallet,
      mandate_summary: mandate.slice(0, 120) + (mandate.length > 120 ? "\u2026" : ""),
      overall_score: score,
      summary,
      transactions: audited,
      recommendations,
    };

    return NextResponse.json(report);
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || "Audit failed" }, { status: 500 });
  }
}

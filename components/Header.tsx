"use client";

import { useWallet } from "./WalletProvider";
import { shortAddress } from "@/lib/utils";
import { Wallet, LogOut } from "lucide-react";

export function Header() {
  const {
    account,
    isConnected,
    isCorrectNetwork,
    connecting,
    connect,
    disconnect,
    ensureNetwork,
  } = useWallet();

  return (
    <header className="sticky top-0 z-50 border-b border-frontier-border/80 bg-[#00020b]/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-white">
              Wallet<span className="text-frontier-lime">.</span>Audit
            </span>
            <span className="hidden sm:inline kicker text-[10px] text-frontier-olive">
              GenLayer
            </span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-[11px] font-medium tracking-[0.12em] uppercase text-frontier-muted">
          <span className="text-frontier-silver/80">Audit</span>
          <span className="hover:text-frontier-lime transition cursor-default">Mandate</span>
          <span className="hover:text-frontier-lime transition cursor-default">Studio</span>
        </nav>

        <div className="flex items-center gap-3">
          {isConnected && !isCorrectNetwork && (
            <button
              onClick={() => ensureNetwork()}
              className="rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase text-amber-400 hover:bg-amber-500/20 transition"
            >
              Switch Network
            </button>
          )}

          {isConnected ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 rounded-full border border-frontier-border bg-frontier-card px-3 py-1.5">
                <div
                  className={`h-1.5 w-1.5 rounded-full ${
                    isCorrectNetwork ? "bg-frontier-lime" : "bg-amber-400"
                  }`}
                />
                <span className="font-mono text-xs text-frontier-silver">
                  {shortAddress(account!)}
                </span>
              </div>
              <button
                onClick={disconnect}
                className="flex items-center gap-1.5 rounded-full border border-frontier-border bg-frontier-card px-3 py-1.5 text-xs text-frontier-muted hover:text-frontier-lime hover:border-frontier-lime/40 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline uppercase tracking-wide">Disconnect</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect()}
              disabled={connecting}
              className="btn-lime flex items-center gap-2 px-4 py-2 text-xs"
            >
              <Wallet className="h-3.5 w-3.5" />
              {connecting ? "Connecting\u2026" : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import { useWallet } from "./WalletProvider";
import { shortAddress } from "@/lib/utils";
import { Wallet, LogOut, Shield } from "lucide-react";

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
    <header className="sticky top-0 z-50 border-b border-zinc-800/80 bg-[#0a0a0f]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Wallet Audit
            </h1>
            <p className="text-xs text-zinc-500">Powered by GenLayer</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isConnected && !isCorrectNetwork && (
            <button
              onClick={() => ensureNetwork()}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/20 transition"
            >
              Switch Network
            </button>
          )}

          {isConnected ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/60 px-3 py-1.5">
                <div
                  className={`h-2 w-2 rounded-full ${
                    isCorrectNetwork ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span className="font-mono text-sm text-zinc-300">
                  {shortAddress(account!)}
                </span>
              </div>
              <button
                onClick={disconnect}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900/60 px-3 py-1.5 text-sm text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Disconnect</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => connect()}
              disabled={connecting}
              className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-60 transition"
            >
              <Wallet className="h-4 w-4" />
              {connecting ? "Connecting…" : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

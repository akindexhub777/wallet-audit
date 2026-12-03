"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { GENLAYER_CHAIN } from "@/lib/genlayer";

type WalletContextType = {
  account: string | null;
  chainId: number | null;
  isConnected: boolean;
  isCorrectNetwork: boolean;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  ensureNetwork: () => Promise<void>;
  error: string | null;
};

const WalletContext = createContext<WalletContextType | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConnected = !!account;
  const isCorrectNetwork = chainId === GENLAYER_CHAIN.id;

  const updateFromProvider = useCallback(async () => {
    if (typeof window === "undefined" || !window.ethereum) return;
    try {
      const accounts: string[] = await window.ethereum.request({
        method: "eth_accounts",
      });
      setAccount(accounts[0] ?? null);

      const chainHex: string = await window.ethereum.request({
        method: "eth_chainId",
      });
      setChainId(parseInt(chainHex, 16));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    updateFromProvider();

    if (typeof window === "undefined" || !window.ethereum) return;

    const onAccounts = (accounts: string[]) => {
      setAccount(accounts[0] ?? null);
    };
    const onChain = (chainHex: string) => {
      setChainId(parseInt(chainHex, 16));
    };

    window.ethereum.on("accountsChanged", onAccounts);
    window.ethereum.on("chainChanged", onChain);

    return () => {
      window.ethereum?.removeListener("accountsChanged", onAccounts);
      window.ethereum?.removeListener("chainChanged", onChain);
    };
  }, [updateFromProvider]);

  const ensureNetwork = useCallback(async () => {
    if (!window.ethereum) throw new Error("MetaMask not found");

    const chainIdHex = `0x${GENLAYER_CHAIN.id.toString(16)}`;

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: chainIdHex }],
      });
    } catch (switchError: any) {
      if (switchError?.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: chainIdHex,
              chainName: GENLAYER_CHAIN.name,
              nativeCurrency: GENLAYER_CHAIN.nativeCurrency,
              rpcUrls: [GENLAYER_CHAIN.rpcUrls.default.http[0]],
              blockExplorerUrls: [
                GENLAYER_CHAIN.blockExplorers.default.url,
              ],
            },
          ],
        });
      } else {
        throw switchError;
      }
    }
  }, []);

  const connect = useCallback(async () => {
    setConnecting(true);
    setError(null);
    try {
      if (!window.ethereum) {
        throw new Error("Please install MetaMask to continue");
      }
      const accounts: string[] = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      setAccount(accounts[0] ?? null);

      await ensureNetwork();
      await updateFromProvider();
    } catch (err: any) {
      setError(err?.message || "Failed to connect wallet");
    } finally {
      setConnecting(false);
    }
  }, [ensureNetwork, updateFromProvider]);

  const disconnect = useCallback(() => {
    setAccount(null);
    setError(null);
  }, []);

  return (
    <WalletContext.Provider
      value={{
        account,
        chainId,
        isConnected,
        isCorrectNetwork,
        connecting,
        connect,
        disconnect,
        ensureNetwork,
        error,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used within WalletProvider");
  return ctx;
}

declare global {
  interface Window {
    ethereum?: any;
  }
}

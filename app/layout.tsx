import type { Metadata } from "next";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";

export const metadata: Metadata = {
  title: "Wallet Audit | GenLayer Intelligent Contracts",
  description:
    "AI-powered on-chain wallet mandate compliance. Real transactions judged against natural language rules by GenLayer validators.",
  openGraph: {
    title: "Wallet Audit",
    description:
      "Audit any EVM wallet against a natural-language mandate using GenLayer Intelligent Contracts.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-frontier-bg text-frontier-silver">
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}

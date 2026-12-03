# Wallet Audit

**AI-powered on-chain wallet mandate compliance** — built on GenLayer Intelligent Contracts.

Paste any EVM address + a natural-language mandate. The app fetches real transactions and GenLayer validators (or a high-quality local judge in MVP mode) decide for each tx: **compliant**, **borderline**, or **violation**.

## Why this project?

- Real on-chain data (not simulated)
- Subjective judgment that normal smart contracts cannot do
- Perfect showcase of GenLayer's equivalence-principle + LLM validators
- Clean Next.js frontend with MetaMask connection

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Wallet | MetaMask (EIP-1193) → GenLayer Studio network |
| Intelligent Contract | Python (`contracts/WalletAudit.py`) |
| Network | GenLayer Studionet (chain id 61999) |
| Deploy | Vercel |

## Quick start (local)

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy the Intelligent Contract

1. Go to [GenLayer Studio](https://studio.genlayer.com)
2. Create an account and fund it with the faucet (💧)
3. Paste the content of `contracts/WalletAudit.py`
4. Deploy
5. Copy the contract address into `.env.local`:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedAddress
```

When the address is set, the `/api/audit` route can be upgraded to call `submit_audit` on-chain instead of the local heuristic.

## Project structure

```
contracts/
  WalletAudit.py          # GenLayer Intelligent Contract
app/
  page.tsx                # Main UI
  api/txs/route.ts        # Fetch real transactions
  api/audit/route.ts      # Run the audit (heuristic → later GenLayer)
components/
  Header.tsx
  AuditForm.tsx
  AuditReport.tsx
  WalletProvider.tsx
lib/
  genlayer.ts             # Chain config + types
```

## Mandate examples

- "Only interact with Uniswap and Aave. No transfers to unknown EOAs over 0.5 ETH. No NFT mints."
- "Treasury wallet: only send to the multisig or approved DeFi protocols. Max single transfer 10 ETH."

## License

MIT

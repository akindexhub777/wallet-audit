# Wallet Audit

**AI-powered on-chain wallet mandate compliance** — built on GenLayer Intelligent Contracts.

Paste any EVM address + a natural-language mandate. The frontend fetches real transactions from Blockscout; GenLayer validators judge each one: **compliant**, **borderline**, or **violation**.

## Architecture

1. **Frontend** pulls recent txs from Blockscout (`/api/txs`).
2. User signs `submit_audit(wallet, mandate, transactions_json)` via MetaMask on GenLayer Studio.
3. Optional fee estimate (`estimateTransactionFeesForWrite`) + Studio top-up (`/api/fund`).
4. Validators run an LLM with `prompt_comparative`; **score is computed in contract code**.
5. Report is read with `get_latest_audit_by_sender`.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 15, TypeScript, Tailwind CSS |
| Wallet | MetaMask → GenLayer Studio (chain id 61999) |
| SDK | genlayer-js 2.2.0 |
| Intelligent Contract | Python (`contracts/WalletAudit.py`) |
| Deploy | Vercel |

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Environment

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0x6eF055757584F04de4C75612B386cEa14BB702D9
# Optional: higher Blockscout rate limits
# BLOCKSCOUT_API_KEY=
# BLOCKSCOUT_URL=https://eth.blockscout.com
```

## Project structure

```
contracts/
  WalletAudit.py          # GenLayer Intelligent Contract
app/
  page.tsx
  api/txs/route.ts        # Blockscout transactions (retry on 403/429)
  api/fund/route.ts       # Studio sim_fundAccount for fee deposit
components/
  AuditForm.tsx
  AuditReport.tsx
  Header.tsx
  WalletProvider.tsx
lib/
  genlayer.ts             # Chain config + types
  auditClient.ts          # Fees, MetaMask sign, contract call
```

## License

MIT

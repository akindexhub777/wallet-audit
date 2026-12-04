# Wallet Audit

**AI-powered on-chain wallet mandate compliance** — built on GenLayer Intelligent Contracts.

Paste any EVM address + a natural-language mandate. The frontend fetches real transactions; GenLayer validators judge each one: **compliant**, **borderline**, or **violation**.

## Architecture (honest)

1. **Frontend** pulls recent txs from public RPCs / explorers (`/api/txs`).
2. User submits `wallet + mandate + transactions_json` to the Intelligent Contract.
3. Validators run an LLM independently (`prompt_comparative` — semantic agreement, not byte-identical JSON).
4. **Score and summary are computed in code** after consensus (not by the LLM).
5. Each audit is tied to the **submitter address** (`get_latest_audit_by_sender`).

> Note: the contract trusts the `transactions_json` it receives. A future upgrade can fetch txs inside validators via `gl.nondet.web.get` for fully trustless data.

## Contract fixes (v0.2+)

| Issue | Fix |
|-------|-----|
| `strict_eq` on LLM text → consensus fails | `prompt_comparative` on verdict lists |
| Score written by LLM | Deterministic score in Python |
| Prompt injection via mandate/txs | `<untrusted_...>` delimiters |
| Shared global latest audit | Per-sender storage + getters |
| No input validation | Address / length / JSON / max 25 txs |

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
2. Create an account and fund it with the faucet
3. Paste the content of `contracts/WalletAudit.py`
4. Deploy
5. Set the address:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourDeployedAddress
```

Public methods:

- `submit_audit(wallet, mandate, transactions_json) -> u256` (audit id)
- `get_audit(index)`
- `get_audit_ids_by_sender(sender)`
- `get_latest_audit_by_sender(sender)`
- `get_audit_count()`

If Studio rejects `-> u256` on `submit_audit`, remove the return annotation; the id is still available via `get_audit_ids_by_sender`.

## Project structure

```
contracts/
  WalletAudit.py          # GenLayer Intelligent Contract (fixed)
app/
  page.tsx                # Main UI
  api/txs/route.ts        # Fetch real transactions
  (api/audit removed: the audit now runs on the GenLayer contract)
components/
  Header.tsx
  AuditForm.tsx
  AuditReport.tsx
  WalletProvider.tsx
lib/
  genlayer.ts             # Chain config + types
  auditClient.ts          # Signs with MetaMask, calls the contract, reads the report
```

## Mandate examples

- "Only interact with Uniswap and Aave. No transfers to unknown EOAs over 0.5 ETH. No NFT mints."
- "Treasury wallet: only send to the multisig or approved DeFi protocols. Max single transfer 10 ETH."

## License

MIT

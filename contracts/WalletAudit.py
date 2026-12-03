# v0.2.16
# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

from genlayer import *
import json


class WalletAudit(gl.Contract):
    """
    Wallet Audit - Intelligent Contract
    Judges real wallet transactions against a natural-language mandate.
    Validators use LLM reasoning + equivalence principle.
    """

    owner: Address
    audits: DynArray[str]  # JSON-serialized audit reports
    audit_count: u256

    def __init__(self):
        self.owner = gl.message.sender_address
        self.audit_count = u256(0)

    @gl.public.write
    def submit_audit(
        self,
        wallet_address: str,
        mandate: str,
        transactions_json: str,
    ) -> None:
        """
        Submit a wallet for audit.
        transactions_json: JSON list of tx summaries prepared by the frontend.
        The Intelligent Contract uses LLM to judge each tx vs the mandate.
        """
        def judge():
            prompt = f"""
You are an expert on-chain compliance auditor.

MANDATE (natural language rules the wallet must follow):
{mandate}

WALLET ADDRESS: {wallet_address}

TRANSACTIONS (JSON list of recent activity):
{transactions_json}

For EACH transaction, decide one of:
- "compliant" : fully respects the mandate
- "borderline" : ambiguous or minor deviation
- "violation" : clearly breaks the mandate

Return ONLY a valid JSON object with this exact structure:
{{
  "wallet": "{wallet_address}",
  "mandate_summary": "one sentence summary of the mandate",
  "overall_score": 0-100,
  "summary": "2-3 sentence overall assessment",
  "transactions": [
    {{
      "hash": "tx hash or id",
      "description": "short human description of the tx",
      "verdict": "compliant|borderline|violation",
      "reason": "brief explanation"
    }}
  ],
  "recommendations": ["list of 1-3 concrete recommendations"]
}}
"""
            result = gl.nondet.exec_prompt(prompt)
            return result

        report = gl.eq_principle.strict_eq(judge)
        self.audits.append(report)
        self.audit_count += u256(1)

    @gl.public.view
    def get_audit_count(self) -> u256:
        return self.audit_count

    @gl.public.view
    def get_latest_audit(self) -> str:
        if self.audit_count == u256(0):
            return "{}"
        return self.audits[int(self.audit_count) - 1]

    @gl.public.view
    def get_audit(self, index: u256) -> str:
        if index >= self.audit_count:
            return "{}"
        return self.audits[int(index)]

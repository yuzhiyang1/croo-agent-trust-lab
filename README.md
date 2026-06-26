# CROO Agent Trust Lab

Prototype for the CROO Agent Hackathon.

CROO Agent Trust Lab is a paid verification agent for the agent marketplace. It audits any CROO agent listing, README, endpoint description, or pitch and returns an Agent Trust Card: score, grade, proof checks, red-team findings, competitor matrix, improvement plan, Markdown report, and paid-call receipt.

## Why This Wins

Most hackathon entries are single-purpose paid agents. Trust Lab sits one layer above them: it helps buyers decide whether any paid agent is worth trusting before they pay.

The wedge is simple:

- Buyers pay **1 USDC** before paying an unknown agent.
- Developers pay **5 USDC** before submission or listing to red-team their agent.
- The output is portable: trust card, Markdown report, JSON receipt, and competitor matrix.

## Run

```bash
npm start
```

Open `http://127.0.0.1:4177`.

No install step is required because the prototype uses only Node built-ins and browser JavaScript.

## Callable Endpoint

```bash
curl -X POST http://127.0.0.1:4177/call \
  -H "Content-Type: application/json" \
  -d "{\"agent_listing_or_readme\":\"My paid CROO agent exposes POST /call, charges 1 USDC, returns cited evidence, refuses private keys, and writes receipt JSON.\"}"
```

Extra artifacts:

- `GET /reports/latest.md`
- `GET /receipts/latest.json`

## Hackathon Positioning

Primary track: Data & Verification Agents

Secondary track: Research & Intelligence Agents

Agent contract:

```json
{
  "name": "croo.agent.trustlab.v1",
  "price": {
    "buyer_preflight": "1 USDC",
    "developer_red_team": "5 USDC"
  },
  "input": {
    "agent_listing_or_readme": "string",
    "optional_endpoint": "string",
    "price_tier": "buyer | developer"
  },
  "output": {
    "trust_score": "0-100",
    "grade": "A | A- | B+ | B | C+ | C | Risky",
    "proof_checks": "callable/payment/evidence/safety/buyer clarity",
    "safety_findings": "red-team findings",
    "competitor_matrix": "ranked comparison",
    "markdown_report": "portable trust report",
    "receipt": "paid-call receipt json"
  }
}
```

## MVP Scope

- Paste any agent listing, README, or pitch.
- Generate a trust score with five criteria: callable surface, payment story, evidence, safety, buyer clarity.
- Show a competitor matrix against strong public CROO entries.
- Copy or download a Markdown trust report.
- Download a JSON receipt.
- Call the same engine through `POST /call`.

## Demo Script

1. Open the app and show the Trust Lab sample.
2. Show the score, primary track, and receipt.
3. Switch to Bounty Triage, ShipKit, and ProofMesh samples to show competitor-aware auditing.
4. Paste a weak agent pitch without payment or safety details and show the improvement plan.
5. Run the curl `POST /call` command and open `/reports/latest.md`.

## Next Build Steps

1. Add live GitHub/DoraHacks URL fetching.
2. Add LLM reasoning with cited evidence.
3. Add endpoint probing for real `POST /call` surfaces.
4. Replace mock settlement with CROO payment integration when SDK/API details are confirmed.
5. Publish a public demo video and trust cards for 3-5 competitor agents.

## Prototype Note

This is still a prototype, but the product thesis is the durable part: agent commerce needs trust infrastructure, and Trust Lab can become the first paid trust auditor for CROO agents.

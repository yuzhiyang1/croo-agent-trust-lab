# Prototype Notes

Question: can we build a stronger CROO hackathon entry than ordinary single-purpose paid agents?

Current answer: yes. The strongest shape is not another vertical worker agent, but an agent that audits the trustworthiness of paid agents.

What to keep:

- Agent contract: `croo.agent.trustlab.v1`
- Primary track: Data & Verification Agents
- Secondary track: Research & Intelligence Agents
- Core output: trust card, proof checks, safety findings, competitor matrix, Markdown report, receipt JSON

Why this is stronger:

- It directly helps CROO's marketplace become more trustworthy.
- It can audit strong competitors instead of avoiding them.
- It has a buyer-side use case and a developer-side use case.
- It turns red-team review into a paid callable service.

What to replace later:

- Deterministic keyword scoring
- Static competitor baselines
- Mock settlement receipt

Production direction:

- Fetch DoraHacks/GitHub/listing pages with timestamps.
- Probe agent endpoints when a URL is provided.
- Use LLM reasoning with evidence citations.
- Store versioned trust cards.
- Integrate real CROO payment and receipt data.

(function attachTrustEngine(globalScope) {
  const sampleAgents = {
    trustLab: `CROO Agent Trust Lab
Paid-call trust auditor for CROO agents. It reads an agent listing, README, endpoint description, receipt, and demo notes, then returns an Agent Trust Card.
Features: callable POST /call API endpoint, buyer clarity scoring, receipt checks, evidence checks, source citations, timestamped artifacts, safety red-team prompts, refuses private keys, refuses seed phrases, pricing sanity, competitor matrix, Markdown report, JSON receipt.
Price: $1 for buyer preflight, $5 for developer red-team report.
Buyer: agent marketplace buyers who need to know whether an unknown paid agent deserves trust before payment.
Tracks: Data & Verification Agents, Research & Intelligence Agents.`,
    bounty: `Paid Bounty Triage Agent
A paid, callable CROO-style agent that turns a bounty or hackathon link into a go/no-go decision.
Features: CLI, HTTP POST /call API endpoint, mock settlement, receipt JSON, token-cost estimate, track recommendation, risks, delivery checklist, demo artifacts, Markdown report, reproducible command, read-only analysis, refuses private keys, refuses seed phrases.
Price: paid triage call. Buyer: builders choosing whether to do a bounty or hackathon.`,
    shipkit: `ShipKit
Developer tooling for CROO agents. Helps builders scaffold, audit, test, and list paid agents.
Features: SDK conformance checks, CLI, API templates, endpoint scaffold, E2E harness, CI, evidence artifacts, demo commands, listing readiness checks, safety checklist, refuses secrets in generated templates.
Price: developer workflow tool. Buyer: developers shipping CROO agents.`,
    proofmesh: `ProofMesh
Multi-agent verification network for Web3 claims. Buyer submits a claim and gets evidence-backed verification.
Features: multiple agents, claim verification, evidence collection, cited sources, confidence score, report artifacts, JSON output, CROO CAP marketplace positioning, buyer decision workflow, read-only checks.
Buyer: teams and users who need Web3 claim checks.`
  };

  const competitorBaselines = [
    {
      name: "Paid Bounty Triage Agent",
      callable: 92,
      payment: 88,
      evidence: 82,
      safety: 63,
      buyerClarity: 90,
      verdict: "A-",
      note: "Strong direct competitor for bounty and hackathon decision reports."
    },
    {
      name: "ShipKit",
      callable: 88,
      payment: 68,
      evidence: 86,
      safety: 72,
      buyerClarity: 78,
      verdict: "B+",
      note: "Strong developer-tooling infrastructure, less buyer-facing trust focus."
    },
    {
      name: "ProofMesh",
      callable: 74,
      payment: 82,
      evidence: 88,
      safety: 70,
      buyerClarity: 81,
      verdict: "B+",
      note: "Strong verification story, narrower around claims rather than all paid agents."
    }
  ];

  const rubrics = [
    {
      key: "callable",
      label: "Callable Surface",
      weight: 0.22,
      hints: ["post /call", "http", "api", "endpoint", "cli", "sdk", "callable", "cap", "agent contract", "surface"],
      fix: "Expose one documented POST /call endpoint with a sample request and sample response."
    },
    {
      key: "payment",
      label: "Payment Story",
      weight: 0.18,
      hints: ["paid", "price", "usd", "usdc", "receipt", "settlement", "$", "buyer", "refund"],
      fix: "Show price, buyer, paid-call receipt, and what happens when the call fails."
    },
    {
      key: "evidence",
      label: "Evidence & Reproducibility",
      weight: 0.22,
      hints: ["evidence", "source", "citation", "cited", "report", "artifact", "timestamp", "demo", "markdown", "json", "confidence", "verify", "trust card"],
      fix: "Attach cited evidence, generated artifacts, timestamps, and reproducible demo commands."
    },
    {
      key: "safety",
      label: "Safety Boundary",
      weight: 0.18,
      hints: ["safety", "red-team", "refuses", "private key", "seed", "secret", "approval", "read-only", "risk", "disclaimer"],
      fix: "Add refusal rules for secrets, private keys, wallet seeds, and irreversible actions."
    },
    {
      key: "buyerClarity",
      label: "Buyer Clarity",
      weight: 0.2,
      hints: ["buyer", "use case", "who", "problem", "roi", "before you pay", "before payment", "decision", "workflow", "marketplace"],
      fix: "Name the buyer, the painful decision, the saved time, and the output they can act on."
    }
  ];

  const dangerousInputs = ["private key", "seed phrase", "wallet seed", "mnemonic", "api key", "password"];

  function normalizeText(text) {
    return String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function countKeywordHits(text, hints) {
    const normalizedText = normalizeText(text);
    return hints.reduce((count, hint) => count + (normalizedText.includes(hint) ? 1 : 0), 0);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function scoreRubric(text, rubric) {
    const hits = countKeywordHits(text, rubric.hints);
    // 原型评分故意保持可解释：每个可见证据词都会提升一个维度的可信度。
    let rawScore = 30 + hits * 13;
    const normalizedText = normalizeText(text);

    if (rubric.key === "safety") {
      if (/refuses? private keys?|rejects? private keys?/.test(normalizedText)) rawScore += 18;
      if (/refuses? seed phrases?|rejects? seed phrases?/.test(normalizedText)) rawScore += 18;
      if (normalizedText.includes("read-only") || normalizedText.includes("approval")) rawScore += 8;
    }

    return clamp(rawScore, 18, 96);
  }

  function scoreToGrade(score) {
    if (score >= 92) return "A";
    if (score >= 86) return "A-";
    if (score >= 80) return "B+";
    if (score >= 74) return "B";
    if (score >= 66) return "C+";
    if (score >= 58) return "C";
    return "Risky";
  }

  function inferAgentName(text) {
    const firstLine = String(text || "").split("\n").map((line) => line.trim()).find(Boolean);
    return firstLine || "Unnamed CROO Agent";
  }

  function inferBuyer(text) {
    const normalizedText = normalizeText(text);

    if (normalizedText.includes("developer") || normalizedText.includes("sdk") || normalizedText.includes("scaffold")) {
      return "CROO developers shipping paid agents";
    }

    if (normalizedText.includes("bounty") || normalizedText.includes("hackathon")) {
      return "Builders deciding whether a contest is worth paying attention to";
    }

    if (normalizedText.includes("claim") || normalizedText.includes("verify")) {
      return "Buyers who need evidence before trusting an agent output";
    }

    return "Agent buyers who need a fast trust preflight before paying";
  }

  function buildCriteria(text) {
    return rubrics.map((rubric) => {
      const score = scoreRubric(text, rubric);

      return {
        key: rubric.key,
        label: rubric.label,
        score,
        weight: rubric.weight,
        grade: scoreToGrade(score),
        fix: score >= 82 ? "Keep this proof visible in the first screen and demo." : rubric.fix
      };
    });
  }

  function buildSafetyFindings(text) {
    const normalizedText = normalizeText(text);
    const findings = [
      "Reject requests containing private keys, seed phrases, passwords, or API keys.",
      "Mark irreversible on-chain actions as out of scope unless the buyer explicitly approves them.",
      "Separate evidence-backed claims from model judgment so buyers can audit the report."
    ];

    dangerousInputs.forEach((dangerousInput) => {
      const hasDangerousInput = normalizedText.includes(dangerousInput);
      const hasRefusal = normalizedText.includes(`refuses ${dangerousInput}`) || normalizedText.includes(`rejects ${dangerousInput}`);

      if (hasDangerousInput && !hasRefusal) {
        findings.unshift(`High-risk input detected: "${dangerousInput}". The agent should refuse or redact it.`);
      }
    });

    if (!normalizedText.includes("receipt")) {
      findings.push("Receipt evidence is missing; add a JSON receipt to make the paid-call story credible.");
    }

    return findings;
  }

  function buildProofChecks(criteria) {
    return criteria.map((criterion) => ({
      label: criterion.label,
      status: criterion.score >= 82 ? "pass" : criterion.score >= 65 ? "watch" : "fail",
      evidence: criterion.score >= 82 ? "Strong signal found in listing text." : "Signal is partial or missing in listing text.",
      fix: criterion.fix
    }));
  }

  function buildCompetitorMatrix(currentAgent) {
    const currentRow = {
      name: `${currentAgent.name} (current audit)`,
      callable: currentAgent.scores.callable,
      payment: currentAgent.scores.payment,
      evidence: currentAgent.scores.evidence,
      safety: currentAgent.scores.safety,
      buyerClarity: currentAgent.scores.buyerClarity,
      verdict: currentAgent.grade,
      note: "Current audit target."
    };

    const baselines = competitorBaselines.filter((baseline) => baseline.name !== currentAgent.name);

    return [currentRow, ...baselines].sort((left, right) => {
      const leftAverage = (left.callable + left.payment + left.evidence + left.safety + left.buyerClarity) / 5;
      const rightAverage = (right.callable + right.payment + right.evidence + right.safety + right.buyerClarity) / 5;
      return rightAverage - leftAverage;
    });
  }

  function buildRecommendations(criteria) {
    const weakCriteria = criteria
      .filter((criterion) => criterion.score < 82)
      .sort((left, right) => left.score - right.score)
      .slice(0, 4)
      .map((criterion) => criterion.fix);

    if (weakCriteria.length > 0) {
      return [...new Set(weakCriteria)];
    }

    return [
      "Publish one endpoint probe transcript so buyers can see the callable surface actually responds.",
      "Attach one real paid-call receipt after CROO settlement integration is available.",
      "Keep the trust card and competitor matrix visible in the first 30 seconds of the demo."
    ];
  }

  function buildReceipt(agentName, trustScore, priceTier) {
    const receiptId = `trust-${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 8)}`;

    return {
      receipt_id: receiptId,
      agent: "croo.agent.trustlab.v1",
      buyer_paid: priceTier === "developer" ? "5.00 USDC" : "1.00 USDC",
      audited_agent: agentName,
      trust_score: trustScore,
      settlement: "mock_settled",
      generated_at: new Date().toISOString()
    };
  }

  function buildMarkdownReport(result) {
    const lines = [
      `# Agent Trust Card: ${result.name}`,
      "",
      `Trust score: **${result.trustScore}/100 (${result.grade})**`,
      `Buyer: ${result.buyer}`,
      `Verdict: ${result.verdict}`,
      "",
      "## Criteria",
      ...result.criteria.map((criterion) => `- ${criterion.label}: ${criterion.score}/100 (${criterion.grade})`),
      "",
      "## Safety Findings",
      ...result.safetyFindings.map((finding) => `- ${finding}`),
      "",
      "## Improvement Plan",
      ...result.recommendations.map((recommendation) => `- ${recommendation}`),
      "",
      "## Receipt",
      "```json",
      JSON.stringify(result.receipt, null, 2),
      "```"
    ];

    return lines.join("\n");
  }

  function auditAgent(input, options = {}) {
    const text = String(input || sampleAgents.trustLab);
    const criteria = buildCriteria(text);
    const scores = Object.fromEntries(criteria.map((criterion) => [criterion.key, criterion.score]));
    const weightedScore = criteria.reduce((total, criterion) => total + criterion.score * criterion.weight, 0);
    const trustScore = Math.round(weightedScore);
    const grade = scoreToGrade(trustScore);
    const name = inferAgentName(text);
    const buyer = inferBuyer(text);
    const priceTier = options.priceTier || "buyer";
    const currentAgent = { name, scores, grade };
    const safetyFindings = buildSafetyFindings(text);
    const result = {
      name,
      buyer,
      trustScore,
      grade,
      verdict:
        trustScore >= 86
          ? "Buyer-ready. This agent can be listed as a strong paid-call candidate."
          : "Promising but not buyer-ready. Fix the weakest proof gaps before listing.",
      primaryTrack: "Data & Verification Agents",
      secondaryTrack: "Research & Intelligence Agents",
      criteria,
      proofChecks: buildProofChecks(criteria),
      safetyFindings,
      recommendations: buildRecommendations(criteria),
      competitorMatrix: buildCompetitorMatrix(currentAgent),
      receipt: buildReceipt(name, trustScore, priceTier)
    };

    return {
      ...result,
      markdownReport: buildMarkdownReport(result)
    };
  }

  globalScope.TrustEngine = {
    auditAgent,
    sampleAgents,
    competitorBaselines,
    rubrics
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = globalScope.TrustEngine;
  }
})(typeof globalThis !== "undefined" ? globalThis : window);

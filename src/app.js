const elements = {
  form: document.querySelector("#trust-form"),
  input: document.querySelector("#agent-input"),
  resetButton: document.querySelector("#reset-button"),
  copyButton: document.querySelector("#copy-button"),
  reportButton: document.querySelector("#report-button"),
  receiptButton: document.querySelector("#receipt-button"),
  trustScore: document.querySelector("#trust-score"),
  trustGrade: document.querySelector("#trust-grade"),
  scoreRing: document.querySelector("#score-ring"),
  agentName: document.querySelector("#agent-name"),
  buyerLine: document.querySelector("#buyer-line"),
  verdictLine: document.querySelector("#verdict-line"),
  criteriaGrid: document.querySelector("#criteria-grid"),
  proofList: document.querySelector("#proof-list"),
  safetyList: document.querySelector("#safety-list"),
  recommendationList: document.querySelector("#recommendation-list"),
  competitorTable: document.querySelector("#competitor-table"),
  agentContract: document.querySelector("#agent-contract"),
  receiptPreview: document.querySelector("#receipt-preview"),
  stateDump: document.querySelector("#state-dump")
};

const baseState = {
  input: window.TrustEngine.sampleAgents.trustLab,
  result: null
};

let state = structuredClone(baseState);

function renderList(container, items) {
  container.innerHTML = "";

  items.forEach((item) => {
    const listItem = document.createElement("li");
    listItem.textContent = item;
    container.appendChild(listItem);
  });
}

function renderCriteria(criteria) {
  elements.criteriaGrid.innerHTML = "";

  criteria.forEach((criterion) => {
    const card = document.createElement("article");
    card.className = "criterion-card";
    card.innerHTML = `
      <div>
        <strong>${criterion.label}</strong>
        <span>${criterion.fix}</span>
      </div>
      <b>${criterion.score}</b>
    `;
    elements.criteriaGrid.appendChild(card);
  });
}

function renderProofChecks(proofChecks) {
  elements.proofList.innerHTML = "";

  proofChecks.forEach((check) => {
    const listItem = document.createElement("li");
    listItem.className = `proof-item proof-item--${check.status}`;
    listItem.innerHTML = `
      <span>${check.status}</span>
      <div>
        <strong>${check.label}</strong>
        <p>${check.evidence}</p>
      </div>
    `;
    elements.proofList.appendChild(listItem);
  });
}

function renderCompetitors(rows) {
  const body = rows
    .map(
      (row) => `
        <tr>
          <th>${row.name}</th>
          <td>${row.callable}</td>
          <td>${row.payment}</td>
          <td>${row.evidence}</td>
          <td>${row.safety}</td>
          <td>${row.buyerClarity}</td>
          <td><strong>${row.verdict}</strong></td>
        </tr>
      `
    )
    .join("");

  elements.competitorTable.innerHTML = `
    <thead>
      <tr>
        <th>Agent</th>
        <th>Callable</th>
        <th>Payment</th>
        <th>Evidence</th>
        <th>Safety</th>
        <th>Buyer</th>
        <th>Grade</th>
      </tr>
    </thead>
    <tbody>${body}</tbody>
  `;
}

function buildAgentContract(result) {
  return {
    name: "croo.agent.trustlab.v1",
    price: {
      buyer_preflight: "1 USDC",
      developer_red_team: "5 USDC"
    },
    primary_track: result.primaryTrack,
    secondary_track: result.secondaryTrack,
    input: {
      agent_listing_or_readme: "string",
      optional_endpoint: "string",
      price_tier: "buyer | developer"
    },
    output: {
      trust_score: "0-100",
      grade: "A | A- | B+ | B | C+ | C | Risky",
      proof_checks: "callable/payment/evidence/safety/buyer clarity",
      safety_findings: "red-team findings",
      competitor_matrix: "ranked comparison",
      markdown_report: "portable trust report",
      receipt: "paid-call receipt json"
    }
  };
}

function render() {
  if (!state.result) {
    state.result = window.TrustEngine.auditAgent(state.input);
  }

  const result = state.result;
  elements.input.value = state.input;
  elements.trustScore.textContent = String(result.trustScore);
  elements.trustGrade.textContent = result.grade;
  elements.scoreRing.style.background = `conic-gradient(var(--green) ${result.trustScore * 3.6}deg, #dbe5dd 0deg)`;
  elements.agentName.textContent = result.name;
  elements.buyerLine.textContent = result.buyer;
  elements.verdictLine.textContent = result.verdict;
  renderCriteria(result.criteria);
  renderProofChecks(result.proofChecks);
  renderList(elements.safetyList, result.safetyFindings);
  renderList(elements.recommendationList, result.recommendations);
  renderCompetitors(result.competitorMatrix);
  elements.agentContract.textContent = JSON.stringify(buildAgentContract(result), null, 2);
  elements.receiptPreview.textContent = JSON.stringify(result.receipt, null, 2);
  elements.stateDump.textContent = JSON.stringify(state, null, 2);

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function updateFromForm() {
  state.input = elements.input.value;
  state.result = window.TrustEngine.auditAgent(state.input);
  render();
}

function downloadText(filename, text, type) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

document.querySelectorAll(".sample-chip").forEach((button) => {
  button.addEventListener("click", () => {
    state.input = window.TrustEngine.sampleAgents[button.dataset.sample];
    state.result = window.TrustEngine.auditAgent(state.input);
    render();
  });
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  updateFromForm();
});

elements.input.addEventListener("input", () => {
  state.input = elements.input.value;
  elements.stateDump.textContent = JSON.stringify({ ...state, result: "Run audit to refresh report" }, null, 2);
});

elements.resetButton.addEventListener("click", () => {
  state = structuredClone(baseState);
  render();
});

elements.copyButton.addEventListener("click", async () => {
  // 某些浏览器会限制剪贴板权限；失败时用下载报告兜底，现场演示不会卡住。
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(state.result.markdownReport);
    } catch (error) {
      downloadText("agent-trust-card.md", state.result.markdownReport, "text/markdown");
    }
  } else {
    downloadText("agent-trust-card.md", state.result.markdownReport, "text/markdown");
  }

  elements.copyButton.title = "Copied";
  setTimeout(() => {
    elements.copyButton.title = "Copy report";
  }, 900);
});

elements.reportButton.addEventListener("click", () => {
  downloadText("agent-trust-card.md", state.result.markdownReport, "text/markdown");
});

elements.receiptButton.addEventListener("click", () => {
  downloadText("trustlab-receipt.json", JSON.stringify(state.result.receipt, null, 2), "application/json");
});

render();

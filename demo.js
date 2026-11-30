const scenario = document.querySelector("#scenario");
const rows = [...document.querySelectorAll("#results li")];
const meterSegments = [...document.querySelectorAll(".check-meter span")];
const summary = document.querySelector("#demo-status");
const passingMessages = rows.map(row => row.querySelector("small").textContent);

const issues = {
  ready: {},
  timing: {
    1: "Audio starts after the visible instruction.",
    2: "A spoken instruction is missing from the captions."
  },
  visual: {
    0: "Several frames are too blurry to assess.",
    3: "The expected return phase is missing."
  }
};

scenario.addEventListener("change", () => {
  const failures = issues[scenario.value];
  rows.forEach((row, index) => {
    const issue = failures[index];
    meterSegments[index].classList.toggle("needs-review", Boolean(issue));
    row.classList.toggle("needs-review", Boolean(issue));
    row.querySelector(".result-state").textContent = issue ? "Review" : "Pass";
    row.querySelector("small").textContent = issue ?? passingMessages[index];
  });
  const reviewCount = Object.keys(failures).length;
  summary.textContent = reviewCount
    ? `${reviewCount} of ${rows.length} sample checks need review.`
    : `${rows.length} of ${rows.length} sample checks passed.`;
});

const navigation = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const link = document.querySelector(`nav a[href="#${entry.target.id}"]`);
    if (entry.isIntersecting) {
      document.querySelector("nav [aria-current]")?.removeAttribute("aria-current");
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}, {rootMargin: "-18% 0px -60%"});

document.querySelectorAll("#work, #agentic, #experience, #skills").forEach(section => navigation.observe(section));

const agentScenario = document.querySelector("#agent-scenario");
const runButton = document.querySelector("#agent-run");
const runStatus = document.querySelector("#agent-status");
const runOutput = document.querySelector("#agent-output");
const stages = [...document.querySelectorAll(".agent-stages li")];
const examples = {
  contract: [
    "Claude Code · Trace the changed response field to its consumers and the OpenAPI contract.",
    "Codex · Draft a contract assertion for the previously required field.",
    "Cursor · Review the assertion against the consumer fixture. The fixture still expects the field.",
    "Release blocked · Resolve the contract mismatch and rerun the gate."
  ],
  ui: [
    "Claude Code · Map the updated patient workflow and identify the affected browser paths.",
    "Codex · Draft a focused Playwright regression check for successful completion.",
    "Cursor · Review user-facing assertions and reuse the existing patient fixture.",
    "Ready for review · The sample browser and component checks pass."
  ],
  flaky: [
    "Claude Code · Inspect the failure context and isolate the intermittent wait.",
    "Codex · Replace the fixed delay with a condition tied to visible page state.",
    "Cursor · Review the locator and confirm the assertion still checks the intended behavior.",
    "Hold for evidence · Require repeated clean runs before lifting the gate."
  ]
};

const verdict = document.querySelector("#agent-verdict");
const assessments = {
  contract: {score: 35, verdict: "Hold", evidence: ["Required response field changed", "Consumer fixture depends on the field", "Contract gate failed"]},
  ui: {score: 92, verdict: "Ship", evidence: ["Patient path exercised", "Sample browser check passed", "Sample component check passed"]},
  flaky: {score: 62, verdict: "Hold", evidence: ["Intermittent wait isolated", "Condition-based assertion proposed", "Repeat-run evidence pending"]}
};

runButton.addEventListener("click", async () => {
  const messages = examples[agentScenario.value];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  runButton.disabled = true;
  agentScenario.disabled = true;
  runOutput.replaceChildren();
  verdict.hidden = true;
  stages.forEach(stage => stage.removeAttribute("data-state"));

  for (const [index, stage] of stages.entries()) {
    stage.dataset.state = "running";
    runStatus.textContent = stage.textContent + "…";
    if (!reduceMotion) await new Promise(resolve => setTimeout(resolve, 420));
    const line = document.createElement("li");
    line.textContent = messages[index];
    runOutput.append(line);
    stage.dataset.state = "done";
  }

  const result = assessments[agentScenario.value];
  verdict.querySelector("#agent-confidence").textContent = `Simulated confidence: ${result.score}/100`;
  verdict.querySelector("meter").value = result.score;
  verdict.querySelector("#release-verdict").textContent = `Verdict: ${result.verdict}`;
  verdict.querySelector("ul").replaceChildren(...result.evidence.map(item => {
    const line = document.createElement("li");
    line.textContent = item;
    return line;
  }));
  verdict.hidden = false;
  runStatus.textContent = `Simulation complete. ${result.verdict}.`;
  runButton.textContent = "Run again";
  agentScenario.disabled = false;
  runButton.disabled = false;
});

const scenario = document.querySelector("#scenario");
const rows = [...document.querySelectorAll("#results li")];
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
    row.classList.toggle("needs-review", Boolean(issue));
    row.querySelector(".result-state").textContent = issue ? "Review" : "Pass";
    row.querySelector("small").textContent = issue ?? passingMessages[index];
  });
  const reviewCount = Object.keys(failures).length;
  summary.textContent = reviewCount
    ? `${reviewCount} of ${rows.length} sample checks need review.`
    : `${rows.length} of ${rows.length} sample checks passed.`;
});

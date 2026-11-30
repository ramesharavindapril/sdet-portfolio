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

document.querySelectorAll("#work, #experience, #skills").forEach(section => navigation.observe(section));

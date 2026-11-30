import {openDialog, wireDialog} from "./recruiter.js";

const palette = document.querySelector("#command-dialog");
const search = document.querySelector("#command-search");
const results = document.querySelector("#command-results");
const skim = document.querySelector("#skim-toggle");
const tour = document.querySelector("#tour-start");

const jump = id => {
  if (skim.getAttribute("aria-pressed") === "true") skim.click();
  location.hash = id;
  const section = document.getElementById(id);
  section.scrollIntoView();
  section.tabIndex = -1;
  section.focus({preventScroll: true});
};

const commands = [
  ...[["Home", "hero"], ["StreamGuard", "work"], ["Testing 2.0", "testing"], ["Agentic workflow", "agentic"],
    ["Experience", "experience"], ["Skills", "skills"], ["AI twin", "twin"], ["Contact", "contact"]]
    .map(([name, id]) => ({name, action: () => jump(id)})),
  {name: "Start guided tour", available: () => !tour.disabled, action: () => {
    if (skim.getAttribute("aria-pressed") === "true") skim.click();
    tour.click();
  }},
  {name: "Toggle skim mode", action: () => skim.click()},
  {name: "Open résumé PDF", action: () => window.open("assets/Ramesh_Aravind_Senior_SDET.pdf", "_blank", "noopener")},
  {name: "Email me", action: () => { location.href = document.querySelector('a[href^="mailto:"]').href; }}
];

function match(name, query) {
  name = name.toLowerCase();
  if (name.includes(query)) return 100 - name.indexOf(query);
  let position = -1;
  for (const letter of query) {
    position = name.indexOf(letter, position + 1);
    if (position < 0) return 0;
  }
  return 1;
}
function renderCommands() {
  const query = search.value.toLowerCase().trim();
  const matches = commands.filter(command => !command.available || command.available())
    .map(command => ({command, score: match(command.name, query)}))
    .filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  results.replaceChildren(...matches.map(({command}) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = command.name;
    button.addEventListener("click", () => {
      palette.close();
      palette.addEventListener("close", command.action, {once: true});
    });
    row.append(button);
    return row;
  }));
  document.querySelector("#command-empty").hidden = matches.length > 0;
}
function showPalette() {
  if (palette.open || document.querySelector("dialog[open]")) return;
  search.value = "";
  renderCommands();
  openDialog(palette);
}
wireDialog(palette);
search.addEventListener("input", renderCommands);
document.querySelector("#command-open").addEventListener("click", showPalette);
document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    showPalette();
  }
});
palette.addEventListener("keydown", event => {
  const buttons = [...results.querySelectorAll("button")];
  const index = buttons.indexOf(document.activeElement);
  if (event.key === "Enter" && document.activeElement === search && buttons[0]) {
    event.preventDefault();
    buttons[0].click();
  }
  if (!["ArrowDown", "ArrowUp"].includes(event.key) || !buttons.length) return;
  event.preventDefault();
  const direction = event.key === "ArrowDown" ? 1 : -1;
  const options = [search, ...buttons];
  options[(index + 1 + direction + options.length) % options.length].focus();
});

const theme = document.querySelector("#theme-toggle");
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
function setTheme(mode) {
  document.documentElement.dataset.theme = mode;
  theme.setAttribute("aria-pressed", String(mode === "light"));
}
const savedTheme = localStorage.getItem("portfolio-theme");
setTheme(savedTheme ?? (systemTheme.matches ? "dark" : "light"));
systemTheme.addEventListener("change", event => {
  if (!localStorage.getItem("portfolio-theme")) setTheme(event.matches ? "dark" : "light");
});
theme.addEventListener("click", () => {
  const mode = theme.getAttribute("aria-pressed") === "true" ? "dark" : "light";
  setTheme(mode);
  localStorage.setItem("portfolio-theme", mode);
});

const toast = document.querySelector("#pitch-status");
let dismissToast;
document.querySelector("#copy-pitch").addEventListener("click", async () => {
  const pitch = [
    "Ramesh Aravind · Senior SDET, Bengaluru",
    "Playwright, TypeScript, GitHub Actions and AI-assisted QA",
    "Cut regression detection from four days to under 30 minutes and automated 34 video QA checks."
  ].join("\n");
  toast.hidden = false;
  try {
    await navigator.clipboard.writeText(pitch);
    toast.textContent = "Pitch copied.";
  } catch {
    toast.textContent = pitch;
  }
  clearTimeout(dismissToast);
  if (toast.textContent === "Pitch copied.") dismissToast = setTimeout(() => { toast.hidden = true; }, 3000);
});

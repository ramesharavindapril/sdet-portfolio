const answer = document.querySelector("#twin-answer");
const input = document.querySelector("#twin-question");
let knowledge;

export async function getAnswer(question) {
  knowledge ??= fetch("assets/twin-knowledge.json")
    .then(response => { if (!response.ok) throw new Error("Knowledge unavailable"); return response.json(); })
    .catch(error => { knowledge = undefined; throw error; });
  const query = question.toLowerCase().trim();
  const ranked = (await knowledge).map(entry => ({
    answer: entry.answer,
    score: entry.keywords.reduce((score, word) => score + (query.includes(word) ? word.length : 0), 0)
  })).sort((left, right) => right.score - left.score);
  return ranked[0]?.score ? ranked[0].answer : "Try asking about StreamGuard, Playwright, AI-generated code, or the roles I’m looking for.";
}

let pending = 0;
async function respond(question) {
  const request = ++pending;
  input.value = question;
  answer.textContent = "Looking up the résumé…";
  try {
    const result = await getAnswer(question);
    if (request === pending) answer.textContent = result;
  } catch {
    if (request === pending) answer.textContent = "Résumé answers are temporarily unavailable.";
  }
}
document.querySelectorAll(".twin-suggestions button").forEach(button =>
  button.addEventListener("click", () => void respond(button.textContent)));
document.querySelector("#twin-form").addEventListener("submit", event => {
  event.preventDefault();
  if (input.value.trim()) void respond(input.value);
});

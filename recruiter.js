const reduced = matchMedia("(prefers-reduced-motion: reduce)");

export function openDialog(dialog) {
  const trigger = document.activeElement;
  dialog.addEventListener("close", () => trigger.focus(), {once: true});
  dialog.showModal();
}

export function wireDialog(dialog) {
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const items = [...dialog.querySelectorAll("button:not(:disabled), input, a[href], video[controls]")].filter(item => item.getClientRects().length);
    const end = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement === end) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0]).focus();
    }
  });
}

const intro = document.querySelector("#intro-dialog");
const introMedia = document.querySelector("#intro-media");
wireDialog(intro);
let introLoaded = false;
const speechButton = document.querySelector("#avatar-speech");
const avatarStatus = document.querySelector("#avatar-status");
const portrait = document.querySelector("#speaking-avatar");
const avatarClip = new Audio();
avatarClip.preload = "none";
avatarClip.src = document.querySelector("#avatar-audio-link").href;
let playback = 0;

function stopSpeech(message = "Hear my 27-second introduction.") {
  playback++;
  avatarClip.pause();
  if (avatarClip.readyState > 0) avatarClip.currentTime = 0;
  portrait.classList.remove("speaking");
  speechButton.textContent = "Hear introduction again";
  avatarStatus.textContent = message;
}

function speakIntro() {
  document.dispatchEvent(new Event("portfolio:avatar-speech"));
  const attempt = ++playback;
  speechButton.textContent = "Stop speaking";
  avatarStatus.textContent = "Starting spoken introduction…";
  avatarClip.play().then(() => {
    if (attempt !== playback) return;
    portrait.classList.add("speaking");
    avatarStatus.textContent = "Speaking · Ramesh’s cloned voice";
  }).catch(() => {
    if (attempt === playback) stopSpeech("Playback was unavailable here. Open the audio separately to listen.");
  });
}

avatarClip.addEventListener("ended", () => stopSpeech());
speechButton.addEventListener("click", () => {
  if (speechButton.textContent === "Stop speaking") stopSpeech();
  else speakIntro();
});
document.addEventListener("portfolio:narration", () => {
  if (!avatarClip.paused) stopSpeech();
});
document.querySelector("#meet").addEventListener("click", async () => {
  openDialog(intro);
  speakIntro();
  if (introLoaded) return;
  introLoaded = true;
  const media = await fetch("assets/media.json").then(response => response.json()).catch(() => ({}));
  if (!media.intro) return;
  const video = document.createElement("video");
  video.controls = true;
  video.preload = "none";
  video.width = 960;
  video.height = 540;
  video.setAttribute("aria-label", "Ramesh Aravind introduction");
  if (media.poster) video.poster = "assets/video/intro-poster.jpg";
  if (media.captions) {
    const captions = document.createElement("track");
    Object.assign(captions, {kind: "captions", srclang: "en", label: "English", src: "assets/video/intro.vtt"});
    video.append(captions);
  }
  video.addEventListener("error", () => { introMedia.textContent = "Intro video unavailable."; });
  video.src = "assets/video/intro.mp4";
  video.addEventListener("play", () => { stopSpeech(); });
  introMedia.replaceChildren(video);
  introMedia.hidden = false;
});
intro.addEventListener("close", () => {
  stopSpeech();
  intro.querySelector("video")?.pause();
});

const skim = document.querySelector("#skim-toggle");
function setSkim(active) {
  if (active) document.dispatchEvent(new Event("portfolio:skim"));
  document.body.classList.toggle("skim", active);
  skim.setAttribute("aria-pressed", String(active));
  document.querySelector("#skim-summary").hidden = !active;
  localStorage.setItem("portfolio-skim", String(active));
  if (!reduced.matches) document.querySelector(active ? ".metrics" : "#hero").animate(
    [{opacity: .55, transform: "translateY(6px)"}, {opacity: 1, transform: "none"}], {duration: 240}
  );
}
skim.addEventListener("click", () => {
  setSkim(skim.getAttribute("aria-pressed") !== "true");
  window.scrollTo({top: 0, behavior: "instant"});
});
if (localStorage.getItem("portfolio-skim") === "true") setSkim(true);

const chips = [...document.querySelectorAll("[data-fit]")];
const fitGroups = [...document.querySelectorAll("#projects, .job ul, .skill-grid")]
  .map(parent => ({parent, items: [...parent.children]}));
const matches = (item, fit) => item.dataset.tags?.split(" ").includes(fit);
for (const chip of chips) {
  chip.addEventListener("click", () => {
    const fit = chip.getAttribute("aria-pressed") === "true" ? "" : chip.dataset.fit;
    for (const option of chips) option.setAttribute("aria-pressed", String(option.dataset.fit === fit));
    for (const {parent, items} of fitGroups) {
      const sorted = fit ? [...items.filter(item => matches(item, fit)), ...items.filter(item => !matches(item, fit))] : items;
      for (const item of sorted) {
        item.classList.toggle("fit-match", Boolean(fit && matches(item, fit)));
        parent.append(item);
      }
    }
    document.querySelector("#fit-status").textContent = fit ? `Prioritized for ${chip.textContent}.` : "Default order restored.";
  });
}

const pipeline = document.querySelector(".pipeline-demo");
let watching = false;
function updatePipeline() {
  const top = pipeline.getBoundingClientRect().top;
  const step = reduced.matches ? 2 : Math.max(0, Math.min(2, Math.floor((innerHeight * .83 - top) / (innerHeight * .16))));
  pipeline.style.setProperty("--gate-position", `${step * 25}%`);
  pipeline.querySelectorAll("li").forEach((gate, index) => {
    gate.dataset.gate = index === 2 && step === 2 ? "blocked" : index <= step ? "reached" : "pending";
  });
}
new IntersectionObserver(([entry]) => {
  if (watching) window.removeEventListener("scroll", updatePipeline);
  watching = entry.isIntersecting;
  if (watching) {
    window.addEventListener("scroll", updatePipeline, {passive: true});
    updatePipeline();
  }
}).observe(pipeline);
reduced.addEventListener("change", updatePipeline);
updatePipeline();

const guide = document.querySelector("#portfolio-guide");
const dismiss = document.querySelector("#guide-dismiss");
const avatar = document.querySelector("#guide-avatar");
const body = avatar.querySelector(".guide-body");
const label = avatar.querySelector(".guide-label");
const status = document.querySelector("#guide-status");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const audio = new Audio();
const introVideo = document.querySelector("#intro-video");
audio.preload = "none";

let sections = [];
let muted = avatar.getAttribute("aria-pressed") === "true";
let current;
let pending;
let speaking;
let utterance;
let playback = 0;
let timer;
let frame;
let shake;
let lastShake = -Infinity;
let lastY = scrollY;

function stopVoice() {
  playback++;
  clearTimeout(timer);
  audio.pause();
  if (audio.readyState > 0) audio.currentTime = 0;
  if (utterance) {
    utterance = undefined;
    window.speechSynthesis.cancel();
  }
  speaking = undefined;
  avatar.classList.remove("guide-speaking");
}

function markSpeaking(section) {
  avatar.classList.add("guide-speaking");
  status.textContent = `Speaking · ${section.title}`;
}

function browserVoice(section, token) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    stopVoice();
    status.textContent = "Section audio is unavailable.";
    return;
  }
  const speech = new SpeechSynthesisUtterance(section.text);
  speech.lang = "en-IN";
  utterance = speech;
  speech.onstart = () => { if (token === playback) markSpeaking(section); };
  speech.onend = () => { if (token === playback) stopVoice(); };
  speech.onerror = () => {
    if (token === playback) {
      stopVoice();
      status.textContent = "Section audio is unavailable.";
    }
  };
  window.speechSynthesis.speak(speech);
}

function speak(section) {
  if (muted || !section || speaking === section || !introVideo.paused) return;
  stopVoice();
  const token = playback;
  pending = undefined;
  speaking = section;
  audio.src = `${section.audio}?v=companion`;
  audio.play().then(() => {
    if (token === playback) markSpeaking(section);
  }).catch(error => {
    if (token !== playback) return;
    if (error.name === "NotAllowedError") {
      pending = section;
      stopVoice();
      status.textContent = "Interact with the page to allow narration.";
    } else {
      browserVoice(section, token);
    }
  });
}

function stumble() {
  const now = performance.now();
  if (motion.matches || now - lastShake < 650) return;
  lastShake = now;
  shake?.cancel();
  avatar.classList.add("guide-stumbling");
  shake = body.animate([
    {transform: "none"},
    {transform: "translate(-8px, -4px) rotate(-23deg)", offset: .18},
    {transform: "translate(8px, -11px) rotate(25deg)", offset: .34},
    {transform: "translate(-6px, 0) rotate(-18deg)", offset: .53},
    {transform: "translate(3px, -3px) rotate(9deg)", offset: .75},
    {transform: "none"}
  ], {duration: 570, easing: "ease-out"});
  shake.onfinish = () => avatar.classList.remove("guide-stumbling");
}

function activeSection() {
  const threshold = innerHeight * .4;
  const visible = sections.filter(section => section.element?.getClientRects().length)
    .map(section => ({section, top: section.element.getBoundingClientRect().top}));
  return visible.filter(item => item.top <= threshold)
    .sort((left, right) => right.top - left.top)[0]?.section ?? visible[0]?.section;
}

function updateScroll() {
  frame = undefined;
  const y = scrollY;
  if (y > lastY + 1) stumble();
  lastY = y;
  const section = activeSection();
  if (section === current) return;
  current = section;
  pending = undefined;
  clearTimeout(timer);
  if (!muted && section) timer = setTimeout(() => speak(section), 320);
}

function requestTracking() {
  frame ??= requestAnimationFrame(updateScroll);
}

window.addEventListener("scroll", requestTracking, {passive: true});
window.addEventListener("resize", requestTracking);
document.addEventListener("portfolio:skim", requestTracking);
document.addEventListener("click", event => {
  if (!avatar.contains(event.target) && pending) speak(pending);
});
document.addEventListener("keydown", event => {
  if (!avatar.contains(event.target) && !event.repeat && !["Escape", "Tab"].includes(event.key) && pending) speak(pending);
});

avatar.addEventListener("click", () => {
  muted = !muted;
  avatar.setAttribute("aria-pressed", String(muted));
  avatar.setAttribute("aria-label", muted ? "Unmute portfolio narration" : "Mute portfolio narration");
  label.textContent = muted ? "Catch me to unmute me" : "Catch me to mute me";
  if (muted) {
    pending = undefined;
    stopVoice();
    status.textContent = "Narration muted.";
  } else {
    status.textContent = "Narration unmuted.";
    speak(current);
  }
});

introVideo.addEventListener("play", () => {
  pending = undefined;
  stopVoice();
  status.textContent = "";
});
dismiss?.addEventListener("click", () => {
  muted = true;
  pending = undefined;
  stopVoice();
  guide.hidden = true;
});
audio.addEventListener("ended", stopVoice);
motion.addEventListener("change", () => {
  if (!motion.matches) return;
  shake?.cancel();
  avatar.classList.remove("guide-stumbling");
});
fetch("assets/narration.json?v=roaming")
  .then(response => response.json())
  .then(items => {
    sections = items.map(item => ({...item, element: document.getElementById(item.id)}));
    requestTracking();
  })
  .catch(() => { status.textContent = "Section narration could not load."; });

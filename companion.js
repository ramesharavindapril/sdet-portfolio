const avatar = document.querySelector("#guide-avatar");
const guide = document.querySelector("#portfolio-guide");
const panel = document.querySelector("#guide-panel");
const invitation = document.querySelector("#guide-invitation");
const closeButton = document.querySelector("#guide-close");
const buttons = [...document.querySelectorAll("[data-guide]")];
const sectionLabel = document.querySelector("#guide-section");
const listen = document.querySelector("#guide-listen");
const pause = document.querySelector("#guide-pause");
const stop = document.querySelector("#guide-stop");
const mute = document.querySelector("#guide-mute");
const follow = document.querySelector("#guide-follow");
const status = document.querySelector("#guide-status");
const audioLink = document.querySelector("#guide-audio");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const audio = new Audio();
audio.preload = "none";

const content = fetch("assets/narration.json?v=companion")
  .then(response => response.json())
  .then(items => new Map(items.map(item => [item.id, item])))
  .catch(() => new Map());

const sections = buttons.map(button => ({
  id: button.dataset.guide,
  element: document.getElementById(button.dataset.guide),
  title: button.textContent
}));
let current = sections[0];
let playing;
let paused = false;
let muted = false;
let utterance;
let request = 0;
let scheduled;
let targetSection;
let stopTracking;
let animation;
let frame;

function render() {
  avatar.setAttribute("aria-expanded", String(!panel.hidden));
  avatar.setAttribute("aria-label", panel.hidden ? "Open portfolio companion" : "Close portfolio companion");
  const speaking = Boolean(playing && !paused);
  guide.classList.toggle("guide-speaking", speaking);
  listen.hidden = Boolean(playing);
  pause.hidden = stop.hidden = !playing;
  pause.textContent = paused ? "Resume" : "Pause";
  mute.setAttribute("aria-pressed", String(muted));
  sectionLabel.textContent = `Viewing ${current.title}`;
  for (const button of buttons) {
    if (button.dataset.guide === current.id) button.setAttribute("aria-current", "location");
    else button.removeAttribute("aria-current");
  }
}

function stopVoice(message = "") {
  request++;
  clearTimeout(scheduled);
  audio.pause();
  if (audio.readyState > 0) audio.currentTime = 0;
  const speech = utterance;
  utterance = undefined;
  if (speech) window.speechSynthesis.cancel();
  playing = undefined;
  paused = false;
  const restoreListen = [pause, stop].includes(document.activeElement);
  status.textContent = message;
  audioLink.hidden = true;
  render();
  if (restoreListen && !panel.hidden) listen.focus();
}

function setOpen(open, restoreFocus = true) {
  panel.hidden = !open;
  invitation.hidden = true;
  if (open) closeButton.focus();
  else {
    follow.checked = false;
    stopVoice();
    if (restoreFocus) avatar.focus();
  }
  render();
}

function browserVoice(item, token) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    stopVoice("Audio could not play here.");
    audioLink.hidden = false;
    return;
  }
  const speech = new SpeechSynthesisUtterance(item.text);
  speech.lang = "en-IN";
  utterance = speech;
  speech.onstart = () => {
    if (token === request) status.textContent = "Speaking with your browser’s voice.";
  };
  speech.onend = () => { if (token === request) stopVoice("Finished."); };
  speech.onerror = () => {
    if (token !== request) return;
    stopVoice("Audio could not play here.");
    audioLink.hidden = false;
  };
  window.speechSynthesis.speak(speech);
}

async function speak(section) {
  if (muted) return;
  stopVoice();
  const token = request;
  const moveFocus = document.activeElement === listen;
  playing = section;
  status.textContent = `Loading ${section.title} audio…`;
  render();
  if (moveFocus) pause.focus();
  const item = (await content).get(section.id);
  if (token !== request) return;
  if (!item) {
    stopVoice("This section’s audio could not load.");
    return;
  }
  audioLink.href = `${item.audio}?v=companion`;
  audio.src = audioLink.href;
  try {
    await audio.play();
    if (token === request && !paused) status.textContent = `Speaking · ${section.title}`;
  } catch {
    if (token !== request || paused) return;
    browserVoice(item, token);
  }
}

function animateAvatar(direction) {
  if (reducedMotion.matches) return;
  animation?.cancel();
  const distance = Math.min(innerWidth * .32, 235);
  const down = direction > 0;
  const pose = down ? "roll" : "run";
  avatar.dataset.pose = pose;
  const frames = down
    ? [
        {transform: "none", offset: 0},
        {transform: `translate(-${distance * .35}px, -56px) rotate(-30deg)`, offset: .27},
        {transform: `translateX(-${distance}px) rotate(-360deg)`, offset: .64},
        {transform: "rotate(-360deg)", offset: 1}
      ]
    : [
        {transform: "none", offset: 0},
        {transform: `translateX(-${distance}px)`, offset: .48},
        {transform: `translateX(-${distance}px)`, offset: .55},
        {transform: "none", offset: 1}
      ];
  const motion = avatar.animate(frames, {duration: down ? 900 : 1050, easing: "ease-in-out"});
  animation = motion;
  motion.onfinish = () => { if (animation === motion) delete avatar.dataset.pose; };
}

function trackSection() {
  frame = undefined;
  const threshold = innerHeight * .42;
  const visible = sections.filter(section => section.element.getClientRects().length)
    .map(section => ({section, top: section.element.getBoundingClientRect().top}));
  const candidate = visible.filter(item => item.top <= threshold)
    .sort((left, right) => right.top - left.top)[0]?.section ?? visible[0]?.section;
  if (!candidate || current === candidate) return;
  const direction = candidate.element.getBoundingClientRect().top - current.element.getBoundingClientRect().top;
  current = candidate;
  animateAvatar(direction);
  render();
  clearTimeout(scheduled);
  if (!panel.hidden && follow.checked && !muted && !targetSection) {
    scheduled = setTimeout(() => void speak(current), 450);
  }
}

function requestTracking() {
  frame ??= requestAnimationFrame(trackSection);
}

for (const button of buttons) {
  button.addEventListener("click", () => {
    const section = sections.find(item => item.id === button.dataset.guide);
    const skim = document.querySelector("#skim-toggle");
    if (skim.getAttribute("aria-pressed") === "true") skim.click();
    clearTimeout(stopTracking);
    targetSection = section;
    stopTracking = setTimeout(() => { targetSection = undefined; }, 1400);
    section.element.scrollIntoView({behavior: reducedMotion.matches ? "instant" : "smooth", block: "start"});
    if (!muted) void speak(section);
    else status.textContent = `Voice muted · ${section.title}`;
  });
}
avatar.addEventListener("click", () => setOpen(panel.hidden));
closeButton.addEventListener("click", () => setOpen(false));
panel.addEventListener("keydown", event => {
  if (event.key === "Escape") setOpen(false);
});
listen.addEventListener("click", () => void speak(current));
stop.addEventListener("click", () => stopVoice("Stopped."));
pause.addEventListener("click", async () => {
  if (!playing) return;
  if (paused) {
    paused = false;
    if (utterance) window.speechSynthesis.resume();
    else {
      try {
        await audio.play();
      } catch {
        stopVoice("Audio could not resume.");
        return;
      }
    }
    status.textContent = `Speaking · ${playing?.title ?? current.title}`;
  } else {
    paused = true;
    if (utterance) window.speechSynthesis.pause();
    else audio.pause();
    status.textContent = "Paused.";
  }
  render();
});
mute.addEventListener("click", () => {
  muted = !muted;
  if (muted) stopVoice("Voice muted.");
  else { status.textContent = "Voice unmuted."; render(); }
});
follow.addEventListener("change", () => {
  clearTimeout(scheduled);
  if (follow.checked && !muted) void speak(current);
});
audio.addEventListener("ended", () => stopVoice("Finished."));
audioLink.addEventListener("click", () => stopVoice());
window.addEventListener("scroll", requestTracking, {passive: true});
window.addEventListener("resize", requestTracking);
document.addEventListener("portfolio:skim", requestTracking);
document.querySelectorAll("[data-fit]").forEach(button => button.addEventListener("click", requestTracking));
reducedMotion.addEventListener("change", () => {
  if (!reducedMotion.matches) return;
  animation?.cancel();
  delete avatar.dataset.pose;
});
render();
requestTracking();

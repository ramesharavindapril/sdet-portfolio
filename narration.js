const start = document.querySelector("#tour-start");
const controls = document.querySelector("#tour-controls");
const status = document.querySelector("#tour-status");
const pause = document.querySelector("#tour-pause");
const follow = document.querySelector("#tour-follow");
const audio = new Audio();
audio.preload = "none";
let current;
let touring = false;
let request = 0;
let clips = [];

function render() {
  for (const clip of clips) {
    const active = clip === current;
    clip.button.textContent = !clip.available ? "Audio coming soon" : active && !audio.paused ? "Pause narration" : "▶ Listen (~25s)";
    clip.button.setAttribute("aria-label", `${clip.button.textContent}: ${clip.title}`);
    clip.section.classList.toggle("tour-active", touring && active);
    clip.progress.value = active && audio.duration > 0 ? audio.currentTime / audio.duration : 0;
  }
  pause.textContent = audio.paused ? "Resume" : "Pause";
}

function stopTour({restoreFocus = true} = {}) {
  touring = false;
  request++;
  audio.pause();
  current = undefined;
  controls.hidden = true;
  pause.disabled = false;
  render();
  if (restoreFocus) start.focus();
}

async function play(clip) {
  document.dispatchEvent(new Event("portfolio:narration"));
  const pending = ++request;
  if (current !== clip) {
    audio.pause();
    current = clip;
    audio.src = clip.audio;
  }
  status.textContent = `Now playing: ${clip.title}`;
  if (touring && follow.checked) clip.section.scrollIntoView({behavior: "instant", block: "start"});
  pause.disabled = touring;
  try {
    await audio.play();
  } catch {
    if (pending !== request) return;
    clip.available = false;
    clip.button.disabled = true;
    clip.feedback.textContent = "Narration unavailable.";
    start.disabled = !clips.some(item => item.available);
    if (touring) next();
  } finally {
    if (pending === request) {
      pause.disabled = false;
      render();
    }
  }
}

function next() {
  const nextClip = clips.slice(clips.indexOf(current) + 1).find(clip => clip.available);
  if (nextClip) void play(nextClip);
  else stopTour();
}

for (const event of ["play", "pause", "timeupdate", "loadedmetadata"]) audio.addEventListener(event, render);
audio.addEventListener("ended", () => {
  if (touring) next();
  else { current = undefined; render(); }
});
start.addEventListener("click", () => {
  const first = clips.find(clip => clip.available);
  if (!first || touring) return;
  touring = true;
  controls.hidden = false;
  pause.focus();
  void play(first);
});
pause.addEventListener("click", () => {
  if (audio.paused && current) void play(current);
  else { audio.pause(); status.textContent = "Tour paused."; render(); }
});
document.querySelector("#tour-skip").addEventListener("click", next);
document.querySelector("#tour-stop").addEventListener("click", stopTour);
for (const event of ["wheel", "touchmove"]) window.addEventListener(event, () => { follow.checked = false; }, {passive: true});
document.addEventListener("keydown", event => {
  if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes(event.key)) follow.checked = false;
});
for (const event of ["portfolio:skim", "portfolio:avatar-speech"]) document.addEventListener(event, () => {
  if (touring) stopTour({restoreFocus: false});
  else audio.pause();
});

const media = await fetch("assets/media.json").then(response => response.json()).catch(() => ({audio: []}));
const scripts = await fetch("assets/narration.json").then(response => response.json()).catch(() => []);
clips = scripts.map(clip => {
  const host = document.querySelector(`[data-narration="${clip.id}"]`);
  clip.section = document.getElementById(clip.id);
  clip.available = media.audio.includes(clip.id);
  host.innerHTML = '<button type="button"></button> <progress max="1" value="0"></progress><span role="status"></span><details><summary>Transcript</summary><p></p></details>';
  clip.button = host.querySelector("button");
  clip.progress = host.querySelector("progress");
  clip.feedback = host.querySelector('[role="status"]');
  clip.button.disabled = !clip.available;
  clip.progress.setAttribute("aria-label", `${clip.title} playback progress`);
  host.querySelector("summary").setAttribute("aria-label", `${clip.title} transcript`);
  host.querySelector("details p").textContent = clip.text;
  clip.button.addEventListener("click", () => {
    if (touring) stopTour();
    if (current === clip && !audio.paused) audio.pause();
    else void play(clip);
    clip.button.focus();
  });
  return clip;
});
start.disabled = !clips.some(clip => clip.available);
render();

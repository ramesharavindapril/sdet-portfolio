const poster = document.querySelector(".portrait-play");
const video = document.querySelector("#intro-video");
const status = document.querySelector("#intro-video-status");

poster.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || video.error) return;
  event.preventDefault();
  if (!video.hasAttribute("src")) video.src = poster.href;
  poster.hidden = true;
  video.hidden = false;
  video.focus({preventScroll: true});
  video.play().catch(() => {
    if (!video.error && !video.hidden) status.textContent = "Press Play in the video controls to start the introduction.";
  });
});

video.addEventListener("playing", () => { status.textContent = ""; });
function restorePoster() {
  const restoreFocus = document.activeElement === video && !document.body.classList.contains("skim");
  video.hidden = true;
  poster.hidden = false;
  if (restoreFocus) poster.focus({preventScroll: true});
}

video.addEventListener("pause", restorePoster);
video.addEventListener("ended", () => {
  video.currentTime = 0;
  restorePoster();
});
video.addEventListener("error", () => {
  restorePoster();
  status.textContent = "The embedded video could not load. Select the portrait to open the video directly.";
});
document.addEventListener("portfolio:skim", () => video.pause());

const poster = document.querySelector(".portrait-play");
const video = document.querySelector("#intro-video");
const status = document.querySelector("#intro-video-status");

poster.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || video.error) return;
  event.preventDefault();
  video.src = poster.href;
  poster.hidden = true;
  video.hidden = false;
  video.focus({preventScroll: true});
  video.play().catch(() => {
    if (!video.error && !video.hidden) status.textContent = "Press Play in the video controls to start the introduction.";
  });
});

video.addEventListener("playing", () => { status.textContent = ""; });
video.addEventListener("error", () => {
  video.hidden = true;
  poster.hidden = false;
  status.textContent = "The embedded video could not load. Select the portrait to open the video directly.";
  poster.focus({preventScroll: true});
});
document.addEventListener("portfolio:skim", () => video.pause());

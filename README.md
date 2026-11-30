# Ramesh Aravind | Senior SDET Portfolio

A recruiter-facing portfolio covering StreamGuard, AI-assisted quality engineering, release automation, and professional experience. The StreamGuard walkthrough uses three representative scenarios with simulated outcomes and runs entirely in the browser.

## Preview locally

Run `python3 scripts/preview.py 8000` in this directory and visit `http://127.0.0.1:8000`.

## Hosting

GitHub Pages serves the repository root from the `main` branch. The site requires no build step, dependencies, credentials, or backend.

## Adding audio and video

Place each finished narration in `assets/audio/` as an MP3. Match these filenames to the scripts in `assets/narration.json`:

- `hero.mp3`
- `work.mp3`
- `testing.mp3`
- `agentic.mp3`
- `experience.mp3`
- `skills.mp3`
- `contact.mp3`

Place the avatar assets in `assets/video/`:

- `intro.mp4` for the intro video (H.264 video with AAC audio is broadly compatible).
- `intro-poster.jpg` for the 16:9 JPEG preview.
- `intro.vtt` for English WebVTT captions.

In `assets/media.json`, add each delivered narration ID to the `audio` array and set `intro`, `poster`, and `captions` to `true` as their files arrive. This lets the static site skip network requests for missing files. Commit the media and manifest together. The guided tour plays available clips in the original section order and lets visitors opt out of following the sections.

## Generating the portrait introduction with Sarvam

With Node.js 22 or newer, fill in `SARVAM_API_KEY` and `SARVAM_VOICE_ID` in the ignored local `.env`. Use the saved cloned voice ID from your Sarvam workspace. Run this one-time generation command from the repository root:

```sh
node --env-file=.env scripts/generate-avatar-audio.mjs
```

Sarvam bills the generation per character. The script reads the portrait transcript from `index.html`, writes `assets/audio/avatar.mp3`, and enables it in `assets/media.json`. Publish the generated MP3 and manifest together. The portfolio plays the static MP3, and site visitors never call Sarvam.

## Browser tests

Run `npm ci`, `npx playwright install chromium`, and `npm test`. Playwright starts a local static server. Tests use silent fixture audio and cover both themes at 360 px. For a manual preview with media and résumé data, use the local HTTP server above.

To run the same suite against GitHub Pages, set the base URL with a trailing slash:

```sh
PORTFOLIO_TEST_URL=https://ramesharavindapril.github.io/sdet-portfolio/ npm test
```

# Ramesh Aravind | Senior SDET Portfolio

A recruiter-facing portfolio covering StreamGuard, AI-assisted quality engineering, release automation, and professional experience. The StreamGuard walkthrough uses three representative scenarios with simulated outcomes and runs entirely in the browser.

## Preview locally

Run `python3 scripts/preview.py 8000` in this directory and visit `http://127.0.0.1:8000`.

## Hosting

GitHub Pages serves the repository root from the `main` branch. The site requires no build step, dependencies, credentials, or backend.

## Portfolio companion

The pet runs along the bottom of the viewport and narrates the visible section as visitors scroll. Browsers that block playback wait for a click or keyboard interaction. Click the pet to toggle mute. When reduced motion is enabled, the pet stays in one place.

## Updating Sarvam narration

With Node.js 22 or newer, put `SARVAM_API_KEY` and `SARVAM_VOICE_ID` in the local, ignored `.env`. Edit the section scripts in `assets/narration.json`. Run:

```sh
node --env-file=.env scripts/generate-avatar-audio.mjs
```

This generates missing clips in `assets/audio/`. Pass a section ID such as `skills` to regenerate just that clip. Sarvam charges per character. Commit the MP3s and any edited narration JSON, then push to `main` to deploy on GitHub Pages. The browser plays the static files and uses native speech if a clip cannot play.

## Browser tests

Run `npm ci`, `npx playwright install chromium`, and `npm test`. Playwright starts a local static server. Tests verify companion playback and cover both themes at 360 px. For a manual preview with media and résumé data, use the local HTTP server above.

To run the same suite against GitHub Pages, set the base URL with a trailing slash:

```sh
PORTFOLIO_TEST_URL=https://ramesharavindapril.github.io/sdet-portfolio/ npm test
```

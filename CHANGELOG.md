# Changelog

## StreamGuard stack and skills alignment

- `index.html` updates the StreamGuard case study, Hinge Health experience, DevOps skills and role-fit tags, and page metadata.
- `assets/narration.json` updates the StreamGuard script. **Re-record `assets/audio/work.mp3`** to match before relying on the spoken version.
- `assets/twin-knowledge.json` updates the StreamGuard stack answer and adds Docker, Kubernetes, and Temporal coverage.
- `tests/portfolio.spec.ts` checks the stack, role-fit highlighting, AI twin answer, and both v3 résumé entry points.
- `assets/Ramesh_Aravind_Senior_SDET_v3.pdf` replaces `assets/Ramesh_Aravind_Senior_SDET.pdf` for public download.
- `utilities.js` updates the command palette résumé entry to v3.
- `CHANGELOG.md` records these changes and the narration follow-up.

## Portfolio companion

- Consolidated section narration into a floating companion with scroll tracking, animated movement, voice controls, and an opt-in scroll narration mode.
- Added Sarvam-cloned section recordings and a browser speech fallback.

## Recruiter experience

- Added section transcripts, optional narration, and a guided tour with playback controls.
- Added an avatar dialog, persistent skim mode, role-fit selection, and light and dark themes.
- Added the scroll-driven pipeline example and evidence for each simulated release decision.
- Added résumé-backed answers, a keyboard command palette, résumé download, pitch copy, and social metadata.
- Added Playwright and axe checks on pushes and pull requests.

Run `npm ci`, `npx playwright install chromium`, and `npm test` to verify locally. Use the README to enable your narration and avatar assets.

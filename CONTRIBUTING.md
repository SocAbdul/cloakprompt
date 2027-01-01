# Contributing to CloakPrompt

Thank you for your interest in contributing to **CloakPrompt**! Every bug report, detector improvement, translation, and PR helps keep developers' secrets out of LLM prompts.

## Core Principles

Before opening a PR, please keep these architectural rules in mind:

1. **100% client-side & zero network calls** — Never add external scripts, CDN fonts, analytics, or network requests. The app must continue working under `Content-Security-Policy: connect-src 'none'`.
2. **Zero runtime dependencies** — Keep `src/engine.js`, `src/app.js`, and the UI pure, modern vanilla JS/HTML/CSS with no build step required.
3. **Low false-positive rate** — New detectors should use strict prefixes, checksums (e.g. Luhn, Mod-97, control letters), or entropy/context checks so normal code and dates aren't mangled.

## Quick Setup

No `npm install` or build step needed (Node.js 18+ is used for tests):

```bash
git clone https://github.com/SocAbdul/cloakprompt.git
cd cloakprompt
npm test
npx serve .
```

## Adding a New Secret or PII Detector

Adding a detector is one of the best first contributions:

1. Open `src/engine.js` and add your rule to the appropriate category (with a clear token prefix like `VERCEL_TOKEN`).
2. Add both **positive** (must match) and **negative** (must NOT match / false-positive) test cases in `tests/engine.test.mjs`.
3. Never commit real credentials — always use synthetic or documented example tokens.
4. Run `npm test` and confirm all tests pass.
5. Update the detector table in `README.md`.

## Pull Request Checklist

- [ ] `npm test` passes with zero failures.
- [ ] No external network calls or third-party dependencies introduced.
- [ ] Changes tested in both Dark and Light themes (if UI changed).
- [ ] Clear PR description explaining the problem solved and how to test it.

## Looking for a Place to Start?

Check out issues labeled [`good first issue`](https://github.com/SocAbdul/cloakprompt/labels/good%20first%20issue) or [`help wanted`](https://github.com/SocAbdul/cloakprompt/labels/help%20wanted).

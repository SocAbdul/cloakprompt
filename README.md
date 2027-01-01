<div align="center">

# 🛡️ CloakPrompt

**Scrub API keys, credentials, and PII before pasting into ChatGPT, Claude, or Grok — then restore the real values in 1 click when the AI replies.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_App-10b981?style=for-the-badge)](https://socabdul.github.io/cloakprompt/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-0ea5e9?style=for-the-badge)](#run-locally--run-tests)
[![Offline PWA](https://img.shields.io/badge/Offline-PWA-6366f1?style=for-the-badge)](#privacy-guarantee)
[![CSP Locked](https://img.shields.io/badge/CSP-connect--src_'none'-10b981?style=for-the-badge)](#privacy-guarantee)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-f59e0b?style=for-the-badge)](./CONTRIBUTING.md)

**100% in-browser · Zero sign-up · Zero network requests · Works offline**

[Try it live](https://socabdul.github.io/cloakprompt/) · [Why CloakPrompt](#why-cloakprompt) · [Comparison](#how-it-compares) · [Detectors](#what-it-detects-20-built-in-rules) · [Roadmap](#roadmap) · [Contributing](#contributing)

</div>

---

<p align="center">
  <img src="./docs/demo.gif" alt="CloakPrompt animated demo: scrubbing secrets into numbered placeholders and restoring an AI reply in one click" width="900" />
</p>

---

## Why CloakPrompt?

Every day, developers, data analysts, students, and small-business owners paste stack traces, `.env` files, CSV exports, SQL queries, and client emails into LLMs — accidentally leaking API keys, database passwords, IBANs, and customer emails.

Existing options usually force a bad trade-off:
- **Cloud redaction tools** ask you to upload your secrets to *another* third-party server.
- **Browser extensions** often require broad permissions to read pages across every website you visit.
- **Manual `[REDACTED]` scrubbing** destroys context (the AI can't tell if two redacted emails or keys are the same) and forces you to manually copy-paste real values back into the AI's reply.

**CloakPrompt fixes all three:**
1. **Consistent numbered placeholders** — `elena@nordicpay.io` becomes `[EMAIL_1]` everywhere in your prompt, while a second email becomes `[EMAIL_2]`. The LLM keeps full relational context across logs, CSV rows, and code.
2. **1-click Restore** — Paste the AI's reply into **Restore AI Reply** and CloakPrompt re-hydrates every placeholder back into your real values locally, highlighting every restored token.
3. **Verifiable zero-network privacy** — Ships with `<meta http-equiv="Content-Security-Policy" content="... connect-src 'none'">`, so your browser itself blocks outbound `fetch`, `XHR`, and `WebSocket` requests. Works offline as an installable PWA.

<details>
<summary>View full-resolution screenshots (Scrub &amp; Restore)</summary>

![CloakPrompt — Scrubbing API keys, database URLs, JWTs, and PII locally](./docs/screenshot.png)

![CloakPrompt — 1-click Restore of an AI reply with local token vault](./docs/screenshot-restore.png)

</details>

---

## How It Compares

| Capability | CloakPrompt | Cloud Redaction Web Apps | Browser Extensions | Manual `[REDACTED]` |
| --- | :---: | :---: | :---: | :---: |
| **100% client-side (no server upload)** | ✅ | ❌ | Varies | ✅ |
| **Browser-enforced `connect-src 'none'` CSP** | ✅ | ❌ | ❌ | N/A |
| **Zero extension permissions required** | ✅ | ✅ | ❌ | ✅ |
| **Consistent numbered tokens (`[EMAIL_1]`)** | ✅ | Varies | Varies | ❌ |
| **1-click restore of AI reply** | ✅ | Varies | Varies | ❌ |
| **Works offline (installable PWA)** | ✅ | ❌ | Varies | ✅ |
| **Zero dependencies, single-tab, MIT** | ✅ | ❌ | ❌ | N/A |

---

## What It Detects (20+ Built-in Rules)

| Category | Detectors |
| --- | --- |
| **API Keys & Tokens** | OpenAI (`sk-...`), Anthropic (`sk-ant-...`), GitHub (`ghp_`, `github_pat_`), AWS Access Keys (`AKIA...`), Stripe (`sk_live_`, `pk_live_`), Slack (`xox...`), Google API (`AIza...`), JWTs, Bearer tokens, PEM Private Key blocks |
| **DB & Env Secrets** | PostgreSQL / MySQL / MongoDB / Redis / AMQP URIs with credentials, plus entropy-checked `SECRET=`, `PASSWORD=`, `TOKEN=`, `API_KEY=` config values |
| **Personal PII** | Email addresses, international phone numbers (with date/version/IP false-positive guards) |
| **Financial & Tax IDs** | Credit/debit cards (**Luhn-validated**), IBANs (**ISO 13616 Mod-97 validated**), US SSNs, Spanish DNI & NIE (**control-letter validated**) |
| **IPs & Internal Hosts** | IPv4 (ignoring `127.0.0.1` / `0.0.0.0`), IPv6, MAC addresses |
| **Custom Terms & Regex** | Mask company names, client names, or internal ticket IDs (e.g. `PROJ-\d+` → `[TICKET_1]`) |

### Extra Workflow Features
- **Click-to-whitelist** any false positive directly from the Local Token Vault
- **Drag & drop files** (`.txt`, `.log`, `.env`, `.json`, `.csv`, `.sql`, `.md`, `.yaml`, `.py`, `.js`, `.ts`)
- **Export / Import Vault JSON** locally to resume a long debugging session
- **Keyboard shortcut**: `Ctrl/⌘ + Shift + C` copies the safe prompt (or restored reply)
- **Dark & Light themes** + responsive layout + offline Service Worker

---

## Use the Engine in Your Own JS / Node Project

`src/engine.js` is a zero-dependency ES module that runs in both browsers and Node.js:

```js
import { scrubText, restoreText } from "./src/engine.js";

const { scrubbed, vault } = scrubText(
  "Contact alice@acme.io with key sk_test_demo1234567890abcdef"
);
// -> "Contact [EMAIL_1] with key [STRIPE_KEY_1]"

const { restored } = restoreText(
  "Tell [EMAIL_1] to rotate [STRIPE_KEY_1] now.",
  vault
);
// -> "Tell alice@acme.io to rotate sk_test_demo1234567890abcdef now."
```

---

## Run Locally & Run Tests

No build step or `npm install` required (Node.js 18+ for tests):

```bash
git clone https://github.com/SocAbdul/cloakprompt.git
cd cloakprompt

# Run unit tests
npm test

# Serve locally
npx serve .
```

---

## Privacy Guarantee

- No backend, no database, no analytics, no cookies, no third-party scripts or fonts.
- `Content-Security-Policy: connect-src 'none'` is enforced directly by your browser.
- Your vault lives only in tab memory and is wiped when you close the tab or click **Reset Vault**.
- Open **DevTools → Network** to verify **0 bytes** leave your machine.

---

## FAQ

**Does anything ever leave my browser?**
No. There is no server, no API, and no analytics. The HTML ships with `Content-Security-Policy: connect-src 'none'`, which instructs the browser itself to block any outbound network connection.

**How can I verify it's really offline?**
Open [the live app](https://socabdul.github.io/cloakprompt/), open DevTools → Network tab, turn on Airplane Mode (or disconnect Wi-Fi), and scrub/restore any sample. Everything continues working with zero requests.

**What happens to my token vault when I close the tab?**
It is stored only in JavaScript memory, so closing or refreshing the tab clears it completely. If you want to keep a session across reloads, you can explicitly export/import the vault as a local JSON file.

**Can I mask company names, client names, or internal IDs?**
Yes — add plain words or a regex pattern (like `PROJ-\d+`) in the Custom Terms bar with your own tag name.

**Does it catch 100% of possible secrets?**
No regex/checksum detector is 100% infallible. Always glance at the scrubbed output before pasting into an LLM, and please [open a detector request](https://github.com/SocAbdul/cloakprompt/issues/new?template=new_detector.yml) if you spot a pattern we should add!

**Can I use CloakPrompt in a CLI or Node script?**
Yes — `src/engine.js` is a standalone zero-dependency ES module with `scrubText()` and `restoreText()`. A dedicated CLI wrapper is on the roadmap!

---

## Roadmap

We're actively looking for contributors! Check out our [open issues](https://github.com/SocAbdul/cloakprompt/issues) and [`good first issue`](https://github.com/SocAbdul/cloakprompt/labels/good%20first%20issue) list:

- [ ] **More secret & regional PII detectors** (Cloudflare, Supabase, Vercel, Hugging Face, UK NI, EU VAT, CPF/CURP)
- [ ] **CLI tool (`npx cloakprompt`)** for piping logs and files in the terminal
- [ ] **Optional browser extension** for inline scrubbing inside ChatGPT, Claude, and Grok
- [ ] **VS Code extension** to scrub selected code/logs before copying to an AI chat
- [ ] **Local PDF / DOCX text extraction** (100% client-side)
- [ ] **Internationalization (i18n)** (Spanish, French, German, Japanese, Chinese)
- [ ] **Encrypted vault export** (passphrase-protected via Web Crypto API)

---

## Contributing

Contributions are very welcome — whether it's a new detector regex, a bug fix, a translation, or a new integration!
Read [CONTRIBUTING.md](./CONTRIBUTING.md) to get started in under 2 minutes, or browse issues tagged [`good first issue`](https://github.com/SocAbdul/cloakprompt/labels/good%20first%20issue).

## Security

Found a security issue or a bypass in a detector? Please review [SECURITY.md](./SECURITY.md) for responsible disclosure.

## License

[MIT](./LICENSE) © 2027 Abdullah Fasih

---

<div align="center">

### ⭐ Star this repo if CloakPrompt saved you from leaking an API key!

</div>

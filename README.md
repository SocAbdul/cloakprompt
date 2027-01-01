# CloakPrompt

**Scrub secrets & PII before pasting into ChatGPT, Claude, or Grok — and restore the real values in 1 click when the AI replies.**

100% client-side. Zero sign-up. Zero dependencies. Zero network requests (enforced by `Content-Security-Policy: connect-src 'none'`).

👉 **[Open Live App — socabdul.github.io/cloakprompt](https://socabdul.github.io/cloakprompt/)**

![CloakPrompt — Scrubbing API keys, database URLs, JWTs, and PII locally](./docs/screenshot.png)

---

## Why CloakPrompt?

Every day, developers, data analysts, students, and small-business owners paste stack traces, `.env` files, CSV exports, SQL queries, and client emails into LLMs — accidentally leaking API keys, database passwords, IBANs, and customer emails.

Existing redactors either:
- Ask you to send your secrets to *another* cloud server,
- Require a browser extension with permissions to read every website you visit, or
- Replace everything with generic `[REDACTED]`, breaking the AI's reasoning and forcing you to manually re-insert values into the answer.

**CloakPrompt fixes all three:**
1. **Consistent numbered placeholders** — `elena@nordicpay.io` becomes `[EMAIL_1]` everywhere in your prompt, while a second email becomes `[EMAIL_2]`. The LLM still understands relationships across logs, CSV rows, and code.
2. **1-click Restore** — Paste the AI's reply into **Restore AI Reply** and CloakPrompt re-hydrates every placeholder back into your real values locally, with green highlights showing every restored item.
3. **Verifiable zero-network privacy** — Ships with `<meta http-equiv="Content-Security-Policy" content="... connect-src 'none'">`, so your browser itself blocks any outbound request. Works offline as an installable PWA.

![CloakPrompt — 1-click Restore of an AI reply with local token vault](./docs/screenshot-restore.png)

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
- **Export / Import Vault JSON** locally if you want to resume a long debugging session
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

No build step or `npm install` required (requires Node.js 18+ for tests):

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
- Your vault lives only in tab memory and disappears when you close the tab or click **Reset Vault**.
- Open DevTools → Network tab to confirm **0 bytes** leave your machine.

## License

[MIT](./LICENSE) © 2027 Abdullah Fasih

# Security Policy

## Privacy & Security Architecture

CloakPrompt is designed to be **verifiably local**:

- Runs 100% in the user's browser with zero backend, zero telemetry, and zero third-party scripts.
- Enforces `Content-Security-Policy: default-src 'self'; script-src 'self'; connect-src 'none'; object-src 'none'` so the browser itself blocks outbound network requests.
- Stores the token vault only in tab memory (cleared on close or **Reset Vault**).

## Supported Versions

| Version | Supported |
| --- | --- |
| `main` (live at socabdul.github.io/cloakprompt) | ✅ |

## Reporting a Vulnerability

If you discover a security vulnerability (such as an XSS vector, CSP bypass, or unsafe DOM rendering of untrusted pasted text):

1. **Do not** open a public GitHub issue with exploit details.
2. Please use GitHub's **Private Vulnerability Reporting** ("Security" tab → "Report a vulnerability") on [SocAbdul/cloakprompt](https://github.com/SocAbdul/cloakprompt/security), or email the maintainer directly via the contact listed on the GitHub profile.
3. Include a minimal reproduction and expected vs. actual behavior.

## Reporting a Missed Secret Pattern (False Negative)

If CloakPrompt failed to detect a specific API key or PII format (and it is not a code-execution/XSS vulnerability), please open a [New Detector Request](https://github.com/SocAbdul/cloakprompt/issues/new?template=new_detector.yml) using **fake/synthetic** example data — never paste real secrets into GitHub issues.

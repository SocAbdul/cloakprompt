/**
 * CloakPrompt — Zero-dependency client-side PII & secret scrubbing engine
 * with consistent numbered placeholders and 1-click reversible restore.
 *
 * Runs 100% locally in the browser or Node.js. Zero network calls.
 * MIT License — Abdullah Fasih (SocAbdul)
 */

export const CATEGORIES = {
  secrets: { id: "secrets", label: "API Keys & Tokens", color: "#f43f5e", bg: "rgba(244, 63, 94, 0.16)" },
  cloud: { id: "cloud", label: "DB & Env Secrets", color: "#f97316", bg: "rgba(249, 115, 22, 0.16)" },
  personal: { id: "personal", label: "Personal PII", color: "#3b82f6", bg: "rgba(59, 130, 246, 0.16)" },
  financial: { id: "financial", label: "Financial & Tax IDs", color: "#eab308", bg: "rgba(234, 179, 8, 0.16)" },
  network: { id: "network", label: "IPs & Internal Hosts", color: "#a855f7", bg: "rgba(168, 85, 247, 0.16)" },
  custom: { id: "custom", label: "Custom Terms", color: "#14b8a6", bg: "rgba(20, 184, 166, 0.16)" },
};

/** Luhn algorithm for credit card validation */
export function isValidLuhn(digits) {
  const clean = digits.replace(/\D/g, "");
  if (clean.length < 13 || clean.length > 19) return false;
  if (/^(\d)\1+$/.test(clean)) return false;
  let sum = 0;
  let alt = false;
  for (let i = clean.length - 1; i >= 0; i--) {
    let n = clean.charCodeAt(i) - 48;
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/** ISO 13616 IBAN Mod-97 validation */
export function isValidIban(raw) {
  const iban = raw.replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i++) {
    const ch = rearranged.charCodeAt(i);
    const val = ch >= 65 && ch <= 90 ? String(ch - 55) : rearranged[i];
    for (let j = 0; j < val.length; j++) {
      remainder = (remainder * 10 + (val.charCodeAt(j) - 48)) % 97;
    }
  }
  return remainder === 1;
}

/** Spanish DNI/NIE control letter validation */
export function isValidSpanishId(raw) {
  const s = raw.replace(/[\s-]/g, "").toUpperCase();
  const letters = "TRWAGMYFPDXBNJZSQVHLCKE";
  if (/^\d{8}[A-Z]$/.test(s)) {
    const num = parseInt(s.slice(0, 8), 10);
    return letters[num % 23] === s[8];
  }
  if (/^[XYZ]\d{7}[A-Z]$/.test(s)) {
    const prefix = { X: "0", Y: "1", Z: "2" }[s[0]];
    const num = parseInt(prefix + s.slice(1, 8), 10);
    return letters[num % 23] === s[8];
  }
  return false;
}

/** Shannon entropy in bits per character */
export function shannonEntropy(str) {
  if (!str) return 0;
  const freq = new Map();
  for (const ch of str) freq.set(ch, (freq.get(ch) || 0) + 1);
  let entropy = 0;
  const len = str.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/**
 * Built-in detection rules ordered by specificity (higher priority wins on overlap).
 */
export const RULES = [
  // --- SECRETS & API KEYS ---
  {
    id: "private_key",
    token: "PRIVATE_KEY",
    category: "secrets",
    label: "Private Key Block",
    priority: 100,
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/g,
  },
  {
    id: "jwt",
    token: "JWT",
    category: "secrets",
    label: "JWT Token",
    priority: 95,
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    id: "openai_key",
    token: "OPENAI_KEY",
    category: "secrets",
    label: "OpenAI API Key",
    priority: 94,
    regex: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    id: "anthropic_key",
    token: "ANTHROPIC_KEY",
    category: "secrets",
    label: "Anthropic API Key",
    priority: 95,
    regex: /\bsk-ant-(?:api\d{2}-)?[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    id: "github_token",
    token: "GITHUB_TOKEN",
    category: "secrets",
    label: "GitHub Token",
    priority: 94,
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{22,}\b/g,
  },
  {
    id: "aws_access_key",
    token: "AWS_KEY",
    category: "secrets",
    label: "AWS Access Key ID",
    priority: 93,
    regex: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g,
  },
  {
    id: "stripe_key",
    token: "STRIPE_KEY",
    category: "secrets",
    label: "Stripe Key",
    priority: 93,
    regex: /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,}\b/g,
  },
  {
    id: "slack_token",
    token: "SLACK_TOKEN",
    category: "secrets",
    label: "Slack Token",
    priority: 93,
    regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g,
  },
  {
    id: "google_api_key",
    token: "GOOGLE_KEY",
    category: "secrets",
    label: "Google API Key",
    priority: 92,
    regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
  },
  {
    id: "bearer_token",
    token: "BEARER_TOKEN",
    category: "secrets",
    label: "Bearer / Auth Token",
    priority: 85,
    regex: /(?<=\bBearer\s+)[A-Za-z0-9._~+/-]{18,}=*/g,
  },

  // --- CLOUD, DB & ENV SECRETS ---
  {
    id: "db_uri",
    token: "DB_URL",
    category: "cloud",
    label: "Database Connection URI",
    priority: 92,
    regex: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|rediss|amqp|mssql):\/\/[^\s"'<>]+:[^\s"'<>@]+@[^\s"'<>]+/gi,
  },
  {
    id: "env_secret",
    token: "SECRET",
    category: "cloud",
    label: "Env / Config Secret",
    priority: 80,
    // Matches the VALUE part of KEY=value or "key": "value" when key looks secret-like
    regex: /(?<=\b(?:[A-Z0-9_]*(?:SECRET|PASSWORD|PASSWD|PWD|TOKEN|API_KEY|APIKEY|ACCESS_KEY|PRIVATE_KEY|AUTH_KEY|CLIENT_SECRET|WEBHOOK_SECRET|SIGNING_KEY|ENCRYPTION_KEY)[A-Z0-9_]*)\s*[:=]\s*["']?)[^\s"'\r\n,;}{\]]{8,}(?=["']?)/gi,
    validate: (val) => {
      // Ignore obvious placeholders
      if (/^(\[.*\]|<.*>|your[_-]|changeme|example|placeholder|xxxx+|\*+|true|false|null|undefined)$/i.test(val)) {
        return false;
      }
      return val.length >= 8 && (shannonEntropy(val) >= 2.6 || /[0-9]/.test(val));
    },
  },

  // --- FINANCIAL & TAX IDS ---
  {
    id: "iban",
    token: "IBAN",
    category: "financial",
    label: "IBAN Bank Account",
    priority: 90,
    regex: /\b[A-Z]{2}\d{2}(?:[\s-]?[A-Z0-9]{4}){2,7}(?:[\s-]?[A-Z0-9]{1,4})?\b/g,
    validate: isValidIban,
  },
  {
    id: "credit_card",
    token: "CARD",
    category: "financial",
    label: "Credit / Debit Card",
    priority: 89,
    regex: /\b(?:\d[ -]*?){13,19}\b/g,
    validate: (val) => {
      const digits = val.replace(/\D/g, "");
      if (digits.length < 13 || digits.length > 19) return false;
      // Avoid matching long timestamps or plain 13-digit unix ms unless formatted or standard card prefix
      if (!/[ -]/.test(val) && !/^(?:4|5[1-5]|3[47]|6(?:011|5)|2[2-7])/.test(digits)) return false;
      return isValidLuhn(digits);
    },
  },
  {
    id: "us_ssn",
    token: "SSN",
    category: "financial",
    label: "US SSN",
    priority: 84,
    regex: /\b(?!000|666|9\d{2})\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  },
  {
    id: "es_dni_nie",
    token: "DNI_NIE",
    category: "financial",
    label: "Spanish DNI / NIE",
    priority: 84,
    regex: /\b(?:\d{8}[ -]?[A-Z]|[XYZ][ -]?\d{7}[ -]?[A-Z])\b/g,
    validate: isValidSpanishId,
  },

  // --- PERSONAL PII ---
  {
    id: "email",
    token: "EMAIL",
    category: "personal",
    label: "Email Address",
    priority: 88,
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
  {
    id: "phone",
    token: "PHONE",
    category: "personal",
    label: "Phone Number",
    priority: 76,
    regex: /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?|\b\d{2,4}[\s.-])\d{3,4}[\s.-]\d{2,4}(?:[\s.-]\d{2,4})?\b/g,
    validate: (val) => {
      const digits = val.replace(/\D/g, "");
      if (digits.length < 9 || digits.length > 15) return false;
      // Avoid dates like 2026-12-31 or 2027-01-01
      if (/^\d{4}[-/.]\d{2}[-/.]\d{2}$/.test(val.trim())) return false;
      // Avoid IPv4 addresses
      if (/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(val.trim())) return false;
      // Avoid semantic versions
      if (/^\d+\.\d+\.\d+$/.test(val.trim())) return false;
      return true;
    },
  },

  // --- NETWORK ---
  {
    id: "ipv4",
    token: "IP",
    category: "network",
    label: "IPv4 Address",
    priority: 78,
    regex: /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g,
    validate: (val) => val !== "127.0.0.1" && val !== "0.0.0.0" && val !== "255.255.255.255",
  },
  {
    id: "ipv6",
    token: "IPV6",
    category: "network",
    label: "IPv6 Address",
    priority: 77,
    regex: /\b(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:){2,6}:[0-9a-fA-F]{1,4}\b/g,
  },
  {
    id: "mac_address",
    token: "MAC",
    category: "network",
    label: "MAC Address",
    priority: 75,
    regex: /\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b/g,
  },
];

/**
 * Create a fresh TokenVault that maps original sensitive values <-> consistent numbered tokens
 * e.g. "alice@acme.com" <-> "[EMAIL_1]".
 */
export class TokenVault {
  constructor(initialState = null) {
    /** @type {Map<string, string>} original -> placeholder */
    this.valueToToken = new Map();
    /** @type {Map<string, string>} placeholder -> original */
    this.tokenToValue = new Map();
    /** @type {Map<string, number>} tokenPrefix -> counter */
    this.counters = new Map();
    /** @type {Map<string, { ruleId: string, category: string, label: string }>} */
    this.tokenMeta = new Map();

    if (initialState) {
      this.importJSON(initialState);
    }
  }

  getOrCreate(value, tokenPrefix, meta = {}) {
    const existing = this.valueToToken.get(value);
    if (existing) return existing;

    const next = (this.counters.get(tokenPrefix) || 0) + 1;
    this.counters.set(tokenPrefix, next);
    const placeholder = `[${tokenPrefix}_${next}]`;

    this.valueToToken.set(value, placeholder);
    this.tokenToValue.set(placeholder, value);
    this.tokenMeta.set(placeholder, {
      ruleId: meta.ruleId || "custom",
      category: meta.category || "custom",
      label: meta.label || tokenPrefix,
    });
    return placeholder;
  }

  size() {
    return this.tokenToValue.size;
  }

  entries() {
    const list = [];
    for (const [token, value] of this.tokenToValue.entries()) {
      const meta = this.tokenMeta.get(token) || {};
      list.push({ token, value, ...meta });
    }
    return list;
  }

  clear() {
    this.valueToToken.clear();
    this.tokenToValue.clear();
    this.counters.clear();
    this.tokenMeta.clear();
  }

  exportJSON() {
    return {
      version: 1,
      entries: this.entries(),
    };
  }

  importJSON(data) {
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    if (!parsed || !Array.isArray(parsed.entries)) {
      throw new Error("Invalid CloakPrompt vault JSON");
    }
    this.clear();
    for (const item of parsed.entries) {
      if (typeof item.token !== "string" || typeof item.value !== "string") continue;
      this.valueToToken.set(item.value, item.token);
      this.tokenToValue.set(item.token, item.value);
      this.tokenMeta.set(item.token, {
        ruleId: item.ruleId || "custom",
        category: item.category || "custom",
        label: item.label || "Restored",
      });
      const m = item.token.match(/^\[([A-Z0-9_]+)_(\d+)\]$/);
      if (m) {
        const prefix = m[1];
        const num = parseInt(m[2], 10);
        this.counters.set(prefix, Math.max(this.counters.get(prefix) || 0, num));
      }
    }
  }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Scan text and return non-overlapping findings sorted by start offset.
 * @param {string} text
 * @param {{
 *   enabledCategories?: Record<string, boolean>,
 *   customTerms?: Array<{ term: string, token?: string, isRegex?: boolean }>,
 *   ignoredValues?: Set<string> | string[],
 *   preserveExisting?: boolean,
 *   vault?: TokenVault,
 * }} options
 */
export function scrubText(text, options = {}) {
  const {
    enabledCategories = {
      secrets: true,
      cloud: true,
      personal: true,
      financial: true,
      network: true,
      custom: true,
    },
    customTerms = [],
    ignoredValues = new Set(),
    vault = new TokenVault(),
  } = options;

  const ignoredSet = ignoredValues instanceof Set ? ignoredValues : new Set(ignoredValues);

  if (!text) {
    return { scrubbed: "", findings: [], uniqueCount: 0, vault };
  }

  /** @type {Array<{ start: number, end: number, value: string, ruleId: string, tokenPrefix: string, category: string, label: string, priority: number }>} */
  const rawMatches = [];

  // 1. Run built-in rules
  for (const rule of RULES) {
    if (!enabledCategories[rule.category]) continue;
    const re = new RegExp(rule.regex.source, rule.regex.flags);
    let m;
    while ((m = re.exec(text)) !== null) {
      const val = m[0];
      if (!val) {
        re.lastIndex++;
        continue;
      }
      if (rule.validate && !rule.validate(val, text, m.index)) continue;
      rawMatches.push({
        start: m.index,
        end: m.index + val.length,
        value: val,
        ruleId: rule.id,
        tokenPrefix: rule.token,
        category: rule.category,
        label: rule.label,
        priority: rule.priority,
      });
    }
  }

  // 2. Run custom terms
  if (enabledCategories.custom && customTerms.length > 0) {
    for (let idx = 0; idx < customTerms.length; idx++) {
      const item = customTerms[idx];
      if (!item || !item.term || !item.term.trim()) continue;
      const prefix = (item.token || "CUSTOM").toUpperCase().replace(/[^A-Z0-9_]/g, "_") || "CUSTOM";
      let re;
      try {
        re = item.isRegex
          ? new RegExp(item.term, "gi")
          : new RegExp(escapeRegExp(item.term.trim()), "gi");
      } catch {
        continue;
      }
      let m;
      while ((m = re.exec(text)) !== null) {
        const val = m[0];
        if (!val) {
          re.lastIndex++;
          continue;
        }
        rawMatches.push({
          start: m.index,
          end: m.index + val.length,
          value: val,
          ruleId: `custom_${idx}`,
          tokenPrefix: prefix,
          category: "custom",
          label: "Custom Term",
          priority: 98,
        });
      }
    }
  }

  // 3. Resolve overlaps: higher priority wins, then longer match, then earlier start
  rawMatches.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = (b.end - b.start) - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted = [];
  for (const candidate of rawMatches) {
    const overlaps = accepted.some(
      (a) => candidate.start < a.end && candidate.end > a.start
    );
    if (!overlaps) accepted.push(candidate);
  }

  accepted.sort((a, b) => a.start - b.start);

  // 4. Build scrubbed text & findings list
  let scrubbed = "";
  let cursor = 0;
  const findings = [];
  const activeUnique = new Set();

  for (const item of accepted) {
    const ignored = ignoredSet.has(item.value);
    const placeholder = ignored
      ? item.value
      : vault.getOrCreate(item.value, item.tokenPrefix, {
          ruleId: item.ruleId,
          category: item.category,
          label: item.label,
        });

    scrubbed += text.slice(cursor, item.start) + placeholder;
    cursor = item.end;

    if (!ignored) activeUnique.add(item.value);
    findings.push({
      ...item,
      placeholder,
      ignored,
    });
  }
  scrubbed += text.slice(cursor);

  return {
    scrubbed,
    findings,
    uniqueCount: activeUnique.size,
    vault,
  };
}

/**
 * Restore all vault placeholders in an AI response back to their original values.
 * @param {string} aiReply
 * @param {TokenVault} vault
 */
export function restoreText(aiReply, vault) {
  if (!aiReply || !vault || vault.size() === 0) {
    return { restored: aiReply || "", replacements: [] };
  }

  const tokenRegex = /\[[A-Z0-9_]+_\d+\]/g;
  const replacements = [];
  let restored = "";
  let cursor = 0;
  let m;

  while ((m = tokenRegex.exec(aiReply)) !== null) {
    const token = m[0];
    const original = vault.tokenToValue.get(token);
    if (original !== undefined) {
      restored += aiReply.slice(cursor, m.index) + original;
      replacements.push({
        token,
        original,
        start: m.index,
        end: m.index + token.length,
        restoredStart: restored.length - original.length,
        restoredEnd: restored.length,
        meta: vault.tokenMeta.get(token) || {},
      });
      cursor = m.index + token.length;
    }
  }
  restored += aiReply.slice(cursor);

  return { restored, replacements };
}

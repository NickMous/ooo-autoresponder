const toBool = (value, fallback) => {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
};

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const required = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export const config = {
  imap: {
    host: required("IMAP_HOST"),
    port: toNumber(process.env.IMAP_PORT, 993),
    secure: toBool(process.env.IMAP_SECURE, true),
    auth: {
      user: required("IMAP_USER"),
      pass: required("IMAP_PASS")
    },
    mailbox: process.env.IMAP_MAILBOX || "INBOX"
  },
  smtp: {
    host: required("SMTP_HOST"),
    port: toNumber(process.env.SMTP_PORT, 587),
    secure: toBool(process.env.SMTP_SECURE, false),
    auth: {
      user: required("SMTP_USER"),
      pass: required("SMTP_PASS")
    }
  },
  outOfOffice: {
    from: required("OOO_FROM_EMAIL"),
    subject: process.env.OOO_SUBJECT || "Out of office",
    message: required("OOO_MESSAGE"),
    messageHtml: process.env.OOO_MESSAGE_HTML || "",
    cooldownHours: toNumber(process.env.OOO_COOLDOWN_HOURS, 24)
  },
  pollIntervalSeconds: toNumber(process.env.POLL_INTERVAL_SECONDS, 60),
  stateFile: process.env.STATE_FILE || "/data/autoresponder-state.json"
};

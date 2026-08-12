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

const parseCidImages = (value) => {
  if (!value) return [];

  let parsed;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error("Invalid OOO_MESSAGE_CID_IMAGES: expected valid JSON array");
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid OOO_MESSAGE_CID_IMAGES: expected JSON array");
  }

  return parsed.map((entry, index) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`Invalid OOO_MESSAGE_CID_IMAGES[${index}]: expected object`);
    }

    const { cid, path, filename, contentType } = entry;
    if (!cid || typeof cid !== "string") {
      throw new Error(`Invalid OOO_MESSAGE_CID_IMAGES[${index}].cid: expected non-empty string`);
    }
    if (!path || typeof path !== "string") {
      throw new Error(`Invalid OOO_MESSAGE_CID_IMAGES[${index}].path: expected non-empty string`);
    }

    return {
      cid,
      path,
      contentDisposition: "inline",
      ...(filename && typeof filename === "string" ? { filename } : {}),
      ...(contentType && typeof contentType === "string" ? { contentType } : {})
    };
  });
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
    messageCidImages: parseCidImages(process.env.OOO_MESSAGE_CID_IMAGES),
    cooldownHours: toNumber(process.env.OOO_COOLDOWN_HOURS, 24)
  },
  pollIntervalSeconds: toNumber(process.env.POLL_INTERVAL_SECONDS, 60),
  stateFile: process.env.STATE_FILE || "/data/autoresponder-state.json"
};

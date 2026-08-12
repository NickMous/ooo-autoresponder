import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import nodemailer from "nodemailer";
import { config } from "./config.js";
import { findReplyRecipient, shouldSkipAutoReply } from "./filters.js";
import {
  loadState,
  saveState,
  shouldReplyToSender,
  updateSenderReplyTime
} from "./state.js";

const smtpTransport = nodemailer.createTransport(config.smtp);

const sendOutOfOfficeReply = async (mail, recipient) => {
  const references = mail.messageId ? [mail.messageId] : undefined;
  const message = {
    from: config.outOfOffice.from,
    to: recipient,
    subject: config.outOfOffice.subject,
    text: config.outOfOffice.message,
    inReplyTo: mail.messageId,
    references,
    headers: {
      "Auto-Submitted": "auto-replied",
      "X-Auto-Response-Suppress": "All"
    }
  };

  if (config.outOfOffice.messageHtml) {
    message.html = config.outOfOffice.messageHtml;
  }

  if (config.outOfOffice.messageCidImages.length > 0) {
    message.attachments = config.outOfOffice.messageCidImages;
  }

  await smtpTransport.sendMail({
    ...message
  });
};

const processMessage = async (message, state, now) => {
  const mail = await simpleParser(message.source);

  if (shouldSkipAutoReply(mail, config.outOfOffice.from)) {
    return false;
  }

  const recipient = findReplyRecipient(mail);
  if (!shouldReplyToSender(state, recipient, now, config.outOfOffice.cooldownHours)) {
    return false;
  }

  await sendOutOfOfficeReply(mail, recipient);
  updateSenderReplyTime(state, recipient, now);
  return true;
};

const runOnce = async () => {
  const state = await loadState(config.stateFile);
  const now = new Date();
  let sent = 0;

  const client = new ImapFlow({
    host: config.imap.host,
    port: config.imap.port,
    secure: config.imap.secure,
    auth: config.imap.auth,
    logger: false
  });

  try {
    await client.connect();
    const lock = await client.getMailboxLock(config.imap.mailbox);

    try {
      const unseenIds = await client.search({ seen: false });
      for (const message of client.fetch(unseenIds, { source: true })) {
        // eslint-disable-next-line no-await-in-loop
        const replied = await processMessage(message, state, now);
        if (replied) sent += 1;
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }

  await saveState(config.stateFile, state);
  return sent;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const main = async () => {
  while (true) {
    try {
      const sent = await runOnce();
      if (sent > 0) {
        console.log(`Sent ${sent} out-of-office replies.`);
      }
    } catch (error) {
      console.error("Autoresponder loop failed:", error);
    }

    await sleep(config.pollIntervalSeconds * 1000);
  }
};

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

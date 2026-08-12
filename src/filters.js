const AUTO_SUBMITTED_VALUES = new Set(["auto-generated", "auto-replied"]);
const PRECEDENCE_VALUES = new Set(["bulk", "junk", "list"]);

const headerValue = (mail, name) => {
  const raw = mail.headers?.get(name);
  if (raw === undefined || raw === null) return "";
  return String(raw).trim().toLowerCase();
};

export const findReplyRecipient = (mail) => {
  const replyTo = mail.replyTo?.value?.[0]?.address;
  if (replyTo) return replyTo.toLowerCase();

  const from = mail.from?.value?.[0]?.address;
  if (from) return from.toLowerCase();

  return "";
};

export const shouldSkipAutoReply = (mail, selfAddress) => {
  const recipient = findReplyRecipient(mail);
  if (!recipient) return true;
  if (recipient === selfAddress.toLowerCase()) return true;

  const autoSubmitted = headerValue(mail, "auto-submitted");
  if (AUTO_SUBMITTED_VALUES.has(autoSubmitted)) return true;

  const precedence = headerValue(mail, "precedence");
  if (PRECEDENCE_VALUES.has(precedence)) return true;

  if (headerValue(mail, "x-auto-response-suppress")) return true;

  return false;
};

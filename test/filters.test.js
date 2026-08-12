import test from "node:test";
import assert from "node:assert/strict";
import { findReplyRecipient, shouldSkipAutoReply } from "../src/filters.js";

const baseMail = () => ({
  headers: new Map(),
  from: { value: [{ address: "sender@example.com" }] }
});

test("prefers reply-to when available", () => {
  const mail = baseMail();
  mail.replyTo = { value: [{ address: "reply@example.com" }] };
  assert.equal(findReplyRecipient(mail), "reply@example.com");
});

test("skips autoresponse loops", () => {
  const mail = baseMail();
  mail.headers.set("auto-submitted", "auto-replied");
  assert.equal(shouldSkipAutoReply(mail, "ooo@example.com"), true);
});

test("skips self-addressed emails", () => {
  const mail = baseMail();
  mail.from.value[0].address = "ooo@example.com";
  assert.equal(shouldSkipAutoReply(mail, "ooo@example.com"), true);
});

test("allows normal messages", () => {
  const mail = baseMail();
  assert.equal(shouldSkipAutoReply(mail, "ooo@example.com"), false);
});

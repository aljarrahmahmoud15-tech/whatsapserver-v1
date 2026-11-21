const assert = require("node:assert/strict");
const fs = require("node:fs");

const server = fs.readFileSync("server.js", "utf8");
const searchStart = server.indexOf('client.searchMessages("تم"');
const searchEnd = server.indexOf("search_unique_acceptance_fallback", searchStart);
assert.ok(searchStart >= 0 && searchEnd > searchStart, "search fallback must exist");
const searchBlock = server.slice(searchStart, searchEnd);

assert.match(searchBlock, /resolveMessageSenderPhone\(originalMessage\)/);
assert.match(searchBlock, /resolveMessageSenderPhone\(candidate\)/);
assert.match(searchBlock, /directJordanPhoneFromWhatsappValue/);
assert.match(searchBlock, /phoneWithCountry\(resolvedSearchSender\) === phoneWithCountry\(resolvedCandidateSender\)/);
assert.match(searchBlock, /search_sender_normalized/);
assert.match(server, /providedMessageIdCandidates/);
assert.doesNotMatch(server, /deleteAcceptanceMessagesForInsufficientBalance\(\{[^}]*messageIdCandidates,/s);
assert.match(server, /messageIdCandidates\(acceptanceMessage\)/);

const rejectionStart = server.indexOf('audit("order.acceptance_credit_policy_unexpected_block"');
const rejectionEnd = server.indexOf("return;", rejectionStart);
assert.ok(rejectionStart >= 0 && rejectionEnd > rejectionStart, "quoted credit-policy defensive audit must exist");
assert.match(server.slice(rejectionStart, rejectionEnd), /messageDeletionRequested: false/);
assert.doesNotMatch(server.slice(rejectionStart, rejectionEnd), /deleteAcceptanceMessagesForInsufficientBalance|reopenOrderAfterInsufficientBalance/);

console.log("LID/c.us sender normalization and no-deletion credit policy guard verified");

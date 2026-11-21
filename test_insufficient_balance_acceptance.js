const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { evaluateBalance } = require('./insufficient-balance-cleanup');
const server = fs.readFileSync('server.js', 'utf8');
const guardStart = server.indexOf('function acceptanceBalanceGuard');
const guardEnd = server.indexOf('\nfunction latestOpenOrder', guardStart);
assert.ok(guardStart >= 0 && guardEnd > guardStart);
const guardSource = server.slice(guardStart, guardEnd);
const context = {
  CAPTAIN_MIN_BALANCE_CENTS: 0,
  BOT_FINANCIAL_MODE: 'captain',
  calculateConfiguredSettlement: () => ({ confirmingCaptainFeeCents: 125 }),
  companyUser: () => ({ id: 1, role: 'company' }),
  evaluateBalance,
};
vm.runInNewContext(`${guardSource}\nthis.acceptanceBalanceGuard = acceptanceBalanceGuard;`, context);
const result = context.acceptanceBalanceGuard({ id: 55, price_cents: 1000, order_kind: 'regular' }, { id: 17, is_bot: 0, wallet_cents: 25 });
assert.equal(result.allowed, true);
assert.equal(result.state, 'allowed');
assert.equal(result.projectedBalanceCents, -100);
assert.equal(result.debtPolicy, 'order_acceptance_allows_negative_balance');
assert.match(server, /minimumBalanceCents: Number\.MIN_SAFE_INTEGER/);
assert.match(server, /messageDeletionRequested: false/);
assert.match(server, /order\.acceptance_credit_policy_unexpected_block/);
const defensiveStart = server.indexOf('if (acceptanceResult.state === "insufficient_balance")');
const defensiveEnd = server.indexOf('if (["captain_ineligible"', defensiveStart);
assert.ok(defensiveStart >= 0 && defensiveEnd > defensiveStart);
const defensive = server.slice(defensiveStart, defensiveEnd);
assert.doesNotMatch(defensive, /deleteAcceptanceMessagesForInsufficientBalance/);
assert.doesNotMatch(defensive, /reopenOrderAfterInsufficientBalance/);
assert.doesNotMatch(defensive, /notifyOfficialGroupInsufficientAcceptanceBalance/);
const recoveryStart = server.indexOf('if (unquotedResult?.state === "insufficient_balance")');
const recoveryEnd = server.indexOf('if (!unquotedResult ||', recoveryStart);
assert.ok(recoveryStart >= 0 && recoveryEnd > recoveryStart);
const recovery = server.slice(recoveryStart, recoveryEnd);
assert.doesNotMatch(recovery, /deleteAcceptanceMessagesForInsufficientBalance/);
assert.doesNotMatch(recovery, /reopenOrderAfterInsufficientBalance/);
console.log('negative-balance acceptance keeps the captain acceptance message and booking visible');

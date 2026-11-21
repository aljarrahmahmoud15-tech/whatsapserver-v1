const assert = require('node:assert/strict');
const fs = require('node:fs');

const server = fs.readFileSync('server.js', 'utf8');

assert.ok(server.includes('process.env.PUBLIC_REPORT_ORIGIN || ""'), 'report origin is opt-in');
assert.match(server, /methods: \["GET", "HEAD", "OPTIONS"\]/);
assert.match(server, /if \(\!\["\/health", "\/status"\]\.includes\(req\.path\)\) return next\(\);/);
assert.match(server, /return publicStatusCors\(req, res, next\);/);
assert.ok(server.includes('const allowed = [CORS_ORIGIN, PUBLIC_REPORT_ORIGIN].filter(Boolean);'));
assert.doesNotMatch(server, /DEFAULT_PUBLIC_REPORT_ORIGIN/);

console.log('public status CORS guardrails verified');

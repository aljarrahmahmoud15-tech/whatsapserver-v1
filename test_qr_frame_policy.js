const assert = require('node:assert/strict');
const fs = require('node:fs');

const server = fs.readFileSync('./server.js', 'utf8');
const middlewareStart = server.indexOf('app.use((req, res, next) => {\n  res.setHeader("X-Content-Type-Options", "nosniff");');
const middlewareEnd = server.indexOf('\napp.use(express.json', middlewareStart);
assert.ok(middlewareStart >= 0 && middlewareEnd > middlewareStart, 'global security-header middleware is present');

const middleware = server.slice(middlewareStart, middlewareEnd);
assert.match(middleware, /if \(req\.path === "\/qr"\)/, 'only the exact QR path receives the frame exception');
assert.match(middleware, /X-Frame-Options", "SAMEORIGIN"/, 'the QR page remains embeddable only by same-origin pages');
assert.match(middleware, /Content-Security-Policy", "frame-ancestors 'self'"/, 'CSP independently restricts QR framing to same-origin pages');
assert.match(middleware, /else \{\s*res\.setHeader\("X-Frame-Options", "DENY"\);\s*\}/, 'all other paths retain DENY');
assert.doesNotMatch(middleware, /req\.path === "\/qr-main"/, 'the separate QR route is not included in the exception');

console.log('QR frame policy is limited to same-origin framing on /qr; all other routes remain DENY');

// Exercise the actual middleware without starting WhatsApp or the production server.
const vm = require('node:vm');
let applyHeaders;
vm.runInNewContext(middleware, {
  app: { use(handler) { applyHeaders = handler; } },
  process: { env: { NODE_ENV: 'production' } },
});
for (const path of ['/qr', '/qr-main', '/admin', '/admin-v27.html', '/health', '/qr/other']) {
  const headers = {};
  let nextCalls = 0;
  applyHeaders({ path }, { setHeader(name, value) { headers[name] = value; } }, () => { nextCalls += 1; });
  assert.equal(nextCalls, 1, `${path} continues to the existing auth and route handlers`);
  assert.equal(headers['X-Frame-Options'], path === '/qr' ? 'SAMEORIGIN' : 'DENY', `${path} has the intended frame policy`);
  assert.equal(headers['Content-Security-Policy'], path === '/qr' ? "frame-ancestors 'self'" : undefined, `${path} has no expanded framing permission`);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');
}
assert.match(server, /app\.get\("\/qr", requireQrAccess, async \(req, res\) =>/, 'QR authentication remains mandatory');
console.log('Executed real header middleware for QR, admin, health, QR-main and nested routes; authentication preserved');

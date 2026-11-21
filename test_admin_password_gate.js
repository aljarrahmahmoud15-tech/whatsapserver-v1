const assert = require('node:assert/strict');
const fs = require('node:fs');

const v26 = fs.readFileSync('./public/admin-v26.html', 'utf8');
assert.match(v26, /async function restoreAdminSession\(\)[\s\S]*?fetch\(['"]\/api\/admin\/bot\/status['"][\s\S]*?credentials:['"]same-origin['"][\s\S]*?response\.ok/,
  'V26 must probe the server cookie session on reload');
assert.doesNotMatch(v26, /localStorage\.(?:getItem|setItem|removeItem)\(['"]adminToken/,
  'V26 must not persist an admin token in browser storage');
const v27 = fs.readFileSync('./public/admin-v27.html', 'utf8');
assert.match(v27, /async function restoreAdminSession\(\)[\s\S]*?fetch\(['"]\/api\/admin\/v27\/bootstrap['"][\s\S]*?credentials:['"]same-origin['"]/ ,
  'V27 must probe the server cookie session on reload');
assert.match(v27, /response\.ok[\s\S]*?loadBootstrap\(data\)/,
  'V27 must enter the app only after an authenticated bootstrap succeeds');
assert.match(v27, /catch\(error\)\{\}state\.token='';\$\('appView'\)\.classList\.add\('hidden'\)/,
  'V27 must keep the login screen on missing or expired sessions');
assert.doesNotMatch(v27, /localStorage\.getItem\(['"]adminToken['"]\)/,
  'V27 must not restore an admin token from browser storage');
console.log('admin cookie-session reload gate behavior verified');

const v24 = fs.readFileSync('./public/admin-v24.html', 'utf8');
assert.match(v24, /async function bootstrap\(\)[\s\S]*?fetch\(['"]\/api\/admin\/bot\/status['"][\s\S]*?credentials:['"]same-origin['"][\s\S]*?r\.ok/);
assert.doesNotMatch(v24, /adminToken|localStorage/);
const merged = fs.readFileSync('./public/admin-merged-readonly.html', 'utf8');
assert.match(merged, /async function restoreAdminSession\(\)[\s\S]*?read\(['"]\/api\/admin\/bot\/status['"]\)/);
assert.doesNotMatch(merged, /adminToken|localStorage/);

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const html = fs.readFileSync('./public/index.html', 'utf8');
const restore = html.split('\n').find(line => line.includes('async function restoreAdminSession()'));
const api = html.split('\n').find(line => line.includes('async function api(url, options={})'));

test('root dashboard probes its cookie session before requesting login', async () => {
  assert.match(html, /await restoreAdminSession\(\);await refreshStatus\(\)/);
  assert.doesNotMatch(html, /localStorage\.(?:getItem|setItem)\(['"](?:adminToken|password|adminPassword)/);
  for (const authenticated of [true, false]) {
    const state = { opened: 0, locked: 0, modal: { hidden: true } };
    const context = vm.createContext({
      modal: state.modal,
      refreshOverview: async () => authenticated,
      openAdminApp: () => state.opened++,
      lockAdminApp: () => state.locked++,
    });
    vm.runInContext(restore, context);
    assert.equal(await vm.runInContext('restoreAdminSession()', context), authenticated);
    assert.equal(state.opened, Number(authenticated));
    assert.equal(state.locked, Number(!authenticated));
    assert.equal(state.modal.hidden, authenticated);
  }
});

test('root dashboard locks protected views on 401 and 403 using cookie-only requests', async () => {
  for (const status of [401, 403]) {
    const state = { locked: 0, login: { dataset: { authenticated: 'true' } }, modal: { hidden: true }, request: null };
    const context = vm.createContext({
      document: { getElementById: id => { assert.equal(id, 'login'); return state.login; } },
      modal: state.modal,
      lockAdminApp: () => state.locked++,
      fetch: async (url, options) => { state.request = options; return { ok: false, status, json: async () => ({ error: 'Unauthorized' }) }; },
    });
    vm.runInContext(api, context);
    await assert.rejects(vm.runInContext("api('/api/admin/overview')", context), error => error.status === status);
    assert.equal(state.locked, 1);
    assert.equal(state.login.dataset.authenticated, 'false');
    assert.equal(state.modal.hidden, false);
    assert.equal(state.request.credentials, 'same-origin');
    assert.equal(state.request.cache, 'no-store');
    assert.equal(state.request.headers.Authorization, undefined);
  }
});

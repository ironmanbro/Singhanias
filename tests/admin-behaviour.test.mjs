// Runs the admin scripts against a tiny fake page.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const tick = () => new Promise(r => setTimeout(r, 20));
function page(fetch) {
  const els = {}, on = {}, store = { singhanias_admin: 'tok' };
  const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, setAttribute() {}, dataset: {}, textContent: '', innerHTML: '' });
  Object.assign(globalThis, { fetch, setInterval() {}, confirm: () => true,
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: k => { delete store[k]; } },
    document: { getElementById: id => els[id] ??= el(), querySelectorAll: () => [], addEventListener: (type, fn) => { on[type] = fn; } } });
  return { els, on, store };
}

test('a second tap on the next step does nothing', async () => {
  const posts = [];
  const p = page(async (url, o) => { if (o.method === 'POST') posts.push(url); return { ok: true, status: 200, json: async () => ({ status: 'paid', orders: [] }) }; });
  await import('../admin/orders.js?double'); await tick();
  const tap = step => p.on.click({ target: { closest: s => s === '[data-step]' ? { dataset: { step, id: 'SG-1' }, disabled: false } : null } });
  await tap('paid'); await tap('packed'); await tap('packed');
  assert.deepEqual(posts, ['/api/admin/orders/SG-1/paid']);
  assert.match(p.els.msg.textContent, /Saved/);
});
test('a network drop on the prices page does not sign her out', async () => {
  const p = page(async () => { throw new TypeError('offline'); });
  await import('../admin/manage/admin.js?offline'); await tick();
  assert.equal(p.store.singhanias_admin, 'tok');
});

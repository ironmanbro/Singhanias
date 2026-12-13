// The order screen's pure helpers. The DOM code does not run here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
await import('../admin/orders.js');
const { nextStep, porterText, cardHtml } = globalThis.OrderView;

const base = { id: 'SG-1', status: 'pending', total_paise: 30240, created_at: '2026-12-13T05:00:00Z',
  customer: { name: 'Asha', phone: '9876500000', address: '12 MG Road', pin: '400097', date: '' },
  items: [{ dabba_no: 1, product_name: 'Swali', label: 'Regular', qty: 2, weight_g: 250 }, { dabba_no: null, product_name: 'Chakli', label: '1kg', qty: 3, weight_g: 1000 }] };

test('one next step per order', () => {
  assert.equal(nextStep(base), 'paid');
  assert.equal(nextStep({ ...base, status: 'paid' }), 'packed');
  assert.equal(nextStep({ ...base, status: 'paid', packed_at: 'x' }), 'sent');
  for (const o of [{ status: 'paid', packed_at: 'x', sent_at: 'y' }, { status: 'cancelled' }, { status: 'expired' }]) assert.equal(nextStep({ ...base, ...o }), null);
});
test('Porter text is name, phone, address with PIN', () => {
  assert.equal(porterText(base.customer), 'Asha\n9876500000\n12 MG Road, 400097');
});
test('card escapes customer text and lists every item', () => {
  const bad = '<img src=x onerror=alert(1)>';
  const html = cardHtml({ ...base, customer: { ...base.customer, name: bad, address: bad } });
  assert.ok(!html.includes('<img'));
  assert.match(html, /2 × Swali/); assert.match(html, /3 × Chakli/); assert.match(html, /Dabba 1/);
  assert.ok(!html.includes('Deliver on') && !html.includes('Gift'));
  assert.match(cardHtml({ ...base, customer: { ...base.customer, date: '2026-12-20', gift: 'Happy day' } }), /Deliver on[\s\S]*Gift note: Happy day/);
  assert.match(html, /Cancel order/); assert.ok(!cardHtml({ ...base, status: 'paid' }).includes('Cancel order'));
});

test('admin scripts only look up elements their pages have', () => {
  for (const [js, page] of [['admin/orders.js', 'admin/index.html'], ['admin/manage/admin.js', 'admin/manage/index.html']]) {
    const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    for (const [, id] of read(js).matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(read(page).includes(`id="${id}"`), `${js} needs #${id}`);
  }
});

test('loose packs have their own heading and say which kind to pack', () => {
  const html = cardHtml({ ...base, items: [base.items[0], { dabba_no: null, product_name: 'Swali', label: 'Pure Desi Ghee · 250gms', qty: 1, weight_g: 250 }] });
  assert.match(html, /Dabba 1[\s\S]*Separate packs[\s\S]*1 × Swali[\s\S]*Pure Desi Ghee · 250gms/);
});

/* Mom's order screen. The Worker checks the token on every call. */
(() => {
  'use strict';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const STEP = { paid: 'Payment received', packed: 'Packed', sent: 'Sent' };

  const nextStep = o => o.status === 'pending' ? 'paid' : o.status === 'paid' && !o.sent_at ? (o.packed_at ? 'sent' : 'packed') : null;
  const porterText = c => `${c.name}\n${c.phone}\n${c.address}, ${c.pin}`;
  const stateWord = o => o.status === 'pending' ? 'Waiting for payment' : o.status === 'cancelled' ? 'Cancelled' : o.status === 'expired' ? 'Expired' : o.sent_at ? 'Sent' : o.packed_at ? 'Packed' : 'Paid';
  const weight = g => g >= 1000 ? `${g / 1000}kg` : `${g}g`;

  function cardHtml(o) {
    const c = o.customer, step = nextStep(o), phone = esc(c.phone);
    const groups = new Map();
    for (const i of o.items) { const k = i.dabba_no ? 'Dabba ' + i.dabba_no : 'Separate packs'; groups.set(k, [...(groups.get(k) || []), i]); }
    const items = [...groups].map(([title, list]) => `<p class="font-bold">${title}</p><ul>${list.map(i => `<li>${i.qty} × ${esc(i.product_name)} <span class="text-brand-muted">${i.dabba_no ? weight(i.weight_g) : esc(i.label)}</span></li>`).join('')}</ul>`).join('');
    const date = c.date ? `<p class="font-bold">Deliver on ${esc(new Date(c.date + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }))}</p>` : '';
    const link = 'flex items-center justify-center text-center min-h-[48px] rounded-full border border-brand-indigo text-brand-indigo font-bold text-sm';
    return `<article class="bg-white border border-brand-gold/60 rounded-xl p-4 space-y-3">
      <div class="flex justify-between gap-2"><p class="font-bold text-lg">₹${(o.total_paise / 100).toFixed(2)}</p><p class="font-bold text-brand-terracotta text-right">${stateWord(o)}</p></div>
      <p class="text-xs text-brand-muted">${esc(o.id)} · ${esc(new Date(o.created_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</p>
      <div class="break-words"><p class="font-bold">${esc(c.name)} · ${phone}</p><p>${esc(c.address)}, ${esc(c.pin)}</p></div>
      <div class="border-t border-brand-gold/40 pt-2">${items}</div>
      ${date}${c.gift ? `<p>Gift note: ${esc(c.gift)}</p>` : ''}
      <div class="grid grid-cols-3 gap-2">
        <a class="${link}" href="tel:${phone}">Call</a>
        <a class="${link}" href="https://wa.me/91${phone}" target="_blank" rel="noopener">WhatsApp</a>
        <button type="button" class="${link}" data-copy="${esc(o.id)}">Copy for<br>Porter</button>
      </div>
      ${step ? `<button type="button" data-step="${step}" data-id="${esc(o.id)}" class="w-full min-h-[52px] rounded-full bg-green-700 text-white font-bold">${STEP[step]}</button>` : ''}
      ${o.status === 'pending' ? `<button type="button" data-step="cancel" data-id="${esc(o.id)}" class="w-full min-h-[44px] underline text-sm text-brand-muted">Cancel order</button>` : ''}
    </article>`;
  }

  globalThis.OrderView = { nextStep, porterText, cardHtml };
  if (typeof document === 'undefined') return;

  const $ = id => document.getElementById(id);
  const KEY = 'singhanias_admin';
  let token = ''; try { token = localStorage.getItem(KEY) || ''; } catch (e) {}
  let orders = [], tab = 'todo', busy = false, steppedAt = 0;

  function say(text, bad) {
    const m = $('msg'); m.textContent = text;
    m.className = 'rounded-lg px-4 py-3 font-semibold ' + (bad ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-900') + (text ? '' : ' hidden');
  }
  function show(signedIn) { $('app').classList.toggle('hidden', !signedIn); $('logout').classList.toggle('hidden', !signedIn); $('login').classList.toggle('hidden', signedIn); }
  function signOut() { token = ''; orders = []; try { localStorage.removeItem(KEY); } catch (e) {} $('orders').innerHTML = ''; show(false); }

  async function call(path, method = 'GET') {
    let res;
    try { res = await fetch(path, { method, headers: { authorization: 'Bearer ' + token } }); }
    catch (e) { throw new Error('No internet. Please try again.'); }
    const data = await res.json().catch(() => null);
    if (res.status === 401) { signOut(); throw Object.assign(new Error('That password did not work.'), { status: 401 }); }
    if (!res.ok) throw new Error(data?.error === 'admin_not_configured' ? 'Admin is not set up on the server yet.' : 'Something went wrong. Please try again.');
    return data;
  }

  function render() {
    const todo = orders.filter(nextStep), done = orders.filter(o => !nextStep(o));
    const list = tab === 'todo' ? todo : done;
    document.querySelectorAll('[data-tab]').forEach(b => {
      const on = b.dataset.tab === tab;
      b.textContent = b.dataset.tab === 'todo' ? `To do (${todo.length})` : 'Done';
      b.setAttribute('aria-pressed', on);
      b.classList.toggle('bg-brand-terracotta', on); b.classList.toggle('text-white', on);
    });
    $('orders').innerHTML = list.length ? list.map(cardHtml).join('') : `<p class="text-center py-10 text-brand-muted">${tab === 'todo' ? 'No orders waiting.' : 'Nothing finished yet.'}</p>`;
  }
  async function load() { orders = (await call('/api/admin/state')).orders; render(); }
  async function refresh() {
    if (!token || busy || document.hidden) return;
    try { await load(); if ($('msg').textContent.startsWith('No internet')) say(''); } catch (e) { say(e.message, true); }
  }

  async function signIn() {
    token = $('token').value.trim(); $('login-err').textContent = '';
    try { await load(); try { localStorage.setItem(KEY, token); } catch (e) {} $('token').value = ''; say(''); show(true); }
    catch (e) { token = ''; $('login-err').textContent = e.message; }
  }
  $('login-btn').onclick = signIn;
  $('token').addEventListener('keydown', e => { if (e.key === 'Enter') signIn(); });
  $('logout').onclick = signOut;

  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; return render(); }
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      const c = orders.find(o => o.id === copy.dataset.copy).customer;
      try { await navigator.clipboard.writeText(porterText(c)); copy.textContent = 'Copied ✓'; } catch (err) { prompt('Copy this for Porter', porterText(c).replace(/\n/g, ', ')); }
      return;
    }
    const b = e.target.closest('[data-step]');
    if (!b || busy || Date.now() - steppedAt < 1500 || (b.dataset.step === 'cancel' && !confirm('Cancel this order?'))) return;
    busy = true; b.disabled = true; say('');
    try {
      const r = await call(`/api/admin/orders/${b.dataset.id}/${b.dataset.step}`, 'POST');
      say('Saved ✓');
      if (b.dataset.step === 'paid' && r.status !== 'paid') say(`This order ${r.status === 'expired' ? 'expired' : 'was cancelled'}. Ask the customer to order again.`, true);
      await load();
      steppedAt = Date.now();
    } catch (err) { say(err.message, true); b.disabled = false; }
    busy = false;
  });
  document.addEventListener('visibilitychange', refresh);
  setInterval(refresh, 60000);

  if (token) { show(true); refresh(); }
})();

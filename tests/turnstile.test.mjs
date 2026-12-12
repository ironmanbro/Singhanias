import test from 'node:test';
import assert from 'node:assert/strict';
import { Response } from 'miniflare';
import { start, order, regular } from './helpers.mjs';

test('with a secret set, orders need a valid Turnstile token', async t => {
  const env = await start({
    bindings: { TURNSTILE_SECRET: 's', TURNSTILE_HOSTNAMES: 'shop.test' },
    // stands in for siteverify: the token text picks the answer
    outboundService: async req => {
      const token = new URLSearchParams(await req.text()).get('response');
      return Response.json({ success: token !== 'bad', action: 'order', hostname: token === 'elsewhere' ? 'evil.test' : 'shop.test' });
    }
  });
  t.after(() => env.stop());
  await env.reset();
  const place = turnstile_token => env.call('/api/orders', { method: 'POST', body: order({ dabbas: [regular()] }, { turnstile_token }) });
  for (const token of [undefined, 'bad', 'elsewhere']) assert.equal((await place(token)).status, 403, String(token));
  assert.equal((await place('good')).status, 201);
});

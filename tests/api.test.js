import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { routes, sendJson } from '../server/http.js';
import { multiplyMoney, isValidAmount } from '../shared/money.js';

test('decimal rounding and bounds', () => {
  assert.equal(multiplyMoney('10.01', '1.005'), '10.06');
  assert.equal(multiplyMoney('1', '1.005'), '1.01');
  assert.equal(multiplyMoney('1000000000000', '25123.45678'), '25123456780000000.00');
  assert.equal(multiplyMoney('1000', 1e-7), '0.00');
  for (const invalid of ['', 0, -5, '2.001', '1e2', 1000000000001]) assert.equal(isValidAmount(invalid), false);
  assert.equal(isValidAmount('1000000000000'), true);
});

test('HTTP API, validation, caching and upstream failures', async t => {
  const upstreamFetch = globalThis.fetch;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    calls++;
    if (String(url).endsWith('/usd/thb')) return Response.json({
      base: 'USD', quote: 'THB', date: '2026-01-02', rate: 33.1234,
    });
    return new Response('Unavailable', {status: 503});
  });
  const server = http.createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const handler = routes[path];
    if (handler) void handler(req, res);
    else sendJson(res, 404, {message: 'Not found'});
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const req = (path, options) => upstreamFetch(url + '/api/' + path, options);
  assert.equal((await (await req('health')).json()).status, 'UP');
  assert.equal((await (await req('rate?from=THB&to=THB')).json()).rate, 1);
  assert.equal(calls, 0);
  const rate = await req('rate?from=usd&to=thb');
  assert.equal(rate.status, 200);
  assert.deepEqual(await rate.json(), {from:'USD', to:'THB', date:'2026-01-02', rate:33.1234});
  assert.equal((await req('rate?from=USD&to=THB')).status, 200);
  assert.equal(calls, 1);
  const post = body => req('convert', {method:'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const conversion = await post({amount:100,from:'USD',to:'THB'});
  assert.equal(conversion.status,201);
  const entry = await conversion.json();
  assert.equal(entry.result, '3312.34');
  assert.match(entry.id,/^[\da-f-]{36}$/);
  assert.equal(calls,1);
  assert.equal((await post({amount:-1,from:'USD',to:'THB'})).status,400);
  assert.equal((await post({amount:true,from:'USD',to:'THB'})).status,400);
  assert.equal((await req('rate?from=XYZ&to=THB')).status,400);
  assert.equal((await req('rate?from=USD&to=EUR')).status,502);
  assert.equal((await req('convert')).status,405);
  assert.equal((await req('convert',{method:'POST',body:'a'})).status,415);
  assert.equal((await req('convert',{method:'POST',body:'{',headers:{'Content-Type':'application/json'}})).status,400);
});

import { randomUUID } from 'node:crypto';
import { currencies } from '../shared/currencies.js';
import { isValidAmount, multiplyMoney } from '../shared/money.js';

const supported = new Set(currencies.map(([code]) => code));
const cache = new Map();
const pending = new Map();
const TTL = 5 * 60 * 1000;
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function code(value) {
  const normalized = typeof value === 'string' ? value.trim().toUpperCase() : '';
  if (!supported.has(normalized)) throw new ApiError(400, 'ไม่รองรับสกุลเงินนี้');
  return normalized;
}
export async function getRate(from, to) {
  const source = code(from), target = code(to);
  if (source === target) return { from: source, to: target, rate: 1, date: null };
  const key = source + '/' + target;
  const stored = cache.get(key);
  if (stored && stored.expires > Date.now()) return stored.value;
  if (pending.has(key)) return pending.get(key);
  const promise = (async () => {
    try {
      const upstream = await fetch('https://api.frankfurter.dev/v2/rate/' +
        source.toLowerCase() + '/' + target.toLowerCase(), {
        headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000),
      });
      if (!upstream.ok) throw new Error('Upstream HTTP ' + upstream.status);
      const data = await upstream.json();
      if (String(data.base).toUpperCase() !== source || String(data.quote).toUpperCase() !== target ||
          typeof data.rate !== 'number' || !Number.isFinite(data.rate) || data.rate <= 0 ||
          typeof data.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
        throw new Error('Unexpected upstream response');
      }
      const value = { from: source, to: target, rate: data.rate, date: data.date };
      cache.set(key, { value, expires: Date.now() + TTL });
      return value;
    } catch {
      throw new ApiError(502, 'ไม่สามารถดึงอัตราแลกเปลี่ยนได้ กรุณาลองใหม่');
    }
  })();
  pending.set(key, promise);
  try { return await promise; }
  finally { pending.delete(key); }
}
export async function convert(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !['number','string'].includes(typeof body.amount) || !isValidAmount(body.amount)) {
    throw new ApiError(400, 'จำนวนเงินต้องอยู่ระหว่าง 0.01 ถึง 1 ล้านล้าน และมีทศนิยมไม่เกิน 2 ตำแหน่ง');
  }
  const rate = await getRate(body.from, body.to);
  return { ...rate, amount: Number(body.amount), result: multiplyMoney(body.amount, rate.rate),
    id: randomUUID(), createdAt: new Date().toISOString() };
}

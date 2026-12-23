export type Rate = { from: string; to: string; rate: number; date: string | null };
export type Conversion = Rate & {
  id: string | number; amount: number; result: string | number; createdAt: string
};

const API = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
export const usesJava = Boolean(API);
const CLIENT_KEY = 'currency-converter-client';
const HISTORY_KEY = 'currency-converter-history-v2';
function clientId(): string {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    id = crypto.randomUUID();
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(20_000);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (usesJava && path !== '/api/health' && !path.startsWith('/api/rate')) {
    headers.set('X-Client-Id', clientId());
  }
  if (options.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(API + path, { ...options, headers, signal, cache: 'no-store' });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error(timeout.aborted ? 'เซิร์ฟเวอร์ตอบสนองช้า กรุณาลองใหม่' : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่');
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.message === 'string' ? data.message : 'ไม่สามารถดำเนินการได้ กรุณาลองใหม่');
  }
  if (response.status === 204) return undefined as T;
  try { return await response.json() as T; }
  catch { throw new Error('เซิร์ฟเวอร์ส่งข้อมูลไม่ถูกต้อง'); }
}
function isEntry(value: unknown): value is Conversion {
  if (!value || typeof value !== 'object') return false;
  const x = value as Partial<Conversion>;
  return (typeof x.id === 'string' || typeof x.id === 'number') &&
    typeof x.from === 'string' && typeof x.to === 'string' &&
    typeof x.amount === 'number' && Number.isFinite(x.amount) &&
    (typeof x.result === 'string' || typeof x.result === 'number') && Number.isFinite(Number(x.result)) &&
    typeof x.rate === 'number' && Number.isFinite(x.rate) &&
    typeof x.createdAt === 'string';
}
function localHistory(): Conversion[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(data) ? data.filter(isEntry).slice(0, 50) : [];
  } catch { return []; }
}
function writeHistory(history: Conversion[]) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50))); }
  catch { throw new Error('เบราว์เซอร์ไม่อนุญาตให้บันทึกประวัติหรือพื้นที่จัดเก็บเต็ม'); }
}
export const getRate = (from: string, to: string, signal?: AbortSignal) =>
  request<Rate>('/api/rate?' + new URLSearchParams({ from, to }), { signal });
export async function saveConversion(amount: number, from: string, to: string) {
  const entry = await request<Conversion>('/api/convert', { method: 'POST', body: JSON.stringify({ amount, from, to }) });
  if (!usesJava) writeHistory([entry, ...localHistory()]);
  return entry;
}
export async function getHistory(): Promise<Conversion[]> {
  return usesJava ? request<Conversion[]>('/api/history') : localHistory();
}
export async function deleteHistory(id: Conversion['id']): Promise<void> {
  if (usesJava) return request<void>('/api/history/' + encodeURIComponent(id), { method: 'DELETE' });
  writeHistory(localHistory().filter(item => item.id !== id));
}

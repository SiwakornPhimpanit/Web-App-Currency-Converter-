import { ApiError, getRate, convert } from './exchange.js';

export function sendJson(res, status, value) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(value));
}
async function readBody(req) {
  const type = String(req.headers['content-type'] || '');
  if (!type.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'กรุณาส่งข้อมูลแบบ JSON');
  }
  let body = req.body;
  if (body === undefined) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += Buffer.byteLength(chunk);
      if (size > 4096) throw new ApiError(413, 'ข้อมูลมีขนาดใหญ่เกินไป');
      chunks.push(Buffer.from(chunk));
    }
    body = Buffer.concat(chunks).toString('utf8');
  }
  if (Buffer.isBuffer(body)) body = body.toString('utf8');
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > 4096) throw new ApiError(413, 'ข้อมูลมีขนาดใหญ่เกินไป');
    try { body = JSON.parse(body); }
    catch { throw new ApiError(400, 'JSON ไม่ถูกต้อง'); }
  }
  if (Buffer.byteLength(JSON.stringify(body ?? null)) > 4096) throw new ApiError(413, 'ข้อมูลมีขนาดใหญ่เกินไป');
  return body;
}
function endpoint(method, action) {
  return async (req, res) => {
    if (req.method !== method) {
      res.setHeader('Allow', method);
      return sendJson(res, 405, { message: 'ไม่รองรับ HTTP Method นี้' });
    }
    try {
      const [status, data] = await action(req);
      return sendJson(res, status, data);
    } catch (error) {
      if (error instanceof ApiError) return sendJson(res, error.status, { message: error.message });
      console.error('Currency API:', error);
      return sendJson(res, 500, { message: 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์' });
    }
  };
}
export const healthHandler = endpoint('GET', async () => [200, { status: 'UP', runtime: 'node' }]);
export const rateHandler = endpoint('GET', async req => {
  const params = new URL(req.url || '/', 'http://localhost').searchParams;
  return [200, await getRate(params.get('from'), params.get('to'))];
});
export const convertHandler = endpoint('POST', async req => [201, await convert(await readBody(req))]);
export const routes = {
  '/api/health': healthHandler,
  '/api/rate': rateHandler,
  '/api/convert': convertHandler,
};

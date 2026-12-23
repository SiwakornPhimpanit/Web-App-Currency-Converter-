import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { routes, sendJson } from './server/http.js';

function localApi() {
  const middleware = (req, res, next) => {
    const path = new URL(req.url || '/', 'http://localhost').pathname;
    if (!path.startsWith('/api/')) return next();
    const handler = routes[path];
    if (!handler) return sendJson(res, 404, { message: 'ไม่พบ API นี้' });
    void handler(req, res);
  };
  return {
    name: 'currency-local-api',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
export default defineConfig({
  root: 'frontend',
  envDir: '..',
  plugins: [react(), localApi()],
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
});

import { httpServerHandler } from 'cloudflare:node';
import { createApp } from './app.js';
import { setWorkerEnv } from './config/runtime.js';

const WORKER_VIRTUAL_PORT = 8787;
const app = createApp();
app.listen(WORKER_VIRTUAL_PORT);

const expressHandler = httpServerHandler({ port: WORKER_VIRTUAL_PORT });

export default {
  async fetch(request, env, ctx) {
    // Bind Worker secrets and R2/ASSETS bindings for this invocation
    setWorkerEnv(env);

    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
      return expressHandler.fetch(request, env, ctx);
    }

    // Serve Vite SPA static assets via Cloudflare Assets binding
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Static assets binding (ASSETS) not configured.', { status: 404 });
  },
};

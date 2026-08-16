// Cloudflare Worker for the Customer Support Dashboard.
//
// All HTML / CSS / JS / SVG content is served from INLINE STRING constants
// (see src/static/manifest.js), so no ASSETS binding or external file uploads
// are needed. The large JS bundle is split across multiple small string files
// under src/static/m1/ and reassembled at import time.
//
// Because the app uses client-side routing (react-router-dom), any request that
// doesn't match a known static path (e.g. /inbox, /customers, /analytics) is
// served index.html so React Router can handle the route.

import { registry } from './static/manifest.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Serve an exact match from the inline registry if one exists.
    for (const entry of registry) {
      if (entry.path === pathname) {
        return new Response(entry.body, {
          headers: {
            'Content-Type': entry.type,
            'Cache-Control': entry.cache,
          },
        });
      }
    }

    // SPA fallback: serve index.html for client-side routes.
    const htmlEntry = registry.find((e) => e.path === '/index.html');
    if (htmlEntry) {
      const apiBase = env.VITE_API_URL || '';
      let body = htmlEntry.body;
      if (apiBase) {
        const configScript = `<script>window.__VITE_API_URL__="${apiBase}";</script>`;
        body = body.replace(/<head[^>]*>/i, `<head>${configScript}`);
      }
      return new Response(body, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};

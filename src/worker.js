export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ success: true, data: { status: 'ok', service: 'frontend' } }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (env.ASSETS) {
      const assetResponse = await env.ASSETS.fetch(request);

      if (assetResponse.status === 200) {
        const contentType = assetResponse.headers.get('content-type') || '';
        if (contentType.includes('text/html') || (await looksLikeHtml(assetResponse))) {
          return injectConfig(assetResponse, env);
        }
        return assetResponse;
      }

      // If the request looks like a static asset, do not fall back to index.html.
      // Returning index.html for a missing .js/.css file causes MIME-type errors.
      if (isStaticAssetRequest(url.pathname)) {
        console.warn('[Worker] Static asset not found:', url.pathname, 'status:', assetResponse.status);
        return assetResponse;
      }

      // SPA fallback: serve index.html for client-side routes
      const indexUrl = new URL('/index.html', url.origin);
      const indexResponse = await env.ASSETS.fetch(new Request(indexUrl, { method: 'GET', headers: request.headers }));
      if (indexResponse.status === 200) {
        return injectConfig(indexResponse, env);
      }
    }

    return new Response(JSON.stringify({ success: false, error: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  }
};

function isStaticAssetRequest(pathname) {
  if (pathname.startsWith('/assets/')) {
    return true;
  }
  if (/\.(js|css|map|json|svg|ico|png|jpg|jpeg|gif|webp|avif|woff|woff2|ttf|eot|otf)$/i.test(pathname)) {
    return true;
  }
  return false;
}

function buildConfigScript(env) {
  return `<script>window.__VITE_API_URL__="${env.VITE_API_URL || ''}";window.__VITE_SUPABASE_URL__="${env.VITE_SUPABASE_URL || ''}";window.__VITE_SUPABASE_ANON_KEY__="${env.VITE_SUPABASE_ANON_KEY || ''}";</script>`;
}

async function looksLikeHtml(response) {
  try {
    const text = await response.clone().text();
    return /<html[\s>]/i.test(text) || /<!doctype html>/i.test(text);
  } catch {
    return false;
  }
}

async function injectConfig(response, env) {
  const html = await response.text();
  const configScript = buildConfigScript(env);
  const modifiedHtml = html.replace('</head>', `${configScript}</head>`);
  return new Response(modifiedHtml, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

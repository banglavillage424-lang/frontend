export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ success: true, data: { status: 'ok', service: 'frontend' } }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Proxy API requests to the backend gateway
    if (url.pathname.startsWith('/api/')) {
      return proxyToBackend(request, env);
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
  },
};

async function proxyToBackend(request, env) {
  const backendUrl = env.VITE_API_URL || 'https://backend.banglavillage424.workers.dev';
  const url = new URL(request.url);
  const targetUrl = `${backendUrl}${url.pathname}${url.search}`;

  console.log('[Worker] Proxying API request:', { from: url.pathname, to: targetUrl });

  console.log('[frontend-worker] document content proxy', {
    hasAuthorization: Boolean(request.headers.get('Authorization')),
  });

  // Forward relevant headers
  const headers = new Headers();
  const forwardHeaders = ['authorization', 'x-persistent-token', 'content-type', 'accept', 'origin'];
  for (const name of forwardHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // For binary responses, we need to preserve the original body
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const response = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body?.byteLength > 0 ? body : undefined,
      redirect: 'manual',
    });

    const responseContentType = response.headers.get('content-type');
    const responseContentLength = response.headers.get('content-length');
    console.log('[Worker] Backend response:', {
      status: response.status,
      contentType: responseContentType,
      contentLength: responseContentLength,
      url: url.pathname,
    });

    const responseHeaders = new Headers();
    for (const [key, value] of response.headers.entries()) {
      responseHeaders.set(key, value);
    }

    const origin = request.headers.get('Origin');
    if (origin) {
      responseHeaders.set('Access-Control-Allow-Origin', origin);
      responseHeaders.set('Vary', 'Origin');
    }

    const responseArrayBuffer = await response.arrayBuffer();
    if (response.status === 200 && responseContentType && !responseContentType.includes('application/json')) {
      try {
        const previewBytes = new Uint8Array(responseArrayBuffer);
        const preview = Array.from(previewBytes.slice(0, 16))
          .map(b => String.fromCharCode(b))
          .join("");
        console.log('[Worker] Backend response binary preview:', {
          url: url.pathname,
          firstBytes: preview,
        });
      } catch {
        // ignore preview errors
      }
    }

    return new Response(responseArrayBuffer, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('[Worker] Proxy error:', error);
    return new Response(JSON.stringify({ success: false, error: 'Backend unavailable' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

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

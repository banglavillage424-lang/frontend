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
        if (contentType.includes('text/html')) {
          const html = await assetResponse.text();
          const configScript = `<script>window.__VITE_API_URL__="${env.VITE_API_URL || ''}";window.__VITE_SUPABASE_URL__="${env.VITE_SUPABASE_URL || ''}";window.__VITE_SUPABASE_ANON_KEY__="${env.VITE_SUPABASE_ANON_KEY || ''}";</script>`;
          const modifiedHtml = html.replace('</head>', `${configScript}</head>`);
          return new Response(modifiedHtml, {
            status: 200,
            headers: { 'Content-Type': 'text/html' }
          });
        }
        return assetResponse;
      }

      const indexUrl = new URL('/index.html', url.origin);
      const indexResponse = await env.ASSETS.fetch(new Request(indexUrl, { method: 'GET', headers: request.headers }));
      if (indexResponse.status === 200) {
        const html = await indexResponse.text();
        const configScript = `<script>window.__VITE_API_URL__="${env.VITE_API_URL || ''}";window.__VITE_SUPABASE_URL__="${env.VITE_SUPABASE_URL || ''}";window.__VITE_SUPABASE_ANON_KEY__="${env.VITE_SUPABASE_ANON_KEY || ''}";</script>`;
        const modifiedHtml = html.replace('</head>', `${configScript}</head>`);
        return new Response(modifiedHtml, {
          status: 200,
          headers: { 'Content-Type': 'text/html' }
        });
      }
    }

    return new Response(JSON.stringify({ success: false, error: 'Not Found' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
  }
};

// SETTINGS — the bucket is supplied by the GCG_ASSETS R2 binding.
const CONFIG = {enabled:true, cacheSeconds:300};
const TYPES = {webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',avif:'image/avif',json:'application/json; charset=utf-8',csv:'text/csv; charset=utf-8'};
const cors = {'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'};
const fail = status => new Response(null,{status,headers:{...cors,'Cache-Control':'no-store'}});

// Only public website data is exposed through the data route.
const DATA_KEY = /^data\/(?:cards\/(?:[A-Z]{2}\d{2,}|tokens)\.json|pairings\/[A-Z]{2}\d{2,}Pairings\.csv|(?:sets|pricing|avatars)\.csv|custom-emojis\.json)$/;
function validKey(key) {
  if (DATA_KEY.test(key)) return true;
  const card=/^(cards|alternate)\/(Tokens|[A-Z]{2}\d{2,})\/([A-Z]{2}\d{2,}-\d{3}|T-\d{3})\.(webp|png)$/.exec(key);
  if (card) return card[3].startsWith('T-') ? card[2]==='Tokens' : card[3].startsWith(card[2]+'-');
  const promo=/^promos\/(EXBP|EXRP|RP)\/(EXBP|EXRP|RP)-\d{3}\.(webp|png)$/.exec(key);
  if (promo) return promo[1]===promo[2];
  if (/^promos\/store-promos\/\(\d{2}\) \d{4}-season-\d+\/\d{3}w?\.(webp|png)$/.test(key)) return true;
  if (/^avatars\/(Pilots|Units)\/[a-z0-9_ ()-]+\.(webp|png)$/i.test(key)) return true;
  if (/^reveals\/([A-Z]{2}\d{2,})\/\1(_AASP)?Reveal\.(webp|png)$/.test(key)) return true;
  return /^site-assets\/images\/(basic|SetThumbnails|emojis|gundamrace-assets)\/(?:[a-zA-Z0-9_ ()-]+\/)*[a-zA-Z0-9_ ()-]+\.(webp|png|jpg|jpeg|gif|avif)$/.test(key);
}

function matches(request, etag) {
  const tags = request.headers.get('If-None-Match') || '';
  return tags.split(',').some(tag => tag.trim() === '*' || tag.trim().replace(/^W\//, '') === etag);
}

// Revalidate only the requested asset. Keep the edge TTL separate from browser policy.
async function serveAsset(request, bucket, ctx, key, ext) {
  const meta = await bucket.head(key);
  if (!meta) return fail(404);
  const headers = { ...cors, 'Cache-Control': 'public, no-cache', ETag: meta.httpEtag };
  if (matches(request, meta.httpEtag))
    return new Response(null, { status: 304, headers });
  headers['Content-Type'] = TYPES[ext];
  headers['Content-Length'] = String(meta.size);
  if (request.method === 'HEAD') return new Response(null, { headers });

  const url = new URL(request.url);
  url.search = '';
  url.searchParams.set('version', meta.version);
  const cacheKey = new Request(url);
  const cache = caches.default;
  const hit = await cache.match(cacheKey).catch(() => null);
  if (hit && hit.status === 200 && hit.headers.get('ETag') === meta.httpEtag)
    return new Response(hit.body, { headers });

  const image = await bucket.get(key);
  if (!image) return fail(404);
  // An upload can finish between head and get. Cache under the actual version.
  url.searchParams.set('version', image.version);
  headers.ETag = image.httpEtag;
  headers['Content-Length'] = String(image.size);
  const response = new Response(image.body, { headers });
  const edge = response.clone();
  edge.headers.set('Cache-Control', 'public, max-age=' + CONFIG.cacheSeconds);
  ctx.waitUntil(cache.put(new Request(url), edge).catch(() => {}));
  return response;
}

export default {
  async fetch(request,env,ctx) {
    if (!CONFIG.enabled || !env.GCG_ASSETS) return fail(503);
    if (!['GET','HEAD'].includes(request.method)) return fail(405);
    const url=new URL(request.url);
    if (url.pathname==='/avatar-list') {
      if (request.method!=='GET') return fail(405);

      try {
        const ids=new Set();
        let cursor;
        do {
          const page=await env.GCG_ASSETS.list({prefix:'avatars/',limit:1000,cursor});
          for (const object of page.objects) {
            const m=/^avatars\/(Pilots|Units)\/([a-z0-9_ ()-]+)\.(webp|png)$/i.exec(object.key);
            if (m && ['Pilots','Units'].includes(m[1]) && !m[2].toLowerCase().endsWith('_spritesheet'))
              ids.add(m[1]+'/'+m[2]);
          }
          cursor=page.truncated?page.cursor:undefined;
        } while (cursor);
        const body = JSON.stringify([...ids].sort());
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
        const tag = '"' + btoa(String.fromCharCode(...new Uint8Array(digest))) + '"';
        const headers = {...cors, 'Cache-Control':'public, no-cache', ETag:tag};
        if (matches(request, tag)) return new Response(null, {status:304, headers});
        headers['Content-Type']='application/json; charset=utf-8';
        return new Response(body, {headers});
      } catch { return fail(502); }
    }
    let key;
    try { key=decodeURIComponent(url.pathname.slice(1)); } catch { return fail(404); }
    if (!validKey(key)) return fail(404);
    const ext=key.split('.').pop().toLowerCase();
    try { return await serveAsset(request, env.GCG_ASSETS, ctx, key, ext); }
    catch { return fail(502); }
  }
};

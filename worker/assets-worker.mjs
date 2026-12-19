// SETTINGS — the bucket is supplied by the GCG_ASSETS R2 binding.
const CONFIG = {enabled:true, cacheSeconds:300, missingSeconds:60, avatarListSeconds:60, dataCacheSeconds:30};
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

export default {
  async fetch(request,env,ctx) {
    if (!CONFIG.enabled || !env.GCG_ASSETS) return fail(503);
    if (!['GET','HEAD'].includes(request.method)) return fail(405);
    const url=new URL(request.url);
    if (url.pathname==='/avatar-list') {
      if (request.method!=='GET') return fail(405);
      const cache= caches.default, cacheKey=new Request(url.origin+'/avatar-list');
      const hit=await cache.match(cacheKey).catch(()=>null);
      if (hit) return hit;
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
        const response=Response.json([...ids].sort(),{headers:{...cors,'Cache-Control':'public, max-age='+CONFIG.avatarListSeconds}});
        ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
        return response;
      } catch { return fail(502); }
    }
    let key;
    try { key=decodeURIComponent(url.pathname.slice(1)); } catch { return fail(404); }
    if (!validKey(key)) return fail(404);
    const ext=key.split('.').pop().toLowerCase();
    const cache=caches.default, cacheKey=new Request(url.origin+url.pathname);
    const hit=await cache.match(cacheKey).catch(()=>null);
    if (hit) return request.method==='HEAD'?new Response(null,{status:hit.status,headers:hit.headers}):hit;
    try {
      const head=request.method==='HEAD';
      const object=head?await env.GCG_ASSETS.head(key):await env.GCG_ASSETS.get(key);
      const isData=key.startsWith('data/');
      const cacheSeconds=isData?CONFIG.dataCacheSeconds:(object?CONFIG.cacheSeconds:CONFIG.missingSeconds);
      const headers={...cors,'Cache-Control':isData && !object?'no-store':'public, max-age='+cacheSeconds};
      if (!object) {
        const missing=new Response(null,{status:404,headers});
        if (!head && !isData) ctx.waitUntil(cache.put(cacheKey,missing.clone()).catch(()=>{}));
        return missing;
      }
      headers['Content-Type']=TYPES[ext];
      if (object.httpEtag) headers.ETag=object.httpEtag;
      if (object.size!==undefined) headers['Content-Length']=String(object.size);
      const response=new Response(head?null:object.body,{headers});
      if (!head) ctx.waitUntil(cache.put(cacheKey,response.clone()).catch(()=>{}));
      return response;
    } catch { return fail(502); }
  }
};

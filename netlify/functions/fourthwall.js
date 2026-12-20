// Netlify Functions: proxy to Fourthwall Storefront API.
// The storefront token stays server-side; it is never returned or logged.
const BASE = 'https://storefront-api.fourthwall.com/v1';
const { fetchCompleteCatalog } = require('../vault-catalog-core.js');
const SNAPSHOT = require('../catalog-snapshot.json');
const MAX_PAGE_SIZE = 50; // larger pages exceed the 6 MB function response limit (HTTP 502)
const json = (statusCode, body, extra = {}) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra }, body: JSON.stringify(body) });

let memo = null; // { at, payload } — warm-instance cache of the last complete live catalog

async function catalogResponse(token) {
  if (memo && Date.now() - memo.at < 60_000) return json(200, memo.payload, { 'Netlify-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' });
  let reason = 'Fourthwall Storefront token not configured for this deploy context';
  if (token) {
    try {
      const live = await fetchCompleteCatalog(token);
      const fetchedAt = new Date().toISOString();
      const payload = {
        results: live.results,
        paging: { pageNumber: 0, pageSize: live.results.length, elementsSize: live.results.length, elementsTotal: live.results.length, totalPages: 1, hasNextPage: false },
        vault: { stale: false, complete: true, fetchedAt, count: live.results.length, upstreamTotal: live.upstreamTotal, duplicatesRemoved: live.duplicates },
      };
      memo = { at: Date.now(), payload };
      return json(200, payload, { 'Netlify-CDN-Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' });
    } catch (err) {
      reason = err.message;
      console.warn('Live catalog unavailable:', reason);
    }
  }
  // Last-known-good fallback: the newest complete live catalog this instance saw, else the bundled snapshot.
  // Marked stale so the storefront labels it and only allows purchase after a live per-product check.
  const base = memo?.payload || { results: SNAPSHOT.results, vault: { fetchedAt: SNAPSHOT.fetchedAt } };
  const results = base.results;
  return json(200, {
    results,
    paging: { pageNumber: 0, pageSize: results.length, elementsSize: results.length, elementsTotal: results.length, totalPages: 1, hasNextPage: false },
    vault: { stale: true, complete: true, fetchedAt: base.vault.fetchedAt, count: results.length, reason },
  });
}

exports.handler = async (event) => {
  const method = event.httpMethod || 'GET';
  if (!['GET', 'POST'].includes(method)) return json(405, { error: 'Method not allowed' });
  const token = process.env.FOURTHWALL_STOREFRONT_TOKEN;
  const qs = event.queryStringParameters || {};
  let tail = qs.fwpath || '';
  // A whole-catalog listing request without an explicit page returns the complete, de-duplicated catalog.
  const [tailPath, tailQuery = ''] = tail.split('?');
  const tailParams = new URLSearchParams(tailQuery);
  if (method === 'GET' && (tailPath === '/products' || tailPath === '/collections/all/products') && !tailParams.has('page') && qs.page == null)
    return catalogResponse(token);
  if (!token) return json(503, { error: 'Fourthwall Storefront token not configured for this deploy context' });
  if (tail === '/products' || tailPath === '/products') tail = '/collections/all/products' + (tailQuery ? '?' + tailQuery : '');
  if (!/^\/(?:products(?:\/[^/?]+)?|collections(?:\/[^/?]+(?:\/products)?)?|carts(?:\/[^/?]+(?:\/(?:add|remove|change))?)?|shop)(?:\?.*)?$/.test(tail))
    return json(404, { error: 'Unsupported storefront path' });
  const url = new URL(BASE + tail);
  for (const [k, v] of Object.entries(qs))
    if (!['storefront_token', 'fwpath'].includes(k) && v != null) url.searchParams.set(k, v);
  if (Number(url.searchParams.get('size')) > MAX_PAGE_SIZE) url.searchParams.set('size', String(MAX_PAGE_SIZE));
  url.searchParams.set('storefront_token', token);
  if (!url.searchParams.has('currency')) url.searchParams.set('currency', 'USD');
  // Reads are retried on transient errors; cart writes (POST) are sent exactly once and never retried.
  const attempts = method === 'GET' ? 3 : 1;
  let res;
  for (let i = 0; i < attempts; i++) {
    try {
      res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? (event.body || '{}') : undefined, signal: AbortSignal.timeout(method === 'GET' ? 8000 : 15000) });
      if (![429, 502, 503, 504].includes(res.status) || i === attempts - 1) break;
      await res.body?.cancel();
    } catch (err) {
      res = null;
      if (i === attempts - 1) return json(502, { error: method === 'POST' ? 'Fourthwall did not confirm the cart request; it was not retried. Please try again.' : 'Fourthwall service unreachable' });
    }
    await new Promise(resolve => setTimeout(resolve, 300 * (i + 1)));
  }
  const body = await res.text();
  return { statusCode: res.status, headers: { 'Content-Type': res.headers.get('content-type') || 'application/json', 'Cache-Control': 'no-store' }, body };
};

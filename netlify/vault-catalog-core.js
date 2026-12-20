// Complete, de-duplicated, compact THE VAULT catalog from the Fourthwall Storefront API.
// Read-only: only GET requests are made here. Never logs or returns the storefront token.
const BASE = 'https://storefront-api.fourthwall.com/v1';
// Fourthwall pages are 0-indexed; ~100 KB per product means a single size=100 page
// exceeds the 6 MB function response limit (the cause of the storefront's 502).
const PAGE_SIZE = 25;
const MAX_PAGES = 40;
// Intentionally retired product: never list it again.
const EXCLUDED = p => p.slug === 'make-gas-2-40-again-dad-hat' || /make\s+gas\s+\$?2[.\s]?40\s+again/i.test(p.name || '');

async function getJson(path, token, params = {}) {
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set('currency', 'USD');
  url.searchParams.set('storefront_token', token);
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (res.ok) return await res.json();
      lastError = new Error('Fourthwall HTTP ' + res.status);
      if (![429, 500, 502, 503, 504].includes(res.status)) break;
      await res.body?.cancel();
    } catch (err) {
      lastError = new Error(err?.name === 'TimeoutError' ? 'Fourthwall request timed out' : 'Fourthwall unreachable');
    }
    await new Promise(r => setTimeout(r, 300 * (attempt + 1)));
  }
  throw lastError;
}

const img = i => (i && typeof i.url === 'string' ? { url: i.url, width: i.width, height: i.height } : null);
function compact(p) {
  return {
    id: p.id, name: p.name, slug: p.slug, description: p.description || '', state: p.state, access: p.access, type: p.type,
    images: (p.images || []).map(img).filter(Boolean),
    variants: (p.variants || []).map(v => ({
      id: v.id, name: v.name, unitPrice: v.unitPrice, compareAtPrice: v.compareAtPrice, attributes: v.attributes, stock: v.stock,
      // The first image per variant drives color previews; full galleries come from /products/{slug}.
      images: (v.images || []).slice(0, 1).map(img).filter(Boolean),
    })),
  };
}

// Walk every page until the API says there is no next page, then verify the total.
async function fetchCompleteCatalog(token) {
  const byId = new Map();
  const seenSlugs = new Set();
  let total = null;
  let duplicates = 0;
  for (let page = 0; page < MAX_PAGES; page++) {
    const d = await getJson('/collections/all/products', token, { page, size: PAGE_SIZE });
    const batch = Array.isArray(d?.results) ? d.results : [];
    if (typeof d?.paging?.elementsTotal === 'number') total = d.paging.elementsTotal;
    for (const p of batch) {
      if (!p?.id || !p?.slug) continue;
      if (byId.has(p.id) || seenSlugs.has(p.slug)) { duplicates++; continue; }
      byId.set(p.id, p); seenSlugs.add(p.slug);
    }
    const hasNext = d?.paging ? d.paging.hasNextPage === true : batch.length === PAGE_SIZE;
    if (!hasNext || !batch.length) break;
  }
  const all = [...byId.values()];
  if (!all.length) throw new Error('Fourthwall returned no products');
  if (total !== null && all.length + duplicates < total) throw new Error(`Incomplete catalog: ${all.length}/${total}`);
  const published = all.filter(p => (!p.access?.type || p.access.type === 'PUBLIC') && !EXCLUDED(p)).map(compact);
  return { results: published, upstreamTotal: total ?? all.length, duplicates };
}

module.exports = { fetchCompleteCatalog, compact, EXCLUDED, PAGE_SIZE };

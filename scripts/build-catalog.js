// Runs at build time: fetch candidate paintings once and bake them into lib/catalog.json,
// so requests never depend on the museum API (it rate-limits shared Vercel IPs).
const fs = require('fs');
const path = require('path');
const API = 'https://api.artic.edu/api/v1/artworks/search';
const UA = 'daily-art-wallpaper (personal project)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PORTRAIT = { min: 1.35, max: 2.4 };   // height / width, for iPhone
const LANDSCAPE = { min: 1.3, max: 2.1 };   // width / height, for Mac

async function page(must, p) {
  for (let tries = 0; tries < 8; tries++) {
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'AIC-User-Agent': UA },
      body: JSON.stringify({ query: { bool: { must } }, fields: 'id,title,artist_title,date_display,image_id,thumbnail,medium_display,is_boosted', limit: 100, page: p }),
    });
    if (r.status === 429 || r.status >= 500) { await sleep(5000 * (tries + 1)); continue; }
    if (!r.ok) throw new Error(`AIC ${r.status}`);
    return r.json();
  }
  throw new Error('AIC kept rate limiting');
}

async function collect(must, maxPages) {
  const out = [];
  for (let p = 1; p <= maxPages; p++) {
    const j = await page(must, p);
    out.push(...j.data);
    if (p * 100 >= Math.min(j.pagination.total, 1000)) break;
    await sleep(1100);
  }
  return out;
}

(async () => {
  const base = [{ term: { is_public_domain: true } }, { term: { artwork_type_id: 1 } }, { exists: { field: 'image_id' } }];
  const boosted = await collect([...base, { term: { is_boosted: true } }, { range: { 'thumbnail.width': { gte: 1200 } } }, { range: { 'thumbnail.height': { gte: 1200 } } }], 10);
  const more = await collect([...base, { range: { 'thumbnail.width': { gte: 2000 } } }, { range: { 'thumbnail.height': { gte: 2000 } } }], 10);
  const seen = new Set(); const all = [];
  for (const a of [...boosted, ...more]) {
    if (seen.has(a.id) || !a.image_id || !a.thumbnail || !a.thumbnail.width || !a.thumbnail.height) continue;
    seen.add(a.id); all.push(a);
  }
  const row = a => ({ id: a.id, image_id: a.image_id, w: a.thumbnail.width, h: a.thumbnail.height, title: a.title, artist: a.artist_title || '', year: a.date_display || '', medium: a.medium_display || '' });
  const iphone = all.filter(a => { const r = a.thumbnail.height / a.thumbnail.width; return r >= PORTRAIT.min && r <= PORTRAIT.max; }).map(row).sort((x, y) => x.id - y.id);
  const mac = all.filter(a => { const r = a.thumbnail.width / a.thumbnail.height; return r >= LANDSCAPE.min && r <= LANDSCAPE.max; }).map(row).sort((x, y) => x.id - y.id);
  if (iphone.length < 20 || mac.length < 20) throw new Error(`Too few candidates: ${iphone.length} portrait, ${mac.length} landscape`);
  fs.writeFileSync(path.join(__dirname, '..', 'lib', 'catalog.json'), JSON.stringify({ builtAt: new Date().toISOString(), iphone, mac }));
  fs.mkdirSync(path.join(__dirname, '..', 'public'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  console.log(`catalog: ${iphone.length} portrait, ${mac.length} landscape (from ${all.length})`);
})().catch(e => { console.error(e); process.exit(1); });

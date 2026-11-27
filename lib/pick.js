// Daily public-domain art picker. Candidates are baked in at build time (scripts/build-catalog.js).
const catalog = require('./catalog.json');
const IIIF = 'https://www.artic.edu/iiif/2';
const WIDTH = { iphone: 1686, mac: 3000 };

function todayET(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function secondsUntilMidnightET(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(now).map(p => [p.type, p.value]));
  const elapsed = (Number(parts.hour) % 24) * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  return Math.max(60, 86400 - elapsed);
}

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A fixed shuffle per device, walked one step per day: no repeats until the list runs out.
const orders = {};
function order(device) {
  if (!orders[device]) {
    const n = catalog[device].length, idx = [...Array(n).keys()], rand = rng(device === 'mac' ? 2027 : 1686);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    orders[device] = idx;
  }
  return orders[device];
}

function pickFor(device, date, random = false) {
  const list = catalog[device], ord = order(device);
  const day = Math.floor(Date.parse(`${date}T12:00:00Z`) / 86400000);
  const a = random ? list[Math.floor(Math.random() * list.length)] : list[ord[((day % ord.length) + ord.length) % ord.length]];
  const width = Math.min(a.w, WIDTH[device]);
  return {
    title: a.title, artist: a.artist || 'Unknown artist', year: a.year || null, medium: a.medium || null,
    imageUrl: `${IIIF}/${a.image_id}/full/${width},/0/default.jpg`,
    width, height: Math.round(a.h * (width / a.w)),
    source: `https://www.artic.edu/artworks/${a.id}`,
    museum: 'Art Institute of Chicago', license: 'CC0 Public Domain',
  };
}

async function pickDay(date, random = false) {
  return { date, timezone: 'America/New_York', random, iphone: pickFor('iphone', date, random), mac: pickFor('mac', date, random) };
}

function resolveDate(req) {
  const q = req.query && req.query.date;
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return { date: q, custom: true };
  return { date: todayET(), custom: false };
}

function setCache(res, custom) {
  const s = custom ? 86400 : secondsUntilMidnightET();
  res.setHeader('Cache-Control', `public, max-age=0, s-maxage=${s}, stale-while-revalidate=60`);
}

module.exports = { pickDay, resolveDate, setCache, catalogInfo: () => ({ builtAt: catalog.builtAt, iphone: catalog.iphone.length, mac: catalog.mac.length }) };

// /iphone.jpg and /mac.jpg -> today's image bytes, proxied so clients never hit
// the museum site's bot check (Shortcuts can't pass a captcha).
const { pickDay, resolveDate, setCache } = require('../lib/pick');
const MAX_BYTES = 4.3 * 1024 * 1024; // Vercel function response limit is 4.5 MB

async function fetchImage(url) {
  const r = await fetch(url, { headers: { 'AIC-User-Agent': 'daily-art-wallpaper (personal project)' } });
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !type.startsWith('image/')) throw new Error(`image fetch ${r.status} ${type}`);
  return Buffer.from(await r.arrayBuffer());
}

module.exports = async (req, res) => {
  const device = req.query.device === 'mac' ? 'mac' : 'iphone';
  const { date, custom } = resolveDate(req);
  const random = !!req.query.random;
  const day = await pickDay(date, random);
  const art = day[device];
  try {
    let buf = await fetchImage(art.imageUrl);
    for (const w of [2400, 1686, 843]) {
      if (buf.length <= MAX_BYTES) break;
      if (w >= art.width) continue;
      buf = await fetchImage(art.imageUrl.replace(/\/full\/\d+,\//, `/full/${w},/`));
    }
    if (random) res.setHeader('Cache-Control', 'no-store, max-age=0');
    else setCache(res, custom);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Content-Disposition', `inline; filename="${device}-${random ? Date.now() : date}.jpg"`);
    res.setHeader('X-Art-Title', encodeURIComponent(`${art.title} - ${art.artist}`));
    res.status(200).end(buf);
  } catch (e) {
    // Fall back to sending the client straight to the museum's image
    console.error('proxy failed', e);
    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, art.imageUrl);
  }
};

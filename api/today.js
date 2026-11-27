const { pickDay, resolveDate, setCache, catalogInfo } = require('../lib/pick');
module.exports = async (req, res) => {
  try {
    const { date, custom } = resolveDate(req);
    const random = !!req.query.random;
    const day = await pickDay(date, random);
    if (req.query.check) {
      for (const k of ['iphone', 'mac']) {
        const r = await fetch(day[k].imageUrl, { method: 'HEAD' });
        day[k].check = { status: r.status, type: r.headers.get('content-type'), bytes: r.headers.get('content-length') };
      }
      day.catalog = catalogInfo();
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(day);
    }
    if (random) res.setHeader('Cache-Control', 'no-store, max-age=0');
    else setCache(res, custom);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.status(200).json(day);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: String(e.message || e) });
  }
};

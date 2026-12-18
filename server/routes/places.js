// Place search for the profile, using the free OpenStreetMap-based Photon service (no key needed).
// The server makes the call so the browser never talks to it directly.
const router = require('express').Router();
const CITYISH = ['city', 'town', 'village', 'municipality', 'state', 'state_district', 'county'];

function shape(f) {
  const p = f.properties || {};
  const [lng, lat] = f.geometry?.coordinates || [];
  const isCity = p.osm_key === 'place' && CITYISH.includes(p.osm_value);
  const city = isCity ? p.name : (p.city || p.county || p.state || '');
  const area = isCity ? '' : (p.osm_key === 'place' ? p.name : (p.locality || p.district || p.name || ''));
  const label = [...new Set([area, city, p.state])].filter(Boolean).join(', ');
  const pin = String(p.postcode || '').replace(/\s/g, '');
  return { label, area, city, state: p.state || '', pincode: /^[1-9]\d{5}$/.test(pin) ? pin : '', lat, lng };
}

async function photon(path, params) {
  const res = await fetch(`https://photon.komoot.io/${path}?` + new URLSearchParams(params), {
    headers: { 'User-Agent': 'FlatMatch/1.0' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('Photon ' + res.status);
  return ((await res.json()).features || []).map(shape).filter((p) => p.label && Number.isFinite(p.lat) && Number.isFinite(p.lng));
}
const unavailable = (res, e) => {
  console.error('Place lookup failed:', e.message);
  res.status(502).json({ message: 'Place search is not available right now. Type your city and area instead.' });
};

router.get('/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q.length < 3 || q.length > 80) return res.json([]);
  try {
    const list = await photon('api/', { q, limit: 10, lang: 'en', bbox: '68,6,98,36' }); // India
    const seen = new Set();
    res.json(list.filter((p) => !seen.has(p.label) && seen.add(p.label)).slice(0, 6));
  } catch (e) { unavailable(res, e); }
});

router.get('/reverse', async (req, res) => {
  const lat = Number(req.query.lat), lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return res.status(400).json({ message: 'Invalid location' });
  try { res.json((await photon('reverse', { lat, lon: lng, limit: 1, lang: 'en' }))[0] || null); }
  catch (e) { unavailable(res, e); }
});

// Pincode -> area, city and a map position. India Post knows the names, the map service gives the position.
const SUFFIX = /\s+(S\.?O|B\.?O|H\.?O|G\.?P\.?O|P\.?O)\.?$/i;
async function postOffice(pin) {
  const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { headers: { 'User-Agent': 'FlatMatch/1.0' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error('India Post ' + res.status);
  const o = (await res.json())?.[0]?.PostOffice?.[0];
  return o ? { area: String(o.Name).replace(SUFFIX, '').trim(), district: o.District, state: o.State } : null;
}
router.get('/pincode', async (req, res) => {
  const pin = typeof req.query.pin === 'string' ? req.query.pin.trim() : '';
  if (!/^[1-9]\d{5}$/.test(pin)) return res.status(400).json({ message: 'Enter a valid 6-digit pincode' });
  let failed = 0;
  try {
    const po = await postOffice(pin).catch((e) => { failed++; console.error('Pincode lookup failed:', e.message); return null; });
    if (po) {
      const geo = (await photon('api/', { q: `${po.area}, ${po.district}, ${po.state}`, limit: 3, lang: 'en', bbox: '68,6,98,36' }).catch(() => []))[0];
      const city = geo?.city || po.district;
      return res.json({ pincode: pin, area: po.area, city, state: po.state, lat: geo?.lat ?? null, lng: geo?.lng ?? null,
        label: [...new Set([po.area, city, po.state])].join(', ') });
    }
    const hit = (await photon('api/', { q: pin, limit: 10, lang: 'en', bbox: '68,6,98,36' }).catch((e) => { failed++; console.error('Pincode lookup failed:', e.message); return []; }))
      .find((p) => p.pincode === pin);
    if (hit) return res.json({ ...hit, pincode: pin });
    if (failed === 2) throw new Error('both services failed');
    res.status(404).json({ message: 'We could not find this pincode. Check the number, or type your city and area.' });
  } catch (e) { unavailable(res, e); }
});

module.exports = router;

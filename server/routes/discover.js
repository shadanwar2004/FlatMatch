const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const User = require('../models/User');
const Swipe = require('../models/Swipe');
const Match = require('../models/Match');
const compatibility = require('../utils/compatibility');
const { km } = require('../utils/geo');
const { cityRegex } = require('../utils/cities');
const { blockedWith } = require('../utils/blocks');
const PUBLIC = '-email -password -phone -emailVerified -blocked -blockedReason -inboxSeenAt -__v';
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Who can live together: someone with a flat <-> someone who needs one; two people with no flat <-> each other
const fits = { 'have-flat': ['need-flat'], 'need-flat': ['have-flat'], 'find-together': ['find-together'] };

router.get('/', async (req, res) => {
  const me = await User.findById(req.userId);
  if (!me?.profileComplete) return res.status(400).json({ message: 'Complete your profile first' });
  const seen = await Swipe.find({ from: me._id }).distinct('to');
  const hide = await blockedWith(me._id);
  const q = { _id: { $nin: [...seen, ...hide, me._id] }, profileComplete: true, hidden: { $ne: true },
              blocked: { $ne: true }, emailVerified: { $ne: false },
              preferredGender: { $in: ['any', me.gender] },
              lookingFor: { $in: fits[me.lookingFor] || [me.lookingFor] } };
  if (me.preferredGender !== 'any') q.gender = me.preferredGender;

  const str = (k) => (typeof req.query[k] === 'string' ? req.query[k].trim() : '');
  // Step 1 is always your own city. Other cities only when the person asks for them (scope=other).
  const scope = str('scope') === 'other' ? 'other' : 'local';
  if (str('city')) q.city = new RegExp('^' + escape(str('city')) + '$', 'i');
  else q.city = scope === 'local' ? cityRegex(me.city) : { $not: cityRegex(me.city) };
  if (str('area')) q.area = new RegExp(escape(str('area')), 'i');
  for (const k of ['food', 'smoking', 'drinking', 'sleep', 'cleanliness', 'pets'])
    if (str(k)) q[k] = str(k);
  if (Number(str('maxBudget')) > 0) q.budgetMin = { $lte: Number(str('maxBudget')) };

  const here = Number.isFinite(me.lat) && Number.isFinite(me.lng) ? { lat: me.lat, lng: me.lng } : null;
  const maxKm = here ? Number(str('maxKm')) : 0;
  if (maxKm > 0) { // cheap box first so the database does the narrowing, exact distance below
    const dLat = maxKm / 111, dLng = maxKm / (111 * Math.max(0.1, Math.cos(here.lat * Math.PI / 180)));
    q.lat = { $gte: here.lat - dLat, $lte: here.lat + dLat };
    q.lng = { $gte: here.lng - dLng, $lte: here.lng + dLng };
  }

  const users = await User.find(q).select(PUBLIC).limit(200).lean();
  const rows = users.map(({ lat, lng, ...u }) => {
    // exact coordinates never leave the server, only a rounded distance does
    const d = here && Number.isFinite(lat) && Number.isFinite(lng) ? km(here, { lat, lng }) : null;
    if (maxKm > 0 && (d === null || d > maxKm)) return null;
    return { d, user: { ...u, ...compatibility(me, u), distanceKm: d === null ? null : Math.round(d) } };
  }).filter(Boolean);

  // Local: highest compatibility first, closer people win ties.
  // Other cities: highest compatibility first, with up to 15 points of advantage for nearer cities.
  const nearest = str('sort') === 'nearest';
  const near = (r) => r.d ?? Infinity;
  const rank = (r) => r.user.score - (scope === 'other' ? (r.d === null ? 15 : Math.min(r.d, 1500) / 100) : 0);
  rows.sort((a, b) => (!!a.user.isDemo - !!b.user.isDemo)
    || (nearest ? (near(a) - near(b)) || (b.user.score - a.user.score) : (rank(b) - rank(a)) || (near(a) - near(b))));
  res.json(rows.slice(0, 50).map((r) => r.user));
});

router.post('/swipe', async (req, res) => {
  const { to, action } = req.body;
  if (typeof to !== 'string' || !isValidObjectId(to) || to === req.userId || !['like', 'pass'].includes(action))
    return res.status(400).json({ message: 'Invalid swipe' });
  if (!(await User.exists({ _id: to, profileComplete: true, blocked: { $ne: true } })) || (await blockedWith(req.userId)).includes(to))
    return res.status(404).json({ message: 'User not found' });
  await Swipe.updateOne({ from: req.userId, to }, { action }, { upsert: true });
  if (action === 'like' && await Swipe.exists({ from: to, to: req.userId, action: 'like' })) {
    const ids = [req.userId, to].sort();
    const match = await Match.findOneAndUpdate({ key: ids.join('_') },
      { $setOnInsert: { users: ids } }, { upsert: true, new: true });
    return res.json({ matched: true, matchId: match._id });
  }
  res.json({ matched: false });
});

module.exports = router;

const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const Block = require('../models/Block');
const Report = require('../models/Report');
const Match = require('../models/Match');
const Message = require('../models/Message');
const { CATEGORIES } = require('../utils/reportCategories');

const limit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, keyGenerator: (req) => String(req.userId),
  message: { message: 'Too many reports or blocks in a short time, try again later' } });
const goodId = (v, me) => typeof v === 'string' && isValidObjectId(v) && v !== String(me);

async function block(me, other) {
  await Block.updateOne({ blocker: me, blocked: other }, { blocker: me, blocked: other }, { upsert: true });
}

router.get('/categories', (req, res) => res.json(CATEGORIES.map(({ id, label }) => ({ id, label }))));

router.get('/blocks', async (req, res) => {
  const rows = await Block.find({ blocker: req.userId }).sort('-createdAt').lean();
  const people = await User.find({ _id: { $in: rows.map((b) => b.blocked) } }).select('name photo city').lean();
  res.json(rows.map((b) => people.find((p) => String(p._id) === String(b.blocked))).filter(Boolean));
});

router.post('/block', limit, async (req, res) => {
  const { userId } = req.body || {};
  if (!goodId(userId, req.userId) || !(await User.exists({ _id: userId })))
    return res.status(404).json({ message: 'Person not found' });
  await block(req.userId, userId);
  res.json({ ok: true });
});

router.delete('/block/:userId', async (req, res) => {
  if (!goodId(req.params.userId, req.userId)) return res.status(404).json({ message: 'Person not found' });
  await Block.deleteOne({ blocker: req.userId, blocked: req.params.userId });
  res.json({ ok: true });
});

router.post('/report', limit, async (req, res) => {
  const { userId, category, details = '', matchId, alsoBlock } = req.body || {};
  if (!goodId(userId, req.userId) || !(await User.exists({ _id: userId })))
    return res.status(404).json({ message: 'Person not found' });
  if (!CATEGORIES.some((c) => c.id === category)) return res.status(400).json({ message: 'Choose what happened' });
  if (typeof details !== 'string' || details.length > 1000) return res.status(400).json({ message: 'Details can be up to 1000 characters' });
  if (category === 'other' && !details.trim()) return res.status(400).json({ message: 'Please describe what happened' });
  if (await Report.exists({ reporter: req.userId, reported: userId, category, status: 'open' }))
    return res.status(400).json({ message: 'You already reported this person for this reason. Our team will look into it.' });

  // If the report comes from a chat, attach the last 15 messages so the admin can see what happened
  let evidence = [];
  if (typeof matchId === 'string' && isValidObjectId(matchId)) {
    const match = await Match.findOne({ _id: matchId, users: { $all: [req.userId, userId] } });
    if (match) {
      const msgs = await Message.find({ match: match._id }).sort('-createdAt').limit(15).lean();
      evidence = msgs.reverse().map((m) => ({ from: String(m.sender) === req.userId ? 'reporter' : 'reported',
        type: m.type, text: m.type === 'text' ? m.text : undefined, image: m.type === 'image' ? m.image : undefined, at: m.createdAt }));
    }
  }
  await Report.create({ reporter: req.userId, reported: userId, category, details: details.trim(), evidence });
  if (alsoBlock !== false) await block(req.userId, userId);
  res.status(201).json({ ok: true, blocked: alsoBlock !== false });
});

module.exports = router;

const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const Match = require('../models/Match');
const Message = require('../models/Message');
const Swipe = require('../models/Swipe');
const { sendMessage } = require('../socket');
const { validCoords } = require('../utils/geo');
const toDTO = require('../utils/messageDto');

router.get('/', async (req, res) => {
  const matches = await Match.find({ users: req.userId })
    .populate('users', 'name photo city area occupation age lookingFor').sort('-createdAt').lean();
  res.json(matches.map((m) => ({ _id: m._id,
    person: m.users.find((u) => String(u._id) !== req.userId) })).filter((m) => m.person));
});

router.use('/:id', async (req, res, next) => {
  req.match = isValidObjectId(req.params.id)
    && await Match.findOne({ _id: req.params.id, users: req.userId });
  if (!req.match) return res.status(404).json({ message: 'Match not found' });
  next();
});

router.get('/:id/messages', async (req, res) => {
  const msgs = await Message.find({ match: req.match._id }).sort('-createdAt').limit(300).lean();
  res.json(msgs.reverse().map((m) => toDTO(m, req.userId)));
});

router.post('/:id/messages', async (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 2000) return res.status(400).json({ message: 'Message must be 1-2000 characters' });
  const m = await Message.create({ match: req.match._id, sender: req.userId, text });
  const dto = toDTO(m, req.userId);
  sendMessage(req.match, req.userId, dto);
  res.status(201).json(dto);
});

// One-time pin (liveMinutes 0) or live sharing for 15 min / 1 h / 8 h
router.post('/:id/location', async (req, res) => {
  const { lat, lng, liveMinutes = 0 } = req.body || {};
  if (!validCoords(lat, lng)) return res.status(400).json({ message: 'Could not read your location' });
  if (![0, 15, 60, 480].includes(liveMinutes)) return res.status(400).json({ message: 'Invalid sharing time' });
  const now = new Date();
  const m = await Message.create({ match: req.match._id, sender: req.userId, type: 'location',
    location: { lat, lng, live: liveMinutes > 0, updatedAt: now,
      expiresAt: liveMinutes ? new Date(now.getTime() + liveMinutes * 60000) : undefined } });
  const dto = toDTO(m, req.userId);
  sendMessage(req.match, req.userId, dto);
  res.status(201).json(dto);
});

router.delete('/:id', async (req, res) => {
  const other = req.match.users.find((u) => String(u) !== req.userId);
  await Message.deleteMany({ match: req.match._id });
  await Swipe.updateOne({ from: req.userId, to: other }, { action: 'pass' });
  await req.match.deleteOne();
  res.json({ ok: true });
});

module.exports = router;

const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const Match = require('../models/Match');
const User = require('../models/User');
const Message = require('../models/Message');
const Swipe = require('../models/Swipe');
const ChatImage = require('../models/ChatImage');
const rateLimit = require('express-rate-limit');
const { blockedWith } = require('../utils/blocks');
const { sendMessage } = require('../socket');
const { validCoords } = require('../utils/geo');
const toDTO = require('../utils/messageDto');

router.get('/', async (req, res) => {
  const matches = await Match.find({ users: req.userId })
    .populate('users', 'name photo city area occupation age lookingFor blocked').sort('-createdAt').lean();
  const hidden = await blockedWith(req.userId);
  res.json(matches.map((m) => ({ _id: m._id,
    person: m.users.find((u) => String(u._id) !== req.userId) }))
    .filter((m) => m.person && !m.person.blocked && !hidden.includes(String(m.person._id)))
    .map((m) => ({ ...m, person: { ...m.person, blocked: undefined } })));
});

router.use('/:id', async (req, res, next) => {
  req.match = isValidObjectId(req.params.id)
    && await Match.findOne({ _id: req.params.id, users: req.userId });
  if (!req.match) return res.status(404).json({ message: 'Match not found' });
  // a chat with someone you blocked (or who blocked you), or whom the admin blocked, is closed
  const other = req.match.users.find((u) => String(u) !== req.userId);
  if ((await blockedWith(req.userId)).includes(String(other)) || await User.exists({ _id: other, blocked: true }))
    return res.status(404).json({ message: 'Match not found' });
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

const upload = rateLimit({ windowMs: 10 * 60 * 1000, limit: 30, keyGenerator: (req) => String(req.userId),
  message: { message: 'You are sending photos too fast, wait a few minutes' } });
// Photos arrive already shrunk to a JPEG by the browser. We still check what we were sent.
router.post('/:id/images', upload, async (req, res) => {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(typeof req.body.image === 'string' ? req.body.image : '');
  const data = m && Buffer.from(m[1], 'base64');
  if (!data || data.length < 100 || data.length > 700 * 1024 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff)
    return res.status(400).json({ message: 'Send a photo (JPG or PNG) smaller than 700 KB' });
  const img = await ChatImage.create({ match: req.match._id, sender: req.userId, data });
  const msg = await Message.create({ match: req.match._id, sender: req.userId, type: 'image', image: img._id });
  const dto = toDTO(msg, req.userId);
  sendMessage(req.match, req.userId, dto);
  res.status(201).json(dto);
});

router.get('/:id/images/:imageId', async (req, res) => {
  const img = isValidObjectId(req.params.imageId) && await ChatImage.findOne({ _id: req.params.imageId, match: req.match._id });
  if (!img) return res.status(404).json({ message: 'Photo not found' });
  res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  res.send(img.data);
});

router.delete('/:id', async (req, res) => {
  const other = req.match.users.find((u) => String(u) !== req.userId);
  await Message.deleteMany({ match: req.match._id });
  await ChatImage.deleteMany({ match: req.match._id });
  await Swipe.updateOne({ from: req.userId, to: other }, { action: 'pass' });
  await req.match.deleteOne();
  res.json({ ok: true });
});

module.exports = router;

const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const Notice = require('../models/Notice');
const crypto = require('crypto');
const { sendVerifyEmail } = require('../utils/email');
const purgeUser = require('../utils/purge');
const { disconnectUser } = require('../socket');

const fields = ['name','phone','age','gender','preferredGender','occupation','bio','photo','city','area','pincode','lookingFor',
  'flatType','furnishing','budgetMin','budgetMax','smoking','drinking','food','sleep','cleanliness','guests','workMode','cooking','pets'];
const sensitive = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, keyGenerator: (req) => String(req.userId),
  message: { message: 'Too many attempts, try again in 15 minutes' } });

router.get('/me', async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  res.json(user);
});

router.put('/me', async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  for (const f of fields) if (req.body[f] !== undefined) user[f] = req.body[f];
  if (typeof user.phone === 'string') user.phone = user.phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');
  for (const k of ['lat', 'lng']) {
    if (req.body[k] === undefined) continue;
    const v = req.body[k];
    if (v === null || v === '') { user[k] = undefined; continue; }
    const n = Number(v);
    if (!['number', 'string'].includes(typeof v) || !Number.isFinite(n) || Math.abs(n) > (k === 'lat' ? 90 : 180))
      return res.status(400).json({ message: 'Invalid location' });
    user[k] = Math.round(n * 100) / 100;
  }
  if (!user.age || !user.city) return res.status(400).json({ message: 'Age and city are required' });
  if (!/^[1-9]\d{5}$/.test(String(user.pincode || ''))) return res.status(400).json({ message: 'Enter a valid 6-digit pincode' });
  if (user.budgetMin > user.budgetMax) return res.status(400).json({ message: 'Min budget cannot be more than max budget' });
  user.profileComplete = true;
  await user.save();
  res.json(user);
});

// Pause or resume: hidden people are not shown in Discover. Matches and chats stay.
router.patch('/settings', async (req, res) => {
  if (typeof req.body?.hidden !== 'boolean') return res.status(400).json({ message: 'Invalid setting' });
  const user = await User.findByIdAndUpdate(req.userId, { hidden: req.body.hidden }, { new: true });
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  res.json(user);
});

router.post('/password', sensitive, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string')
    return res.status(400).json({ message: 'Enter your current and new password' });
  if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });
  if (newPassword === currentPassword) return res.status(400).json({ message: 'Choose a password different from your current one' });
  const user = await User.findById(req.userId).select('+password +tokenVersion');
  if (!user || !(await bcrypt.compare(currentPassword, user.password)))
    return res.status(400).json({ message: 'Your current password is wrong' });
  user.password = await bcrypt.hash(newPassword, 10);
  user.tokenVersion = (user.tokenVersion || 0) + 1; // logs out every other device
  await user.save();
  disconnectUser(user._id);
  res.json({ token: jwt.sign({ id: user._id, v: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: '7d' }) });
});

router.delete('/me', sensitive, async (req, res) => {
  const { password } = req.body || {};
  const user = await User.findById(req.userId).select('+password');
  if (!user || typeof password !== 'string' || !(await bcrypt.compare(password, user.password)))
    return res.status(400).json({ message: 'Wrong password' });
  await purgeUser(user._id);
  res.json({ ok: true });
});

const resendLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 3, keyGenerator: (req) => String(req.userId),
  message: { message: 'Too many emails requested, try again in 15 minutes' } });
router.post('/resend-verification', resendLimit, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ message: 'Please log in again' });
  if (user.emailVerified) return res.json({ message: 'Your email is already confirmed' });
  const token = crypto.randomBytes(32).toString('hex');
  user.verifyTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  user.verifyTokenExpires = new Date(Date.now() + 24 * 3600 * 1000);
  await user.save();
  try { await sendVerifyEmail(user.email, user.name, token); }
  catch (e) { console.error('Verification email failed:', e.message); return res.status(502).json({ message: 'Could not send the email right now. Try again in a few minutes.' }); }
  res.json({ message: `We sent a new link to ${user.email}` });
});

// Messages from the FlatMatch admin, to you or to everyone
router.get('/inbox', async (req, res) => {
  const me = await User.findById(req.userId);
  if (!me) return res.status(401).json({ message: 'Please log in again' });
  const rows = await Notice.find({ $or: [{ to: me._id }, { to: null, createdAt: { $gte: me.createdAt } }] }).sort('-createdAt').limit(50).lean();
  const seen = me.inboxSeenAt ? new Date(me.inboxSeenAt) : new Date(me.createdAt);
  res.json({ unread: rows.filter((n) => new Date(n.createdAt) > seen).length,
    notices: rows.map((n) => ({ _id: n._id, subject: n.subject, text: n.text, createdAt: n.createdAt, unread: new Date(n.createdAt) > seen })) });
});
router.post('/inbox/seen', async (req, res) => {
  await User.updateOne({ _id: req.userId }, { inboxSeenAt: new Date() });
  res.json({ ok: true });
});

module.exports = router;

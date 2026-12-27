const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { sendResetEmail, sendVerifyEmail } = require('../utils/email');
const { disconnectUser } = require('../socket');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const sign = (u) => jwt.sign({ id: u._id, v: u.tokenVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  if (![name, email, password].every((v) => typeof v === 'string' && v.trim()))
    return res.status(400).json({ message: 'Name, email and password are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const clean = email.toLowerCase().trim();
  if (await User.exists({ email: clean })) return res.status(400).json({ message: 'Email already registered' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return res.status(400).json({ message: 'Enter a valid email address' });
  const token = crypto.randomBytes(32).toString('hex');
  const user = await User.create({ name, email: clean, password: await bcrypt.hash(password, 10),
    verifyTokenHash: sha(token), verifyTokenExpires: new Date(Date.now() + 24 * 3600 * 1000) });
  sendVerifyEmail(user.email, user.name, token).catch((e) => console.error('Verification email failed:', e.message));
  res.status(201).json({ token: sign(user) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string')
    return res.status(400).json({ message: 'Email and password are required' });
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password +tokenVersion');
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: 'Wrong email or password' });
  if (user.blocked) return res.status(403).json({ message: 'This account has been blocked by FlatMatch. Contact support if you think this is a mistake.' });
  res.json({ token: sign(user) });
});

const forgotLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { message: 'Too many reset requests, try again in 15 minutes' } });

router.post('/forgot-password', forgotLimit, (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || !email.trim()) return res.status(400).json({ message: 'Enter your email' });
  // Same answer, same speed, whether or not the email exists, so nobody can check who has an account
  res.json({ message: 'If that email has an account, a reset link is on its way.' });
  (async () => {
    const token = crypto.randomBytes(32).toString('hex');
    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase().trim(), isDemo: { $ne: true } },
      { resetTokenHash: sha(token), resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) });
    if (!user) return;
    await sendResetEmail(user.email, token);
  })().catch((e) => console.error('Reset email failed:', e.message));
});

router.post('/reset-password', async (req, res) => {
  const { token, password } = req.body;
  if (typeof password !== 'string' || password.length < 6)
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  // Matching and clearing the token in one operation makes the link single use
  const user = typeof token === 'string' && token && await User.findOneAndUpdate(
    { resetTokenHash: sha(token), resetTokenExpires: { $gt: new Date() } },
    { $set: { password: await bcrypt.hash(password, 10) },
      $unset: { resetTokenHash: 1, resetTokenExpires: 1 }, $inc: { tokenVersion: 1 } });
  if (!user) return res.status(400).json({ message: 'This link has expired or was already used. Ask for a new one.' });
  disconnectUser(user._id);
  res.json({ message: 'Password changed' });
});

// Public on purpose: the link must work from any phone or browser, even one that isn't logged in
router.post('/verify-email', async (req, res) => {
  const { token } = req.body || {};
  const user = typeof token === 'string' && token && await User.findOneAndUpdate(
    { verifyTokenHash: sha(token), verifyTokenExpires: { $gt: new Date() } },
    { $set: { emailVerified: true }, $unset: { verifyTokenHash: 1, verifyTokenExpires: 1 } });
  if (!user) return res.status(400).json({ message: 'This link has expired or was already used. Log in and ask for a new one.' });
  res.json({ message: 'Email confirmed' });
});

module.exports = router;

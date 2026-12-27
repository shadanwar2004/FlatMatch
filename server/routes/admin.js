const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { isValidObjectId } = require('mongoose');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Report = require('../models/Report');
const Notice = require('../models/Notice');
const ChatImage = require('../models/ChatImage');
const purgeUser = require('../utils/purge');
const { disconnectUser } = require('../socket');
const { CATEGORIES, SEVERE, FREQUENT_REPORTS } = require('../utils/reportCategories');
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true,
  message: { message: 'Too many attempts, try again in 15 minutes' } }), async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ message: 'Enter email and password' });
  const admin = await Admin.findOne({ email: email.toLowerCase().trim() });
  if (!admin || !(await bcrypt.compare(password, admin.password))) return res.status(401).json({ message: 'Wrong email or password' });
  res.json({ token: jwt.sign({ id: admin._id, admin: true }, process.env.JWT_SECRET, { expiresIn: '12h' }), email: admin.email });
});

router.use(async (req, res, next) => {
  try {
    const p = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), process.env.JWT_SECRET);
    if (p.admin && await Admin.exists({ _id: p.id })) return next();
  } catch { /* falls through */ }
  res.status(401).json({ message: 'Admin login required' });
});

const label = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));
const LIST = 'name email phone gender age city area pincode lookingFor blocked blockedReason emailVerified isDemo profileComplete createdAt';

// Number of different people who have an open report against each person
async function reportCounts(ids) {
  const rows = await Report.find({ reported: { $in: ids }, status: 'open' }).select('reported reporter category').lean();
  const out = {};
  for (const r of rows) {
    const o = out[r.reported] ||= { reporters: new Set(), severe: false };
    o.reporters.add(String(r.reporter));
    if (SEVERE.includes(r.category)) o.severe = true;
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { count: v.reporters.size, severe: v.severe }]));
}

router.get('/stats', async (req, res) => {
  const [users, blocked, unverified, open] = await Promise.all([
    User.countDocuments({ isDemo: { $ne: true } }), User.countDocuments({ blocked: true }),
    User.countDocuments({ emailVerified: false }), Report.find({ status: 'open' }).select('reported reporter category').lean()]);
  const per = {};
  for (const r of open) (per[r.reported] ||= { who: new Set(), severe: false }).who.add(String(r.reporter)), per[r.reported].severe ||= SEVERE.includes(r.category);
  const vals = Object.values(per);
  res.json({ users, blocked, unverified, openReports: open.length,
    frequent: vals.filter((v) => v.who.size >= FREQUENT_REPORTS).length, serious: vals.filter((v) => v.severe).length });
});

router.get('/users', async (req, res) => {
  const s = (k) => (typeof req.query[k] === 'string' ? req.query[k].trim() : '');
  const q = {};
  if (s('search')) { const r = new RegExp(escape(s('search')), 'i'); q.$or = [{ name: r }, { email: r }, { phone: r }]; }
  if (s('city')) q.city = new RegExp('^' + escape(s('city')) + '$', 'i');
  if (['male', 'female', 'other'].includes(s('gender'))) q.gender = s('gender');
  if (s('status') === 'blocked') q.blocked = true;
  if (s('status') === 'active') { q.blocked = { $ne: true }; q.emailVerified = { $ne: false }; }
  if (s('status') === 'unverified') q.emailVerified = false;
  const page = Math.max(1, Number(s('page')) || 1), size = 50;
  const [total, rows, all] = await Promise.all([
    User.countDocuments(q),
    User.find(q).select(LIST).sort({ city: 1, name: 1 }).skip((page - 1) * size).limit(size).lean(),
    User.find({}).select('city').lean()]);
  const counts = await reportCounts(rows.map((u) => u._id));
  const cities = {};
  for (const u of all) { const c = (u.city || '').trim() || '(no city yet)'; cities[c] = (cities[c] || 0) + 1; }
  res.json({ total, page, pages: Math.ceil(total / size) || 1,
    cities: Object.entries(cities).map(([city, count]) => ({ city, count })).sort((a, b) => b.count - a.count),
    users: rows.map((u) => ({ ...u, reports: counts[u._id]?.count || 0, severe: !!counts[u._id]?.severe })) });
});

const loadUser = async (req, res, next) => {
  req.target = isValidObjectId(req.params.id) && await User.findById(req.params.id);
  if (!req.target) return res.status(404).json({ message: 'User not found' });
  next();
};

router.get('/users/:id', loadUser, async (req, res) => {
  res.json(req.target);
});

const EDITABLE = ['name', 'phone', 'age', 'gender', 'preferredGender', 'occupation', 'bio', 'photo', 'city', 'area', 'pincode',
  'lookingFor', 'flatType', 'furnishing', 'budgetMin', 'budgetMax', 'smoking', 'drinking', 'food', 'sleep', 'cleanliness',
  'guests', 'workMode', 'cooking', 'pets', 'hidden', 'emailVerified'];
router.put('/users/:id', loadUser, async (req, res) => {
  const u = req.target;
  for (const f of EDITABLE) if (req.body[f] !== undefined) u[f] = req.body[f] === '' && ['age', 'pincode'].includes(f) ? undefined : req.body[f];
  if (typeof u.phone === 'string') u.phone = u.phone.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '');
  if (u.budgetMin > u.budgetMax) return res.status(400).json({ message: 'Min budget cannot be more than max budget' });
  await u.save();
  res.json(u);
});

router.post('/users/:id/block', loadUser, async (req, res) => {
  const { blocked, reason = '' } = req.body || {};
  if (typeof blocked !== 'boolean' || typeof reason !== 'string') return res.status(400).json({ message: 'Invalid request' });
  const u = await User.findOne({ _id: req.target._id }).select('+tokenVersion');
  u.blocked = blocked; u.blockedReason = blocked ? reason.slice(0, 300) : '';
  if (blocked) u.tokenVersion = (u.tokenVersion || 0) + 1; // logs them out everywhere
  await u.save();
  if (blocked) disconnectUser(u._id);
  res.json({ ok: true, blocked: u.blocked });
});

router.delete('/users/:id', loadUser, async (req, res) => {
  await purgeUser(req.target._id);
  res.json({ ok: true });
});

// ---- reports
router.get('/reports', async (req, res) => {
  const s = (k) => (typeof req.query[k] === 'string' ? req.query[k].trim() : '');
  const q = {};
  if (s('resolved') !== 'true') q.status = 'open';
  const rows = await Report.find(q).sort('-createdAt').limit(2000).lean();
  const ids = [...new Set(rows.flatMap((r) => [String(r.reported), String(r.reporter)]))];
  const people = await User.find({ _id: { $in: ids } }).select('name email phone city blocked').lean();
  const byId = Object.fromEntries(people.map((p) => [String(p._id), p]));
  const groups = {};
  for (const r of rows) {
    const g = groups[r.reported] ||= { user: byId[r.reported], reporters: new Set(), reports: [] };
    if (!g.user) continue;
    g.reporters.add(String(r.reporter));
    g.reports.push({ _id: r._id, category: r.category, categoryLabel: label[r.category], details: r.details, status: r.status,
      createdAt: r.createdAt, reporter: byId[r.reporter] || null, evidence: r.evidence || [] });
  }
  const section = s('section'), cat = s('category');
  let list = Object.values(groups).filter((g) => g.user).map((g) => ({
    user: g.user, total: g.reporters.size, severe: g.reports.some((r) => SEVERE.includes(r.category)),
    lastAt: g.reports[0].createdAt,
    reports: [...g.reports].sort((a, b) => (SEVERE.includes(b.category) - SEVERE.includes(a.category))) })); // serious ones first, newest first within
  if (section === 'frequent') list = list.filter((g) => g.total >= FREQUENT_REPORTS);
  if (section === 'serious') list = list.filter((g) => g.severe);
  if (cat) list = list.map((g) => ({ ...g, reports: g.reports.filter((r) => r.category === cat) })).filter((g) => g.reports.length);
  list.sort((a, b) => (b.severe - a.severe) || (b.total - a.total) || (new Date(b.lastAt) - new Date(a.lastAt)));
  res.json({ threshold: FREQUENT_REPORTS, categories: CATEGORIES.map(({ id, label, severe }) => ({ id, label, severe })), groups: list });
});

router.post('/reports/user/:id/resolve', loadUser, async (req, res) => {
  await Report.updateMany({ reported: req.target._id, status: 'open' }, { status: 'resolved' });
  res.json({ ok: true });
});
router.post('/reports/:id/resolve', async (req, res) => {
  if (!isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Report not found' });
  await Report.updateOne({ _id: req.params.id }, { status: 'resolved' });
  res.json({ ok: true });
});

router.get('/images/:id', async (req, res) => {
  const img = isValidObjectId(req.params.id) && await ChatImage.findById(req.params.id);
  if (!img) return res.status(404).json({ message: 'Photo not found' });
  res.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  res.send(img.data);
});

// ---- messages from the admin
router.post('/notices', async (req, res) => {
  const { to, subject = '', text, about = '' } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) return res.status(400).json({ message: 'Write a message of up to 2000 characters' });
  if (typeof subject !== 'string' || subject.length > 100) return res.status(400).json({ message: 'Subject can be up to 100 characters' });
  if (to !== 'all' && !(isValidObjectId(to) && await User.exists({ _id: to }))) return res.status(404).json({ message: 'User not found' });
  const n = await Notice.create({ to: to === 'all' ? null : to, subject: subject.trim(), text: text.trim(), about: String(about).slice(0, 30) });
  res.status(201).json({ ok: true, _id: n._id });
});
router.get('/notices', async (req, res) => {
  const rows = await Notice.find({}).sort('-createdAt').limit(50).lean();
  const people = await User.find({ _id: { $in: rows.map((n) => n.to).filter(Boolean) } }).select('name email').lean();
  res.json(rows.map((n) => ({ _id: n._id, subject: n.subject, text: n.text, createdAt: n.createdAt,
    to: n.to ? people.find((p) => String(p._id) === String(n.to)) || { name: '(deleted user)' } : null })));
});

module.exports = router;

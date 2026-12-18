require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const auth = require('./middleware/auth');

if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env first.');
  process.exit(1);
}

const app = express();
app.set('trust proxy', 1); // behind Render's proxy
app.use(cors());
app.use(express.json());
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, skipSuccessfulRequests: true, message: { message: 'Too many attempts, try again in 15 minutes' } }), require('./routes/auth'));
app.use('/api/profile', auth, require('./routes/profile'));
app.use('/api/discover', auth, require('./routes/discover'));
app.use('/api/matches', auth, require('./routes/matches'));
app.use('/api/places', auth, rateLimit({ windowMs: 60 * 1000, limit: 40, message: { message: 'Too many searches, wait a minute' } }), require('./routes/places'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// In production the same server also serves the built React app
const dist = path.join(__dirname, '../client/dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => (req.method === 'GET' ? res.sendFile(path.join(dist, 'index.html')) : next()));
}

app.use((err, req, res, next) => {
  if (['ValidationError', 'CastError'].includes(err.name)) return res.status(400).json({ message: err.message });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

mongoose.connect(process.env.MONGO_URI).then(async () => {
  // convert profiles saved before sleep became a clock time
  const User = require('./models/User');
  for (const [from, to] of [['early bird', '10 PM'], ['flexible', '11 PM'], ['night owl', '1 AM']])
    await User.updateMany({ sleep: from }, { $set: { sleep: to } });
  await User.updateMany({ lookingFor: { $exists: false } }, { $set: { lookingFor: 'need-flat' } });
  await require('./utils/demoProfiles')();
  const port = process.env.PORT || 5050;
  const server = require('http').createServer(app);
  require('./socket').init(server);
  server.listen(port, () => console.log(`API running on http://localhost:${port}`));
}).catch((e) => { console.error('Startup failed:', e.message); process.exit(1); });

// Deletes the test accounts made by `npm run seed` (anything @seed.test), with their chats and matches.
// Real accounts are not touched.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const purgeUser = require('./utils/purge');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const ids = await User.find({ email: /@seed\.test$/i }).distinct('_id');
  for (const id of ids) await purgeUser(id);
  console.log(`Removed ${ids.length} test accounts (@seed.test).`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });

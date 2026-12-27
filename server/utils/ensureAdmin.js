const bcrypt = require('bcryptjs');
const Admin = require('../models/Admin');

// The admin login comes from ADMIN_EMAIL and ADMIN_PASSWORD. Change them there any time and restart.
// On your laptop (not production) a default works so you can try the panel straight away.
module.exports = async function ensureAdmin() {
  const prod = process.env.NODE_ENV === 'production';
  const email = (process.env.ADMIN_EMAIL || (prod ? '' : 'admin@flatmatch.com')).toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || (prod ? '' : 'Admin@12345');
  if (!email || !password) {
    await Admin.deleteMany({});
    console.warn('ADMIN_EMAIL / ADMIN_PASSWORD are not set: the admin panel is switched off.');
    return;
  }
  if (prod && password.length < 10) {
    await Admin.deleteMany({});
    console.warn('ADMIN_PASSWORD must be at least 10 characters in production: the admin panel is switched off.');
    return;
  }
  await Admin.deleteMany({ email: { $ne: email } }); // an old admin email stops working
  const row = await Admin.findOne({ email });
  if (!row) await Admin.create({ email, password: await bcrypt.hash(password, 10) });
  else if (!(await bcrypt.compare(password, row.password))) { row.password = await bcrypt.hash(password, 10); await row.save(); }
};

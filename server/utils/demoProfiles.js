const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Swipe = require('../models/Swipe');
const Match = require('../models/Match');
const Message = require('../models/Message');

const names = [['Aarav','male'],['Priya','female'],['Rohan','male'],['Sneha','female'],['Kabir','male'],
['Ananya','female'],['Vikram','male'],['Isha','female'],['Arjun','male'],['Meera','female'],['Dev','male'],['Riya','female']];
const places = [['Bangalore','Koramangala',12.94,77.62,'560034'],['Mumbai','Powai',19.12,72.91,'400076'],['Pune','Baner',18.56,73.79,'411045'],['Delhi','Saket',28.52,77.21,'110017']];
const situations = ['have-flat', 'need-flat', 'find-together'];
const pick = (path, i) => { const v = User.schema.path(path).enumValues; return v[i % v.length]; };

async function removeDemos() {
  const ids = await User.find({ isDemo: true }).distinct('_id');
  if (!ids.length) return false;
  const matches = await Match.find({ users: { $in: ids } }).distinct('_id');
  await Message.deleteMany({ match: { $in: matches } });
  await Match.deleteMany({ _id: { $in: matches } });
  await Swipe.deleteMany({ $or: [{ from: { $in: ids } }, { to: { $in: ids } }] });
  await User.deleteMany({ _id: { $in: ids } });
  return true;
}

// DEMO_PROFILES=true  -> create them once. DEMO_PROFILES=false -> remove them. Unset -> do nothing.
module.exports = async function syncDemoProfiles() {
  const flag = process.env.DEMO_PROFILES;
  if (flag === 'true') {
    if (await User.exists({ isDemo: true, pincode: { $exists: true } })) return;
    await removeDemos(); // old demos from before location existed get rebuilt
    // random password that is never stored or shown: nobody can log in as a demo profile
    const password = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    await User.insertMany(names.map(([name, gender], i) => {
      const [city, area, lat, lng, pincode] = places[i % 4];
      return { name, gender, city, area, pincode, lat, lng, password, isDemo: true, profileComplete: true,
        lookingFor: situations[i % 3],
        email: `${name.toLowerCase()}@demo.invalid`, age: 21 + (i % 9), occupation: 'Demo profile',
        bio: 'This is a sample profile to show how FlatMatch works. Not a real person.',
        budgetMin: 7000 + (i % 5) * 2000, budgetMax: 16000 + (i % 5) * 3000,
        smoking: pick('smoking', i), drinking: pick('drinking', i + 1), food: pick('food', i),
        sleep: pick('sleep', i + 2), cleanliness: pick('cleanliness', i), guests: pick('guests', i + 1),
        workMode: pick('workMode', i), cooking: pick('cooking', i + 2), pets: pick('pets', i) };
    }));
    console.log('Demo profiles created');
  } else if (flag === 'false') {
    if (await removeDemos()) console.log('Demo profiles removed');
  }
};

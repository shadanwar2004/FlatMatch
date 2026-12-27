const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Swipe = require('../models/Swipe');
const Match = require('../models/Match');
const Message = require('../models/Message');

// 10 clearly labelled sample profiles: 2 in each of 5 cities, one with a flat and one looking for a flat
// [name, gender, age, city, area, lat, lng, pincode, lookingFor, occupation, food, smoking, drinking, sleep, cleanliness, guests, workMode, cooking, pets, budgetMin, budgetMax]
const demos = [
  ['Arnab', 'male', 27, 'Kolkata', 'Salt Lake', 22.58, 88.41, '700091', 'have-flat', 'Software engineer', 'non-veg', 'never', 'occasionally', '11 PM', 'moderate', 'sometimes', 'hybrid', 'sometimes', 'no pets, fine with pets', 9000, 15000],
  ['Moumita', 'female', 25, 'Kolkata', 'Park Street', 22.55, 88.35, '700016', 'need-flat', 'Content writer', 'eggetarian', 'never', 'never', '12 AM', 'very clean', 'rarely', 'wfh', 'daily', 'have pets', 7000, 12000],
  ['Sai', 'male', 26, 'Hyderabad', 'Madhapur', 17.45, 78.39, '500081', 'need-flat', 'Data analyst', 'non-veg', 'occasionally', 'occasionally', '1 AM', 'moderate', 'sometimes', 'hybrid', 'sometimes', 'no pets, fine with pets', 8000, 14000],
  ['Lakshmi', 'female', 28, 'Hyderabad', 'Gachibowli', 17.44, 78.35, '500032', 'have-flat', 'Product designer', 'veg', 'never', 'never', '11 PM', 'very clean', 'rarely', 'wfh', 'daily', 'no pets, not ok with pets', 10000, 16000],
  ['Aarav', 'male', 24, 'Bangalore', 'Koramangala', 12.94, 77.62, '560034', 'have-flat', 'Startup founder', 'veg', 'never', 'occasionally', '1 AM', 'moderate', 'often', 'wfh', 'sometimes', 'have pets', 12000, 20000],
  ['Divya', 'female', 26, 'Bangalore', 'HSR Layout', 12.91, 77.64, '560102', 'need-flat', 'HR executive', 'veg', 'never', 'never', '10 PM', 'very clean', 'rarely', 'office', 'daily', 'no pets, fine with pets', 9000, 15000],
  ['Rohan', 'male', 29, 'Delhi', 'Saket', 28.52, 77.21, '110017', 'need-flat', 'Marketing manager', 'non-veg', 'occasionally', 'regularly', '12 AM', 'relaxed', 'often', 'office', 'never', 'no pets, fine with pets', 12000, 20000],
  ['Ishita', 'female', 25, 'Delhi', 'Lajpat Nagar', 28.57, 77.24, '110024', 'have-flat', 'CA student', 'jain', 'never', 'never', '10 PM', 'very clean', 'rarely', 'student', 'daily', 'no pets, not ok with pets', 8000, 13000],
  ['Kabir', 'male', 27, 'Mumbai', 'Powai', 19.12, 72.91, '400076', 'have-flat', 'Film editor', 'non-veg', 'regularly', 'occasionally', '2 AM or later', 'relaxed', 'sometimes', 'wfh', 'never', 'have pets', 15000, 25000],
  ['Sneha', 'female', 24, 'Mumbai', 'Andheri West', 19.14, 72.83, '400058', 'need-flat', 'Fashion intern', 'eggetarian', 'never', 'occasionally', '1 AM', 'moderate', 'sometimes', 'office', 'sometimes', 'no pets, fine with pets', 12000, 20000],
];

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
    if (await User.exists({ isDemo: true, email: 'arnab@demo.invalid' })) return;
    await removeDemos(); // an older set of demos gets rebuilt
    // random password that is never stored or shown: nobody can log in as a demo profile
    const password = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    await User.insertMany(demos.map(([name, gender, age, city, area, lat, lng, pincode, lookingFor, occupation, food, smoking, drinking,
      sleep, cleanliness, guests, workMode, cooking, pets, budgetMin, budgetMax]) => ({
      name, gender, age, city, area, lat, lng, pincode, lookingFor, occupation, food, smoking, drinking, sleep, cleanliness, guests,
      workMode, cooking, pets, budgetMin, budgetMax, password, isDemo: true, emailVerified: true, profileComplete: true,
      email: `${name.toLowerCase()}@demo.invalid`,
      bio: 'This is a sample profile to show how FlatMatch works. Not a real person.' })));
    console.log('Demo profiles created');
  } else if (flag === 'false') {
    if (await removeDemos()) console.log('Demo profiles removed');
  }
};

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Swipe = require('./models/Swipe');
const Match = require('./models/Match');
const Message = require('./models/Message');

const names = [['Aarav','male'],['Priya','female'],['Rohan','male'],['Sneha','female'],['Kabir','male'],
['Ananya','female'],['Vikram','male'],['Isha','female'],['Arjun','male'],['Meera','female'],
['Dev','male'],['Riya','female'],['Kunal','male'],['Tara','female'],['Sahil','male'],
['Neha','female'],['Aditya','male'],['Pooja','female'],['Yash','male'],['Zoya','female']];
const cities = [
  ['Bangalore', [['Koramangala', 12.94, 77.62, '560034'], ['HSR Layout', 12.91, 77.64, '560102'], ['Indiranagar', 12.98, 77.64, '560038']]],
  ['Mumbai', [['Andheri', 19.11, 72.87, '400053'], ['Powai', 19.12, 72.91, '400076'], ['Bandra', 19.06, 72.83, '400050']]],
  ['Pune', [['Baner', 18.56, 73.79, '411045'], ['Hinjewadi', 18.59, 73.74, '411057'], ['Kothrud', 18.51, 73.81, '411038']]],
  ['Delhi', [['Saket', 28.52, 77.21, '110017'], ['Dwarka', 28.59, 77.05, '110075'], ['Hauz Khas', 28.55, 77.20, '110016']]]];
const jobs = ['Software Engineer','Designer','Student','Data Analyst','Marketing','CA'];
const situations = ['have-flat', 'need-flat', 'find-together'];
const pick = (path, i) => { const v = User.schema.path(path).enumValues; return v[i % v.length]; };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  // Only touches the sample accounts, never accounts you created yourself
  const old = await User.find({ email: /@seed\.test$/ }).distinct('_id');
  const oldMatches = await Match.find({ users: { $in: old } }).distinct('_id');
  await Message.deleteMany({ match: { $in: oldMatches } });
  await Match.deleteMany({ _id: { $in: oldMatches } });
  await Swipe.deleteMany({ $or: [{ from: { $in: old } }, { to: { $in: old } }] });
  await User.deleteMany({ _id: { $in: old } });
  await Promise.all([User.init(), Swipe.init(), Match.init()]);

  const password = await bcrypt.hash('123456', 10);
  const base = { password, emailVerified: true, profileComplete: true, preferredGender: 'any' };
  const demo = await User.create({ ...base, name: 'Demo User', email: 'demo@seed.test', age: 24,
    gender: 'male', city: 'Bangalore', area: 'Koramangala', pincode: '560034', lat: 12.94, lng: 77.62, lookingFor: 'need-flat',
    occupation: 'Developer', bio: 'Looking for a chill flatmate.', budgetMin: 10000, budgetMax: 20000 });
  const users = await User.insertMany(names.map(([name, gender], i) => {
    const [city, areas] = cities[i < 10 ? 0 : 1 + (i % 3)];
    const [area, lat, lng, pincode] = areas[i % 3];
    // the first 10 live in Bangalore and have a flat, so Demo User (needs a flat) can match with them
    return { ...base, name, gender, city, area, pincode, lat, lng, lookingFor: i < 10 ? 'have-flat' : situations[i % 3],
      email: `${name.toLowerCase()}@seed.test`,
      age: 21 + (i % 9), occupation: jobs[i % 6], bio: `Hey, I'm ${name}! Looking for a flatmate around ${area}.`,
      budgetMin: 7000 + (i % 5) * 2000, budgetMax: 16000 + (i % 5) * 3000,
      smoking: pick('smoking', i), drinking: pick('drinking', i + 1), food: pick('food', i),
      sleep: pick('sleep', i + 2), cleanliness: pick('cleanliness', i), guests: pick('guests', i + 1),
      workMode: pick('workMode', i), cooking: pick('cooking', i + 2), pets: pick('pets', i) };
  }));
  await Swipe.insertMany(users.slice(0, 7).map((u) => ({ from: u._id, to: demo._id, action: 'like' })));
  console.log('Seeded 21 users. Log in with  demo@seed.test / 123456');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });

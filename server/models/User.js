const { Schema, model } = require('mongoose');
const opt = (values) => ({ type: String, enum: values, default: values[0] });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  isDemo: { type: Boolean, default: false },
  tokenVersion: { type: Number, default: 0, select: false }, // bumped on password reset, logs out old sessions
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
  phone: { type: String, default: '', match: [/^([6-9]\d{9})?$/, 'Enter a 10-digit mobile number'] }, // only the admin can see it
  emailVerified: { type: Boolean, default: false },
  verifyTokenHash: { type: String, select: false },
  verifyTokenExpires: { type: Date, select: false },
  blocked: { type: Boolean, default: false },       // blocked by the admin: cannot log in or be seen
  blockedReason: { type: String, default: '', maxlength: 300 },
  inboxSeenAt: { type: Date },
  profileComplete: { type: Boolean, default: false },
  age: { type: Number, min: 18, max: 100 },
  gender: opt(['male', 'female', 'other']),
  preferredGender: opt(['any', 'male', 'female', 'other']),
  occupation: { type: String, default: '', maxlength: 80 },
  bio: { type: String, default: '', maxlength: 500 },
  photo: { type: String, default: '' },
  city: { type: String, default: '', trim: true },
  area: { type: String, default: '', trim: true },
  lat: { type: Number, min: -90, max: 90 },  // rounded to ~1 km, never shown to other people
  lng: { type: Number, min: -180, max: 180 },
  pincode: { type: String, trim: true, match: [/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode'] },
  flatType: opt(['no-preference', '1bhk', '2bhk', '3bhk', '4bhk-plus']),   // optional, never part of the match score
  furnishing: opt(['no-preference', 'fully', 'semi', 'unfurnished']),     // optional, never part of the match score
  hidden: { type: Boolean, default: false },
  lookingFor: opt(['need-flat', 'have-flat', 'find-together']),
  budgetMin: { type: Number, default: 5000, min: 0 },
  budgetMax: { type: Number, default: 15000, min: 0 },
  smoking: opt(['never', 'occasionally', 'regularly']),
  drinking: opt(['never', 'occasionally', 'regularly']),
  food: opt(['veg', 'non-veg', 'eggetarian', 'vegan', 'jain']),
  sleep: opt(['9 PM', '10 PM', '11 PM', '12 AM', '1 AM', '2 AM or later']),
  cleanliness: opt(['relaxed', 'moderate', 'very clean']),
  guests: opt(['rarely', 'sometimes', 'often']),
  workMode: opt(['office', 'hybrid', 'wfh', 'student']),
  cooking: opt(['never', 'sometimes', 'daily']),
  pets: opt(['no pets, fine with pets', 'have pets', 'no pets, not ok with pets']),
}, { timestamps: true });

module.exports = model('User', userSchema);

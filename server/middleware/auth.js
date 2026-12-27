const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Returns the user id if the token is valid, the password hasn't been reset since it was issued, and the admin hasn't blocked the account
async function verifyToken(token) {
  try {
    const { id, v = 0, admin } = jwt.verify(token, process.env.JWT_SECRET);
    if (admin) return null; // admin tokens never work as user tokens
    const ok = await User.exists({ _id: id, blocked: { $ne: true }, tokenVersion: v === 0 ? { $in: [0, null] } : v });
    return ok ? id : null;
  } catch {
    return null;
  }
}

module.exports = async (req, res, next) => {
  req.userId = await verifyToken((req.headers.authorization || '').replace('Bearer ', ''));
  if (!req.userId) return res.status(401).json({ message: 'Please log in again' });
  next();
};
module.exports.verifyToken = verifyToken;

// Discover, swiping and chat need a confirmed email address, so strangers cannot sign up with someone else's email
module.exports.verified = async (req, res, next) => {
  if (await User.exists({ _id: req.userId, emailVerified: { $ne: false } })) return next();
  res.status(403).json({ code: 'EMAIL_UNVERIFIED', message: 'Please confirm your email address first' });
};

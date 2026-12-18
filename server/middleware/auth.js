const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Returns the user id if the token is valid and the password hasn't been reset since it was issued
async function verifyToken(token) {
  try {
    const { id, v = 0 } = jwt.verify(token, process.env.JWT_SECRET);
    const ok = await User.exists({ _id: id, tokenVersion: v === 0 ? { $in: [0, null] } : v });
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

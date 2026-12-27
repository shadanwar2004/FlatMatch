const Block = require('../models/Block');
// Everyone this person blocked, or who blocked them. Neither side sees the other anywhere.
exports.blockedWith = async (userId) => {
  const rows = await Block.find({ $or: [{ blocker: userId }, { blocked: userId }] }).lean();
  return [...new Set(rows.map((b) => String(String(b.blocker) === String(userId) ? b.blocked : b.blocker)))];
};

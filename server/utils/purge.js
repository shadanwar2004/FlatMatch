const User = require('../models/User');
const Swipe = require('../models/Swipe');
const Match = require('../models/Match');
const Message = require('../models/Message');
const ChatImage = require('../models/ChatImage');
const Block = require('../models/Block');
const Report = require('../models/Report');
const Notice = require('../models/Notice');
const { disconnectUser } = require('../socket');

// Removes a person and everything that points at them
module.exports = async function purgeUser(userId) {
  const matches = await Match.find({ users: userId }).distinct('_id');
  await Message.deleteMany({ match: { $in: matches } });
  await ChatImage.deleteMany({ match: { $in: matches } });
  await Match.deleteMany({ _id: { $in: matches } });
  await Swipe.deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await Block.deleteMany({ $or: [{ blocker: userId }, { blocked: userId }] });
  await Report.deleteMany({ $or: [{ reporter: userId }, { reported: userId }] });
  await Notice.deleteMany({ to: userId });
  await User.deleteOne({ _id: userId });
  disconnectUser(userId);
};

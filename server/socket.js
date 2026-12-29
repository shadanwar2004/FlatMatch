const { Server } = require('socket.io');
const { isValidObjectId } = require('mongoose');
const { verifyToken } = require('./middleware/auth');
const { validCoords } = require('./utils/geo');
const toDTO = require('./utils/messageDto');
const Match = require('./models/Match');
const Message = require('./models/Message');
let io;

exports.init = (server) => {
  const allowed = (process.env.CLIENT_URL || '').split(',').map((u) => u.trim().replace(/\/+$/, '')).filter(Boolean);
  io = new Server(server, allowed.length ? { cors: { origin: allowed } } : undefined);
  io.use(async (socket, next) => {
    socket.userId = await verifyToken(socket.handshake.auth.token);
    next(socket.userId ? undefined : new Error('unauthorized'));
  });
  io.on('connection', (socket) => {
    socket.join(socket.userId); // one room per user, covers all their open tabs
    let last = 0, lastLoc = 0;
    socket.on('typing', async (matchId) => {
      if (Date.now() - last < 800 || typeof matchId !== 'string' || !isValidObjectId(matchId)) return;
      last = Date.now();
      try {
        const match = await Match.findOne({ _id: matchId, users: socket.userId });
        const other = match?.users.find((u) => String(u) !== socket.userId);
        if (other) io.to(String(other)).emit('typing', matchId);
      } catch (e) { console.error(e); }
    });

    const own = (messageId) => ({ _id: messageId, sender: socket.userId, type: 'location', 'location.live': true, 'location.ended': { $ne: true } });
    const broadcast = async (m) => {
      const match = await Match.findById(m.match);
      if (match) exports.sendMessage(match, String(m.sender), toDTO(m, m.sender));
    };
    // Only the person who shared can move or end their own live pin, and only while it is active
    socket.on('location:update', async (p) => {
      if (Date.now() - lastLoc < 2000) return;
      lastLoc = Date.now();
      try {
        if (!p || typeof p.messageId !== 'string' || !isValidObjectId(p.messageId) || !validCoords(p.lat, p.lng)) return;
        const m = await Message.findOneAndUpdate(
          { ...own(p.messageId), 'location.expiresAt': { $gt: new Date() } },
          { $set: { 'location.lat': p.lat, 'location.lng': p.lng, 'location.updatedAt': new Date() } }, { new: true });
        if (m) await broadcast(m);
      } catch (e) { console.error(e); }
    });
    socket.on('location:stop', async (p) => {
      try {
        if (!p || typeof p.messageId !== 'string' || !isValidObjectId(p.messageId)) return;
        const m = await Message.findOneAndUpdate(own(p.messageId), { $set: { 'location.ended': true, 'location.updatedAt': new Date() } }, { new: true });
        if (m) await broadcast(m);
      } catch (e) { console.error(e); }
    });
  });
};

exports.disconnectUser = (userId) => io?.in(String(userId)).disconnectSockets(true);

exports.sendMessage = (match, senderId, msg) => {
  for (const u of match.users)
    io?.to(String(u)).emit('message', { ...msg, matchId: String(match._id), mine: String(u) === senderId });
};

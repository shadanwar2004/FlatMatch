// What the browser gets for a chat message
module.exports = (m, userId) => {
  const dto = { _id: String(m._id), type: m.type || 'text', mine: String(m.sender) === String(userId) };
  if (dto.type === 'image') return { ...dto, image: String(m.image) };
  if (dto.type !== 'location') return { ...dto, text: m.text };
  const l = m.location || {};
  return { ...dto, location: {
    lat: l.lat, lng: l.lng,
    kind: l.live ? 'live' : 'pin',
    active: !!l.live && !l.ended && !!l.expiresAt && new Date(l.expiresAt) > new Date(),
    expiresAt: l.expiresAt, updatedAt: l.updatedAt } };
};

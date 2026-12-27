const { Schema, model } = require('mongoose');
const schema = new Schema({
  match: { type: Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  data: { type: Buffer, required: true }, // always a JPEG, re-encoded by the browser (this also strips GPS data)
}, { timestamps: true });
module.exports = model('ChatImage', schema);

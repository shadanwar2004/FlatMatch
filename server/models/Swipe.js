const { Schema, model } = require('mongoose');
const schema = new Schema({
  from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, enum: ['like', 'pass'], required: true },
}, { timestamps: true });
schema.index({ from: 1, to: 1 }, { unique: true });
module.exports = model('Swipe', schema);

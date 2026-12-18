const { Schema, model } = require('mongoose');
const schema = new Schema({
  match: { type: Schema.Types.ObjectId, ref: 'Match', required: true, index: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['text', 'location'], default: 'text' },
  text: { type: String, trim: true, maxlength: 2000, required() { return this.type === 'text'; } },
  location: { lat: Number, lng: Number, live: Boolean, ended: Boolean, expiresAt: Date, updatedAt: Date },
}, { timestamps: true });
module.exports = model('Message', schema);

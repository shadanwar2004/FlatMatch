const { Schema, model } = require('mongoose');
// A message from "FlatMatch Admin". to = null means everyone.
const schema = new Schema({
  to: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  subject: { type: String, trim: true, default: '', maxlength: 100 },
  text: { type: String, required: true, trim: true, maxlength: 2000 },
  about: { type: String, default: '' }, // e.g. "report", just a label for the admin's own history
}, { timestamps: true });
module.exports = model('Notice', schema);

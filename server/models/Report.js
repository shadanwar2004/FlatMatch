const { Schema, model } = require('mongoose');
const { CATEGORIES } = require('../utils/reportCategories');
const schema = new Schema({
  reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reported: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, enum: CATEGORIES.map((c) => c.id), required: true },
  details: { type: String, trim: true, default: '', maxlength: 1000 },
  status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  // the last few chat messages at the moment of reporting, so the admin can see what happened
  evidence: [{ from: { type: String, enum: ['reporter', 'reported'] }, type: { type: String }, text: String,
    image: { type: Schema.Types.ObjectId, ref: 'ChatImage' }, at: Date, _id: false }],
}, { timestamps: true });
module.exports = model('Report', schema);

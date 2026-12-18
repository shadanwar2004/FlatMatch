const { Schema, model } = require('mongoose');
const schema = new Schema({
  key: { type: String, required: true, unique: true }, // sorted "idA_idB", prevents duplicates
  users: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });
module.exports = model('Match', schema);

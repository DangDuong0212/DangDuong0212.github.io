const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  login_name: { type: String, unique: true, required: true, trim: true },
  password: { type: String, required: true },
  first_name: { type: String, required: true },
  last_name: { type: String, required: true },
  location: { type: String, default: '' },
  description: { type: String, default: '' },
  occupation: { type: String, default: '' }
});

const commentSchema = new mongoose.Schema({
  comment: { type: String, required: true },
  date_time: { type: Date, default: Date.now },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});

const photoSchema = new mongoose.Schema({
  file_name: { type: String, required: true },
  date_time: { type: Date, default: Date.now },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  comments: [commentSchema]
});

module.exports = {
  User: mongoose.models.User || mongoose.model('User', userSchema),
  Photo: mongoose.models.Photo || mongoose.model('Photo', photoSchema)
};


const mongoose = require('mongoose');

// MongoDB adds _id automatically. These are the three fields we manage.
const videoSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    file_name: { type: String, required: true },
    date_time: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

module.exports = mongoose.model.Video || mongoose.model('Video', videoSchema);

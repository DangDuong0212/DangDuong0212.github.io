const mongoose = require('mongoose');
const dbConnect = require('./dbConnect');
const models = require('../modelData/models');
const User = require('./userModel');
const Photo = require('./photoModel');
const SchemaInfo = require('./schemaInfo');
const { hashPassword } = require('../auth');

async function dbLoad() {
  try {
    await dbConnect();
    // WARNING: this intentionally replaces all photo-app data in the configured DB.
    await Promise.all([
      User.deleteMany({}),
      Photo.deleteMany({}),
      SchemaInfo.deleteMany({}),
    ]);
    const sourceUsers = models.userListModel();
    const ids = new Map();
    for (const user of sourceUsers) {
      const saved = await User.create({
        login_name: user.first_name === 'Ian' ? 'admin' : user.first_name.toLowerCase(),
        password: hashPassword('123456'),
        first_name: user.first_name,
        last_name: user.last_name,
        location: user.location,
        description: user.description,
        occupation: user.occupation,
      });
      ids.set(user._id, saved._id);
    }
    const photos = sourceUsers.flatMap((u) => models.photoOfUserModel(u._id));
    await Photo.insertMany(
      photos.map((p) => ({
        file_name: p.file_name,
        date_time: p.date_time,
        user_id: ids.get(p.user_id),
        comments: (p.comments || []).map((c) => ({
          comment: c.comment,
          date_time: c.date_time,
          user_id: ids.get(c.user._id),
        })),
      })),
    );
    await SchemaInfo.create({ version: '1.0' });
    console.log(
      `Loaded ${sourceUsers.length} users, ${photos.length} photos and ${photos.reduce((n, p) => n + (p.comments || []).length, 0)} comments.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}
dbLoad().catch((err) => {
  console.error('Database load failed:', err.message);
  process.exitCode = 1;
});

const { createPhotoService } = require('./photoService');
const User = require('../db/userModel');
const Photo = require('../db/photoModel');
const Video = require('../db/videoModel');
const { publicUser } = require('../auth');
const { BadRequest } = require('./photoService');

function createMongoService() {
  const read = createPhotoService(User, Photo);
  return {
    ...read,
    async userById(id) {
      return publicUser(await User.findById(id).lean());
    },
    async userByLogin(login) {
      return User.findOne({ login_name: login }).lean();
    },
    async createUser(data) {
      try {
        return publicUser(await User.create(data));
      } catch (error) {
        if (error.code === 11000) return null;
        throw error;
      }
    },
    async addComment(photoId, userId, comment) {
      return Photo.findByIdAndUpdate(
        photoId,
        { $push: { comments: { comment, user_id: userId } } },
        { new: true },
      ).lean();
    },
    async addPhoto(userId, fileName) {
      return (await Photo.create({ user_id: userId, file_name: fileName })).toObject();
    },
    async addVideo(userId, fileName) {
      return (await Video.create({ user_id: userId, file_name: fileName })).toObject();
    },
    async videosOfUser(userId) {
      if (!/^[a-f0-9]{24}$/i.test(userId)) throw new BadRequest('Invalid user ID.');
      if (!(await User.exists({ _id: userId }))) throw new BadRequest('User not found.');
      return Video.find({ user_id: userId }).sort({ date_time: -1 }).lean();
    },
  };
}

module.exports = { createMongoService };

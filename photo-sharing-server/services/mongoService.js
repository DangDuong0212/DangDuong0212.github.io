const { createPhotoService } = require('./photoService');
const User = require('../db/userModel');
const Photo = require('../db/photoModel');
const { publicUser } = require('../auth');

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
  };
}

module.exports = { createMongoService };

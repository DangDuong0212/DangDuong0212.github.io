const mongoose = require('mongoose');
const models = require('../modelData/models');
const { BadRequest } = require('./photoService');
const { hashPassword, publicUser } = require('../auth');

const newId = () => String(new mongoose.Types.ObjectId());
const validId = (id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);

function createDemoService() {
  const users = models.userListModel().map((user) => ({
    ...user,
    login_name: user.first_name === 'Ian' ? 'admin' : user.first_name.toLowerCase(),
    password: hashPassword('123456'),
  }));
  const photos = users
    .flatMap((user) => models.photoOfUserModel(user._id))
    .map((photo) => ({
      _id: photo._id,
      file_name: photo.file_name,
      date_time: photo.date_time,
      user_id: photo.user_id,
      comments: (photo.comments || []).map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: c.date_time,
        user_id: c.user._id,
      })),
    }));
  const videos = [];

  function requireUser(id) {
    if (!validId(id)) throw new BadRequest('Invalid user ID.');
    const user = users.find((u) => u._id === id.toLowerCase());
    if (!user) throw new BadRequest('User not found.');
    return user;
  }
  function detail(user) {
    return Object.fromEntries(
      ['_id', 'first_name', 'last_name', 'location', 'description', 'occupation'].map(
        (key) => [key, user[key] || ''],
      ),
    );
  }
  function photoResult(photo) {
    return {
      _id: photo._id,
      user_id: photo.user_id,
      file_name: photo.file_name,
      date_time: photo.date_time,
      comments: photo.comments.map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: c.date_time,
        user: (() => {
          const author = users.find((u) => u._id === c.user_id);
          return author
            ? {
                _id: author._id,
                first_name: author.first_name,
                last_name: author.last_name,
              }
            : null;
        })(),
      })),
    };
  }
  return {
    async listUsers() {
      return users.map((u) => ({
        _id: u._id,
        first_name: u.first_name,
        last_name: u.last_name,
      }));
    },
    async userDetail(id) {
      return detail(requireUser(id));
    },
    async userById(id) {
      return publicUser(requireUser(id));
    },
    async userByLogin(login) {
      return users.find((u) => u.login_name === login) || null;
    },
    async createUser(data) {
      if (users.some((u) => u.login_name === data.login_name)) return null;
      const user = { _id: newId(), ...data };
      users.push(user);
      return publicUser(user);
    },
    async photosOfUser(id) {
      requireUser(id);
      return photos.filter((p) => p.user_id === id.toLowerCase()).map(photoResult);
    },
    async userCounts() {
      return users.map((u) => ({
        _id: u._id,
        photo_count: photos.filter((p) => p.user_id === u._id).length,
        comment_count: photos
          .flatMap((p) => p.comments)
          .filter((c) => c.user_id === u._id).length,
      }));
    },
    async commentsOfUser(id) {
      requireUser(id);
      return photos
        .flatMap((p) =>
          p.comments
            .filter((c) => c.user_id === id.toLowerCase())
            .map((c) => ({
              _id: c._id,
              comment: c.comment,
              date_time: c.date_time,
              photo: { _id: p._id, user_id: p.user_id, file_name: p.file_name },
            })),
        )
        .sort((a, b) => new Date(b.date_time) - new Date(a.date_time));
    },
    async addComment(photoId, userId, comment) {
      const photo = photos.find((p) => p._id === photoId);
      if (!photo) return null;
      photo.comments.push({
        _id: newId(),
        comment,
        user_id: userId,
        date_time: new Date().toISOString(),
      });
      return photo;
    },
    async addPhoto(userId, fileName) {
      const photo = {
        _id: newId(),
        user_id: userId,
        file_name: fileName,
        date_time: new Date().toISOString(),
        comments: [],
      };
      photos.unshift(photo);
      return photoResult(photo);
    },
    async addVideo(userId, fileName) {
      const video = {
        _id: newId(),
        user_id: userId,
        file_name: fileName,
        date_time: new Date().toISOString(),
      };
      videos.unshift(video);
      return video;
    },
    async videosOfUser(userId) {
      requireUser(userId);
      return videos.filter((video) => video.user_id === userId.toLowerCase());
    },
  };
}

module.exports = { createDemoService };

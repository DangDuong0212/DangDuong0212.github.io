const mongoose = require('mongoose');
const { randomBytes } = require('node:crypto');
const { User, Photo } = require('./models');
const { hashPassword, publicUser } = require('./auth');

const id = () => randomBytes(12).toString('hex');
const validId = value => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);

function memoryStore() {
  const users = [
    { _id: '111111111111111111111111', login_name: 'alice', first_name: 'Alice', last_name: 'Nguyen', location: 'Hanoi', description: 'I enjoy quiet mornings and city walks.', occupation: 'Student', password: hashPassword('123456') },
    { _id: '222222222222222222222222', login_name: 'bob', first_name: 'Bob', last_name: 'Tran', location: 'Da Nang', description: 'Sharing the little things I see.', occupation: 'Designer', password: hashPassword('123456') }
  ];
  const photos = [
    { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', file_name: 'sample-sky.svg', user_id: users[0]._id, date_time: new Date().toISOString(), comments: [] },
    { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', file_name: 'sample-hills.svg', user_id: users[1]._id, date_time: new Date().toISOString(), comments: [] }
  ];
  return {
    async users() { return users.map(publicUser); },
    async userById(userId) { return publicUser(users.find(u => u._id === userId)); },
    async userByLogin(login) { return users.find(u => u.login_name === login) || null; },
    async createUser(data) {
      if (users.some(u => u.login_name === data.login_name)) return null;
      const user = { _id: id(), ...data };
      users.push(user);
      return publicUser(user);
    },
    async photosOfUser(userId) { return photos.filter(p => p.user_id === userId).map(p => ({
      ...p, comments: p.comments.map(c => ({ ...c, user: publicUser(users.find(u => u._id === c.user_id)) }))
    })); },
    async photoById(photoId) { return photos.find(p => p._id === photoId) || null; },
    async addComment(photoId, userId, comment) {
      const photo = photos.find(p => p._id === photoId);
      if (!photo) return null;
      photo.comments.push({ _id: id(), comment, user_id: userId, date_time: new Date().toISOString() });
      return photo;
    },
    async addPhoto(userId, fileName) {
      const photo = { _id: id(), file_name: fileName, user_id: userId, date_time: new Date().toISOString(), comments: [] };
      photos.unshift(photo);
      return photo;
    },
    async counts() { return users.map(u => ({ _id: u._id,
      photo_count: photos.filter(p => p.user_id === u._id).length,
      comment_count: photos.flatMap(p => p.comments).filter(c => c.user_id === u._id).length
    })); },
    async commentsOfUser(userId) { return photos.flatMap(p => p.comments.filter(c => c.user_id === userId).map(c => ({
      ...c, photo: { _id: p._id, user_id: p.user_id, file_name: p.file_name }
    }))); }
  };
}

function mongoStore() {
  return {
    async users() { return (await User.find().lean()).map(publicUser); },
    async userById(userId) { return publicUser(await User.findById(userId).lean()); },
    async userByLogin(login) { return User.findOne({ login_name: login }).lean(); },
    async createUser(data) {
      try { return publicUser(await User.create(data)); }
      catch (error) { if (error.code === 11000) return null; throw error; }
    },
    async photosOfUser(userId) {
      const photos = await Photo.find({ user_id: userId }).sort({ date_time: -1 }).lean();
      const authorIds = [...new Set(photos.flatMap(p => p.comments.map(c => String(c.user_id))))];
      const authors = await User.find({ _id: { $in: authorIds } }).lean();
      const byId = new Map(authors.map(u => [String(u._id), publicUser(u)]));
      return photos.map(p => ({ ...p, comments: p.comments.map(c => ({ ...c, user: byId.get(String(c.user_id)) || null })) }));
    },
    async photoById(photoId) { return Photo.findById(photoId).lean(); },
    async addComment(photoId, userId, comment) {
      return Photo.findByIdAndUpdate(photoId, { $push: { comments: { comment, user_id: userId } } }, { new: true }).lean();
    },
    async addPhoto(userId, fileName) { return (await Photo.create({ user_id: userId, file_name: fileName })).toObject(); },
    async counts() {
      const [users, photos] = await Promise.all([User.find().lean(), Photo.find().lean()]);
      return users.map(u => ({ _id: u._id,
        photo_count: photos.filter(p => String(p.user_id) === String(u._id)).length,
        comment_count: photos.flatMap(p => p.comments).filter(c => String(c.user_id) === String(u._id)).length
      }));
    },
    async commentsOfUser(userId) {
      const photos = await Photo.find({ 'comments.user_id': userId }).lean();
      return photos.flatMap(p => p.comments.filter(c => String(c.user_id) === String(userId)).map(c => ({
        ...c, photo: { _id: p._id, user_id: p.user_id, file_name: p.file_name }
      })));
    }
  };
}

async function createStore() {
  if (!process.env.MONGODB_URI) return memoryStore();
  await mongoose.connect(process.env.MONGODB_URI);
  return mongoStore();
}

module.exports = { createStore, memoryStore, mongoStore, validId };


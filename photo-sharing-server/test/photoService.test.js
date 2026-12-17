const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createPhotoService } = require('../services/photoService');
const models = require('../modelData/models');
const users = models
  .userListModel()
  .map((u) => ({ ...u, password: 'must-not-leak', __v: 0 }));
const photos = users
  .flatMap((u) => models.photoOfUserModel(u._id))
  .map((p) => ({
    ...p,
    __v: 0,
    comments: (p.comments || []).map((c) => ({
      _id: c._id,
      comment: c.comment,
      date_time: c.date_time,
      user_id: c.user._id,
    })),
  }));
const emptyId = '000000000000000000000001';
users.push({
  _id: emptyId,
  first_name: 'No',
  last_name: 'Photos',
  location: '',
  description: '',
  occupation: '',
});
const project = (row, fields) =>
  row &&
  Object.fromEntries(
    fields
      .split(' ')
      .filter((f) => f in row)
      .map((f) => [f, row[f]]),
  );
const query = (data) => ({
  select(fields) {
    return {
      async lean() {
        return Array.isArray(data)
          ? data.map((r) => project(r, fields))
          : project(data, fields);
      },
    };
  },
});
const userMatches = (u, filter) => !filter._id || filter._id.$in.includes(u._id);
const counts = (ids) =>
  [...new Set(ids)].map((_id) => ({ _id, count: ids.filter((id) => id === _id).length }));
const User = {
  find(filter) {
    return query(users.filter((u) => userMatches(u, filter)));
  },
  findById(id) {
    return query(users.find((u) => u._id === id.toLowerCase()));
  },
};
const Photo = {
  find(filter) {
    return query(
      photos.filter((p) =>
        filter.user_id
          ? p.user_id === filter.user_id.toLowerCase()
          : p.comments.some(
              (c) => c.user_id === filter['comments.user_id'].toLowerCase(),
            ),
      ),
    );
  },
  async aggregate(pipeline) {
    return counts(
      pipeline.length === 1
        ? photos.map((p) => p.user_id)
        : photos.flatMap((p) => p.comments.map((c) => c.user_id)),
    );
  },
};
const service = createPhotoService(User, Photo);
const keys = (obj) => Object.keys(obj).sort();

test('user list returns only the three required fields', async () => {
  const result = await service.listUsers();
  assert.equal(result.length, users.length);
  result.forEach((u) => assert.deepEqual(keys(u), ['_id', 'first_name', 'last_name']));
});
test('detail returns the six required fields, not password or __v', async () => {
  const result = await service.userDetail(users[0]._id);
  assert.deepEqual(keys(result), [
    '_id',
    'description',
    'first_name',
    'last_name',
    'location',
    'occupation',
  ]);
  assert.equal(result.first_name, users[0].first_name);
});
test('photo response embeds minimal authors and never exposes comment.user_id', async () => {
  for (const u of users) {
    const result = await service.photosOfUser(u._id);
    assert.equal(result.length, photos.filter((p) => p.user_id === u._id).length);
    for (const p of result) {
      assert.deepEqual(keys(p), ['_id', 'comments', 'date_time', 'file_name', 'user_id']);
      const source = photos.find((x) => x._id === p._id);
      assert.equal(p.comments.length, source.comments.length);
      for (const c of p.comments) {
        assert.deepEqual(keys(c), ['_id', 'comment', 'date_time', 'user']);
        assert.deepEqual(keys(c.user), ['_id', 'first_name', 'last_name']);
        assert.equal(c.user._id, source.comments.find((x) => x._id === c._id).user_id);
      }
    }
  }
});
test('malformed and nonexistent ids yield status 400 for all user-specific APIs', async () => {
  for (const fn of [service.userDetail, service.photosOfUser, service.commentsOfUser]) {
    for (const id of ['not-an-id', 'ffffffffffffffffffffffff']) {
      await assert.rejects(fn(id), (e) => e.status === 400 && e.message.length > 10);
    }
  }
});
test('existing user with no photos/comments gets empty arrays', async () => {
  assert.deepEqual(await service.photosOfUser(emptyId), []);
  assert.deepEqual(await service.commentsOfUser(emptyId), []);
});
test('extra credit counts authored comments, including comments on others photos', async () => {
  const result = await service.userCounts();
  for (const u of users) {
    const x = result.find((r) => r._id === u._id);
    assert.equal(x.photo_count, photos.filter((p) => p.user_id === u._id).length);
    assert.equal(
      x.comment_count,
      photos.flatMap((p) => p.comments).filter((c) => c.user_id === u._id).length,
    );
  }
});
test('extra credit comments link to correct owner, photo and thumbnail', async () => {
  for (const u of users) {
    const result = await service.commentsOfUser(u._id);
    assert.equal(
      result.length,
      photos.flatMap((p) => p.comments).filter((c) => c.user_id === u._id).length,
    );
    for (const c of result) {
      const p = photos.find((p) => p._id === c.photo._id);
      assert.equal(c.photo.user_id, p.user_id);
      assert.equal(c.photo.file_name, p.file_name);
      assert.equal(p.comments.find((x) => x._id === c._id).user_id, u._id);
    }
  }
});

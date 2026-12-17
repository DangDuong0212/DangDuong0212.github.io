const USER_FIELDS = '_id first_name last_name';
const DETAIL_FIELDS = `${USER_FIELDS} location description occupation`;
const PHOTO_FIELDS = '_id user_id comments file_name date_time';

class BadRequest extends Error {
  constructor(message) {
    super(message);
    this.status = 400;
  }
}

// Dependency injection keeps the model assembly testable without an Atlas account.
function createPhotoService(User, Photo) {
  function validateId(id) {
    if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
      throw new BadRequest('Invalid user id: expected a 24-character MongoDB ObjectId.');
    }
  }
  async function requireUser(id) {
    validateId(id);
    const user = await User.findById(id).select(DETAIL_FIELDS).lean();
    if (!user) throw new BadRequest(`User not found: ${id}`);
    return user;
  }
  async function listUsers() {
    return User.find({}).select(USER_FIELDS).lean();
  }
  async function photosOfUser(id) {
    validateId(id);
    const [, photos] = await Promise.all([
      requireUser(id),
      Photo.find({ user_id: id }).select(PHOTO_FIELDS).lean(),
    ]);
    const ids = [
      ...new Set(
        photos.flatMap((p) =>
          (p.comments || [])
            .map((c) => c.user_id)
            .filter(Boolean)
            .map(String),
        ),
      ),
    ];
    const authors = ids.length
      ? await User.find({ _id: { $in: ids } })
          .select(USER_FIELDS)
          .lean()
      : [];
    const byId = new Map(authors.map((u) => [String(u._id), u]));
    return photos.map((p) => ({
      _id: p._id,
      user_id: p.user_id,
      file_name: p.file_name,
      date_time: p.date_time,
      comments: (p.comments || []).map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: c.date_time,
        user: byId.get(String(c.user_id)) || null,
      })),
    }));
  }
  async function userCounts() {
    const [users, photos, comments] = await Promise.all([
      listUsers(),
      Photo.aggregate([{ $group: { _id: '$user_id', count: { $sum: 1 } } }]),
      Photo.aggregate([
        { $unwind: '$comments' },
        { $group: { _id: '$comments.user_id', count: { $sum: 1 } } },
      ]),
    ]);
    const photoCounts = new Map(photos.map((x) => [String(x._id), x.count]));
    const commentCounts = new Map(comments.map((x) => [String(x._id), x.count]));
    return users.map((u) => ({
      _id: u._id,
      photo_count: photoCounts.get(String(u._id)) || 0,
      comment_count: commentCounts.get(String(u._id)) || 0,
    }));
  }
  async function commentsOfUser(id) {
    validateId(id);
    const [, photos] = await Promise.all([
      requireUser(id),
      Photo.find({ 'comments.user_id': id }).select(PHOTO_FIELDS).lean(),
    ]);
    return photos
      .flatMap((p) =>
        (p.comments || [])
          .filter((c) => String(c.user_id) === id.toLowerCase())
          .map((c) => ({
            _id: c._id,
            comment: c.comment,
            date_time: c.date_time,
            photo: { _id: p._id, user_id: p.user_id, file_name: p.file_name },
          })),
      )
      .sort((a, b) => new Date(b.date_time) - new Date(a.date_time));
  }
  return { listUsers, userDetail: requireUser, photosOfUser, userCounts, commentsOfUser };
}
module.exports = { createPhotoService, BadRequest };

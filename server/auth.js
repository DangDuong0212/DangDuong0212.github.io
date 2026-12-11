const bcrypt = require('bcryptjs');

function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
}

function checkPassword(password, stored) {
  return typeof stored === 'string' && bcrypt.compareSync(password, stored);
}

function publicUser(user) {
  if (!user) return null;
  const { password, ...safe } = typeof user.toObject === 'function' ? user.toObject() : user;
  return safe;
}

module.exports = { hashPassword, checkPassword, publicUser };


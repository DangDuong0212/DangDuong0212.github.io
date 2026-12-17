const bcrypt = require('bcryptjs');

const hashPassword = (password) => bcrypt.hashSync(password, 10);
const checkPassword = (password, hash) =>
  typeof hash === 'string' && bcrypt.compareSync(password, hash);
const publicUser = (user) => {
  if (!user) return null;
  const source = typeof user.toObject === 'function' ? user.toObject() : user;
  const { password, __v, ...safe } = source;
  return safe;
};

module.exports = { hashPassword, checkPassword, publicUser };

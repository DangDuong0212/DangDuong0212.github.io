const express = require('express');
const session = require('express-session');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const { hashPassword, checkPassword, publicUser } = require('./auth');
const { validId } = require('./store');

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, done) => done(null, randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase())
  }),
  fileFilter: (req, file, done) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) return done(Object.assign(new Error('Only JPG, PNG, WebP and GIF images are allowed.'), { status: 400 }));
    done(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 }
});

const fail = (res, status, message) => res.status(status).json({ error: message });
const required = value => typeof value === 'string' && value.trim().length > 0;
const loggedIn = (req, res, next) => req.session.userId ? next() : fail(res, 401, 'Please log in.');

function createApp(store) {
  const app = express();
  app.use(express.json());
  app.use(session({
    name: 'photoshare.sid',
    secret: process.env.SESSION_SECRET || 'stackblitz-demo-session-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 }
  }));

  const api = express.Router();
  api.post('/admin/login', async (req, res) => {
    const { login_name, password } = req.body || {};
    if (!required(login_name) || !required(password)) return fail(res, 400, 'Enter a login name and password.');
    const user = await store.userByLogin(login_name.trim());
    if (!user || !checkPassword(password, user.password)) return fail(res, 400, 'Incorrect login name or password.');
    req.session.userId = String(user._id);
    req.session.save(error => error ? fail(res, 500, 'Could not create session.') : res.json(publicUser(user)));
  });
  api.post('/admin/logout', (req, res) => {
    if (!req.session.userId) return fail(res, 400, 'You are not logged in.');
    req.session.destroy(error => error ? fail(res, 500, 'Could not log out.') : res.json({ message: 'Logged out.' }));
  });
  api.get('/admin/me', async (req, res) => {
    if (!req.session.userId) return fail(res, 401, 'Please log in.');
    const user = await store.userById(req.session.userId);
    if (!user) return fail(res, 401, 'Please log in.');
    res.json(user);
  });
  api.post('/user', async (req, res) => {
    const fields = ['login_name', 'password', 'first_name', 'last_name', 'location', 'description', 'occupation'];
    const data = Object.fromEntries(fields.map(key => [key, typeof req.body?.[key] === 'string' ? req.body[key].trim() : '']));
    if (!required(data.login_name) || !required(data.password) || !required(data.first_name) || !required(data.last_name)) {
      return fail(res, 400, 'Login name, password, first name and last name are required.');
    }
    if (data.password.length < 6) return fail(res, 400, 'Password must have at least 6 characters.');
    data.password = hashPassword(data.password);
    const user = await store.createUser(data);
    if (!user) return fail(res, 400, 'This login name is already taken.');
    res.json(user);
  });

  api.use((req, res, next) => {
    if (/^\/(user|photosOfUser|commentsOfPhoto|photos)(\/|$)/.test(req.path)) return loggedIn(req, res, next);
    next();
  });
  api.get('/user/list', async (req, res) => res.json(await store.users()));
  api.get('/user/counts', async (req, res) => res.json(await store.counts()));
  api.get('/user/:id/comments', async (req, res) => {
    if (!validId(req.params.id)) return fail(res, 400, 'Invalid user ID.');
    if (!await store.userById(req.params.id)) return fail(res, 400, 'User not found.');
    res.json(await store.commentsOfUser(req.params.id));
  });
  api.get('/user/:id', async (req, res) => {
    if (!validId(req.params.id)) return fail(res, 400, 'Invalid user ID.');
    const user = await store.userById(req.params.id);
    if (!user) return fail(res, 400, 'User not found.');
    res.json(user);
  });
  api.get('/photosOfUser/:id', async (req, res) => {
    if (!validId(req.params.id)) return fail(res, 400, 'Invalid user ID.');
    if (!await store.userById(req.params.id)) return fail(res, 400, 'User not found.');
    res.json(await store.photosOfUser(req.params.id));
  });
  api.post('/commentsOfPhoto/:photo_id', async (req, res) => {
    if (!validId(req.params.photo_id)) return fail(res, 400, 'Invalid photo ID.');
    const comment = req.body?.comment;
    if (!required(comment)) return fail(res, 400, 'Comment cannot be empty.');
    const photo = await store.addComment(req.params.photo_id, req.session.userId, comment.trim());
    if (!photo) return fail(res, 400, 'Photo not found.');
    res.json({ message: 'Comment added.' });
  });
  api.post('/photos/new', upload.single('photo'), async (req, res) => {
    if (!req.file) return fail(res, 400, 'Choose a photo to upload.');
    const photo = await store.addPhoto(req.session.userId, req.file.filename);
    res.json(photo);
  });

  app.use('/api', api);
  app.use(api);
  app.use('/images', loggedIn, express.static(path.join(__dirname, 'sample-images')));
  app.use('/images', loggedIn, express.static(uploadDir));
  const dist = path.join(__dirname, '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) return fail(res, 400, err.code === 'LIMIT_FILE_SIZE' ? 'Maximum file size is 5 MB.' : err.message);
    if (err.status) return fail(res, err.status, err.message);
    console.error(err);
    return fail(res, 500, 'Server error.');
  });
  return app;
}

module.exports = { createApp };


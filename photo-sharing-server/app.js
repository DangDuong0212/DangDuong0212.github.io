const express = require('express');
const cors = require('cors');
const session = require('express-session');
const multer = require('multer');
const mongoose = require('mongoose');
const path = require('node:path');
const fs = require('node:fs');
const createUserRouter = require('./routes/UserRouter');
const createPhotoRouter = require('./routes/PhotoRouter');
const { hashPassword, checkPassword, publicUser } = require('./auth');

const uploads = path.join(__dirname, 'uploads');
fs.mkdirSync(uploads, { recursive: true });
const validId = (id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
const required = (value) => typeof value === 'string' && value.trim().length > 0;
const bad = (res, message) => res.status(400).json({ message });
const requireLogin = (req, res, next) =>
  req.session.userId ? next() : res.status(401).json({ message: 'Please log in.' });

const upload = multer({
  storage: multer.diskStorage({
    destination: uploads,
    filename: (req, file, done) =>
      done(
        null,
        String(new mongoose.Types.ObjectId()) +
          path.extname(file.originalname).toLowerCase(),
      ),
  }),
  fileFilter: (req, file, done) => {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.mimetype)) {
      return done(
        Object.assign(new Error('Only JPG, PNG, WebP or GIF is allowed.'), {
          status: 400,
        }),
      );
    }
    done(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024 },
});

const videoUpload = multer({
  storage: multer.diskStorage({
    destination: uploads,
    filename: (req, file, done) =>
      done(
        null,
        String(new mongoose.Types.ObjectId()) +
          path.extname(file.originalname).toLowerCase(),
      ),
  }),
  fileFilter: (req, file, done) => {
    if (!['video/mp4', 'video/webm'].includes(file.mimetype)) {
      return done(
        Object.assign(new Error('Only MP4 or WebM is allowed.'), { status: 400 }),
      );
    }
    done(null, true);
  },
  limits: { fileSize: 30 * 1024 * 1024 },
});

function createApp(service) {
  const app = express();
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(
    session({
      name: 'photoshare.sid',
      secret: process.env.SESSION_SECRET || 'stackblitz-demo-secret-change-me',
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 },
    }),
  );

  const api = express.Router();
  api.post('/admin/login', async (req, res) => {
    const { login_name, password } = req.body || {};
    if (!required(login_name) || !required(password))
      return bad(res, 'Enter login name and password.');
    const user = await service.userByLogin(login_name.trim().toLowerCase());
    if (!user || !checkPassword(password, user.password))
      return bad(res, 'Incorrect login name or password.');
    req.session.userId = String(user._id);
    req.session.save((error) =>
      error
        ? res.status(500).json({ message: 'Could not create session.' })
        : res.json(publicUser(user)),
    );
  });
  api.post('/admin/logout', (req, res) => {
    if (!req.session.userId) return bad(res, 'You are not logged in.');
    req.session.destroy((error) =>
      error
        ? res.status(500).json({ message: 'Could not log out.' })
        : res.json({ message: 'Logged out.' }),
    );
  });
  api.get('/admin/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in.' });
    try {
      const user = await service.userById(req.session.userId);
      if (!user) return res.status(401).json({ message: 'Please log in.' });
      res.json(user);
    } catch {
      res.status(401).json({ message: 'Please log in.' });
    }
  });
  api.post('/user', async (req, res) => {
    const fields = [
      'login_name',
      'password',
      'first_name',
      'last_name',
      'location',
      'description',
      'occupation',
    ];
    const data = Object.fromEntries(
      fields.map((key) => [
        key,
        typeof req.body?.[key] === 'string' ? req.body[key].trim() : '',
      ]),
    );
    data.login_name = data.login_name.toLowerCase();
    if (
      !required(data.login_name) ||
      !required(data.password) ||
      !required(data.first_name) ||
      !required(data.last_name)
    ) {
      return bad(res, 'Login name, password, first name and last name are required.');
    }
    if (data.password.length < 6)
      return bad(res, 'Password must contain at least 6 characters.');
    data.password = hashPassword(data.password);
    const user = await service.createUser(data);
    if (!user) return bad(res, 'This login name is already taken.');
    res.json(user);
  });

  api.use((req, res, next) => {
    if (
      /^\/(user|photo|photosOfUser|postsOfUser|commentsOfPhoto|photos|videosOfUser|videos)(\/|$)/.test(
        req.path,
      )
    )
      return requireLogin(req, res, next);
    next();
  });
  api.use('/user', createUserRouter(service));
  api.use('/photo', createPhotoRouter(service));
  api.get('/photosOfUser/:id', async (req, res) =>
    res.json(await service.photosOfUser(req.params.id)),
  );
  api.get('/postsOfUser/:id', async (req, res) => {
  const posts = await service.photosOfUser(req.params.id);
    res.json(posts);
  });
  api.post('/commentsOfPhoto/:photo_id', async (req, res) => {
    if (!validId(req.params.photo_id)) return bad(res, 'Invalid photo ID.');
    if (!required(req.body?.comment)) return bad(res, 'Comment cannot be empty.');
    const photo = await service.addComment(
      req.params.photo_id,
      req.session.userId,
      req.body.comment.trim(),
    );
    if (!photo) return bad(res, 'Photo not found.');
    res.json({ message: 'Comment added.' });
  });
  api.post(
    '/photos/new',
    upload.fields([
      { name: 'photo', maxCount: 1 },
      { name: 'uploadedphoto', maxCount: 1 },
    ]),
    async (req, res) => {
      const file = req.files?.photo?.[0] || req.files?.uploadedphoto?.[0];
      if (!file) return bad(res, 'Choose a photo to upload.');
      res.json(await service.addPhoto(req.session.userId, file.filename));
    },
  );
  api.post('/videos/new', videoUpload.single('video'), async (req, res) => {
    if (!req.file) return bad(res, 'Choose a video to upload.');
    res.json(await service.addVideo(req.session.userId, req.file.filename));
  });
  api.get('/videosOfUser/:id', async (req, res) => {
    res.json(await service.videosOfUser(req.params.id));
  });

  app.use('/api', api);
  app.use(api);
  app.use('/images', requireLogin, express.static(path.join(__dirname, 'images')));
  app.use('/images', requireLogin, express.static(uploads));
  app.use('/videos', requireLogin, express.static(uploads));
  const dist = path.join(__dirname, '..', 'photo-sharing-client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((req, res) => res.status(404).json({ message: 'API endpoint not found.' }));
  app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError)
      return bad(
        res,
        error.code === 'LIMIT_FILE_SIZE' ? 'File is too large.' : error.message,
      );
    if (error.status === 400) return bad(res, error.message);
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
  });
  return app;
}

module.exports = { createApp };

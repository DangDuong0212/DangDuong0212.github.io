# PhotoShare — Final Project

A small React + Express photo-sharing app with the four required features:

1. Login/logout with an Express session. Protected API routes return **401** when logged out.
2. Comments on photos. Empty comments return **400**.
3. Photo upload. No file returns **400**. JPG, PNG, WebP and GIF up to 5 MB are accepted.
4. Registration with password confirmation. Required fields and duplicate login names are checked.

The API also includes user profiles, photo lists, user comment lists and counts from the earlier lab.

## Run on StackBlitz or Codespaces

Open this repository in StackBlitz or Codespaces, then run:

```bash
npm install
npm start
```

Open port **3000** for the React app. The Express API runs on port **8081**. Without a MongoDB URL, the app starts with temporary sample data. You can log in as **alice** or **bob**, password **123456**. Registration, comments and uploads work in this demo session, but restart resets the data.

## Use MongoDB

Create `server/.env` from `server/.env.example`, or set environment variables in Codespaces:

```text
MONGODB_URI=mongodb+srv://...
SESSION_SECRET=a-long-random-value
```

Then start the app with `npm start`. With `MONGODB_URI`, users, photos and comments are saved in MongoDB. Uploaded image files are saved in `server/uploads`; use a persistent disk if deploying the server long term. Do not commit `.env` or secrets.

For a production build, run `npm run build` and `npm run server`, then open port **8081**.

## API routes

The routes work at both the stated assignment path and under `/api` for the Vite proxy.

| Method | Path | Purpose |
|---|---|---|
| POST | `/admin/login` | Login with `login_name` and `password` |
| POST | `/admin/logout` | Logout |
| GET | `/admin/me` | Current session user |
| POST | `/user` | Register |
| GET | `/user/list` | People |
| GET | `/user/:id` | Profile |
| GET | `/photosOfUser/:id` | Photos and comments |
| POST | `/commentsOfPhoto/:photo_id` | Add a comment |
| POST | `/photos/new` | Upload multipart field `photo` |

Run `npm test` for the API contract test.

## How to explain it in a report

- **React** holds the current user and page in state. Hash links select a profile, photos or comments.
- **Express** receives requests. The session stores only the user ID; a middleware blocks protected routes.
- **MongoDB/Mongoose** stores users, photos and embedded comments when `MONGODB_URI` is set.
- **Upload** uses Multer to save a unique image filename and then creates a Photo record.
- **Password** is stored as a salted bcrypt hash. Login compares the supplied password to that hash.


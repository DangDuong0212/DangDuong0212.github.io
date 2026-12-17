import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import UserList from './components/UserList/index.js';
import UserDetail from './components/UserDetail/index.js';
import UserPhotos from './components/UserPhotos/index.js';
import UserComments from './components/UserComments/index.js';
import LoginRegister from './components/LoginRegister/index.js';
import UserPosts from './components/UserPosts/index.js';
import UserVideos from './components/UserVideos/index.js';
import fetchModel from './lib/fetchModelData.js';
import './style.css';
import './final.css';

function App() {
  const [route, setRoute] = useState(window.location.hash);
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const update = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', update);
    fetchModel('/admin/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [view, userId, photoId] = route.replace(/^#\/?/, '').split('/');
  async function logout() {
    try {
      await fetchModel('/admin/logout', { method: 'POST' });
      setUser(null);
      window.location.hash = '#/';
    } catch (err) {
      setNotice(err.message);
    }
  }
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('photo', file);
    try {
      await fetchModel('/photos/new', { method: 'POST', body });
      setNotice('Photo added successfully.');
      setRefresh((value) => value + 1);
      window.location.hash = `#/photos/${user._id}`;
    } catch (err) {
      setNotice(err.message);
    }
    event.target.value = '';
  }
  async function uploadVideo(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('video', file);
    try {
      await fetchModel('/videos/new', { method: 'POST', body });
      setNotice('Video added successfully.');
      setRefresh((value) => value + 1);
      window.location.hash = `#/videos/${user._id}`;
    } catch (err) {
      setNotice(err.message);
    }
    event.target.value = '';
  }
  if (checking) return <p className="loading">Loading PhotoShare…</p>;
  return (
    <>
      <header className="topbar">
        <a href="#/" className="brand">
          Photo<span>Share</span>
        </a>
        <div className="topbar-actions">
          {user ? (
            <>
              <span>Hi {user.first_name}</span>
              <label className="primary upload-button">
                Add Photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={upload}
                />
              </label>
              <label className="primary upload-button">
                Add Video
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  hidden
                  onChange={uploadVideo}
                />
              </label>
              <button className="logout-button" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <span>Please Login</span>
          )}
        </div>
      </header>
      {!user ? (
        <LoginRegister
          onLogin={(loggedUser) => {
            setUser(loggedUser);
            setNotice('');
            window.location.hash = `#/users/${loggedUser._id}`;
          }}
        />
      ) : (
        <div className="layout">
          <UserList selectedId={userId} refresh={refresh} />
          <main>
            {notice && (
              <p className="success" role="status">
                {notice}
              </p>
            )}
            {view === 'users' && userId ? (
              <UserDetail userId={userId} />
            ) : view === 'photos' && userId ? (
              <UserPhotos
                userId={userId}
                photoId={photoId}
                refresh={refresh}
                onChanged={() => setRefresh((value) => value + 1)}
              />
            ) : view === 'comments' && userId ? (
              <UserComments userId={userId} refresh={refresh} />
            ) : view === 'posts' && userId ? (
              <UserPosts userId={userId} refresh={refresh} />
            ) : view === 'videos' && userId ? (
              <UserVideos userId={userId} refresh={refresh} />
            ) : (
              <section className="panel welcome">
                <p className="eyebrow">WELCOME</p>
                <h1>Explore PhotoShare</h1>
                <p>
                  Choose a person from the sidebar to see their profile, photos and
                  comments.
                </p>
                <p className="muted">
                  Green shows the photo count; red shows authored comments.
                </p>
              </section>
            )}
          </main>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);

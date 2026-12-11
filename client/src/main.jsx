import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

async function api(path, options = {}) {
  const body = options.body;
  const response = await fetch('/api' + path, {
    ...options,
    headers: body instanceof FormData ? options.headers : { 'Content-Type': 'application/json', ...options.headers }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
const fullName = user => `${user.first_name} ${user.last_name}`;
const dateText = date => new Date(date).toLocaleString();
const imageUrl = name => '/images/' + encodeURIComponent(name);

function LoginRegister({ onLogin }) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState({ login_name: '', password: '', password2: '', first_name: '', last_name: '', location: '', description: '', occupation: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (register && form.password !== form.password2) return setError('Passwords do not match.');
    setBusy(true);
    try {
      if (register) {
        await api('/user', { method: 'POST', body: JSON.stringify(form) });
        setMessage('Account created. Please log in.');
        setRegister(false);
        setForm({ ...form, password: '', password2: '' });
      } else {
        onLogin(await api('/admin/login', { method: 'POST', body: JSON.stringify({ login_name: form.login_name, password: form.password }) }));
      }
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <div className="auth-wrap"><div className="auth-intro">
    <span className="eyebrow">YOUR MOMENTS, TOGETHER</span>
    <h1>Share the moments worth remembering.</h1>
    <p>Explore friends' photos, leave a note and add your own favorites.</p>
    <div className="sample-note">Demo accounts: <b>alice</b> or <b>bob</b> · password <b>123456</b></div>
  </div><form className="auth-card" onSubmit={submit}>
    <span className="eyebrow">PHOTOSHARE</span>
    <h2>{register ? 'Create an account' : 'Welcome back'}</h2>
    <p className="muted">{register ? 'Join the photo community.' : 'Log in to see photos and people.'}</p>
    {error && <p className="alert" role="alert">{error}</p>}
    {message && <p className="success" role="status">{message}</p>}
    <label>Login name<input name="login_name" value={form.login_name} onChange={change} required autoComplete="username" /></label>
    {register && <><div className="two-cols">
      <label>First name<input name="first_name" value={form.first_name} onChange={change} required /></label>
      <label>Last name<input name="last_name" value={form.last_name} onChange={change} required /></label>
    </div><div className="two-cols">
      <label>Location<input name="location" value={form.location} onChange={change} /></label>
      <label>Occupation<input name="occupation" value={form.occupation} onChange={change} /></label>
    </div><label>Description<input name="description" value={form.description} onChange={change} /></label></>}
    <label>Password<input type="password" name="password" value={form.password} onChange={change} required minLength={register ? 6 : undefined} autoComplete={register ? 'new-password' : 'current-password'} /></label>
    {register && <label>Confirm password<input type="password" name="password2" value={form.password2} onChange={change} required autoComplete="new-password" /></label>}
    <button className="primary wide" disabled={busy}>{busy ? 'Please wait…' : register ? 'Register Me' : 'Log in'}</button>
    <button className="text-button" type="button" onClick={() => { setRegister(!register); setError(''); setMessage(''); }}>
      {register ? 'Already have an account? Log in' : 'New here? Create an account'}
    </button>
  </form></div>;
}

function Sidebar({ selectedId, refresh }) {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/user/list'), api('/user/counts')])
      .then(([people, totals]) => { setUsers(people); setCounts(totals); setError(''); })
      .catch(err => setError(err.message));
  }, [refresh]);
  const countMap = new Map(counts.map(item => [String(item._id), item]));
  return <aside className="sidebar">
    <div className="sidebar-title"><span className="eyebrow">THE COMMUNITY</span><h2>People</h2></div>
    {error && <p className="alert">{error}</p>}
    <nav aria-label="Users">{users.map(user => {
      const count = countMap.get(String(user._id));
      return <div className={'person ' + (selectedId === String(user._id) ? 'selected' : '')} key={user._id}>
        <span className="avatar">{user.first_name[0]}{user.last_name[0]}</span>
        <a href={`#/users/${user._id}`} className="person-name">{fullName(user)}</a>
        <a href={`#/photos/${user._id}`} title="Photos" className="count">{count?.photo_count ?? 0}</a>
      </div>;
    })}</nav>
  </aside>;
}

function Profile({ userId }) {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/user/' + userId).then(setUser).catch(err => setError(err.message));
  }, [userId]);
  if (error) return <p className="alert">{error}</p>;
  if (!user) return <p className="muted">Loading profile…</p>;
  return <div className="profile panel"><div className="big-avatar">{user.first_name[0]}{user.last_name[0]}</div>
    <span className="eyebrow">PROFILE</span><h1>{fullName(user)}</h1>
    <p className="muted">{user.description || 'No description yet.'}</p>
    <div className="profile-facts"><span>📍 {user.location || 'Location not set'}</span><span>✦ {user.occupation || 'Occupation not set'}</span></div>
    <div className="button-row"><a className="primary button-link" href={`#/photos/${user._id}`}>View photos</a>
      <a className="secondary button-link" href={`#/comments/${user._id}`}>View comments</a></div>
  </div>;
}

function Photos({ userId, photoId, refresh, onChanged }) {
  const [photos, setPhotos] = useState([]);
  const [owner, setOwner] = useState(null);
  const [error, setError] = useState('');
  const [comments, setComments] = useState({});
  const [sending, setSending] = useState('');
  useEffect(() => {
    Promise.all([api('/photosOfUser/' + userId), api('/user/' + userId)])
      .then(([items, user]) => { setPhotos(items); setOwner(user); setError(''); })
      .catch(err => setError(err.message));
  }, [userId, refresh]);
  useEffect(() => { if (photoId) document.getElementById('photo-' + photoId)?.scrollIntoView({ behavior: 'smooth' }); }, [photoId, photos]);
  async function postComment(event, id) {
    event.preventDefault();
    const text = comments[id]?.trim();
    if (!text) return setError('Comment cannot be empty.');
    setSending(id); setError('');
    try {
      await api('/commentsOfPhoto/' + id, { method: 'POST', body: JSON.stringify({ comment: text }) });
      setComments({ ...comments, [id]: '' });
      onChanged();
    } catch (err) { setError(err.message); }
    finally { setSending(''); }
  }
  return <><div className="page-heading"><span className="eyebrow">GALLERY</span><h1>{owner ? fullName(owner) + "'s photos" : 'Photos'}</h1>
    <p className="muted">A collection of moments and conversations.</p></div>
    {error && <p className="alert" role="alert">{error}</p>}
    {photos.length === 0 && !error && <p className="empty panel">No photos yet.</p>}
    <div className="photo-grid">{photos.map(photo => <article id={'photo-' + photo._id} className="photo-card panel" key={photo._id}>
      <img className="photo-image" src={imageUrl(photo.file_name)} alt={'Photo by ' + (owner ? fullName(owner) : 'user')} />
      <div className="photo-content"><div className="photo-meta"><span className="eyebrow">PHOTO</span><span>{dateText(photo.date_time)}</span></div>
        <h3>Comments <span className="comment-count">{photo.comments.length}</span></h3>
        {photo.comments.length === 0 && <p className="muted">Be the first to comment.</p>}
        {photo.comments.map(c => <div className="comment" key={c._id}>
          <span className="avatar small">{c.user ? c.user.first_name[0] : '?'}</span>
          <div><a href={c.user ? `#/users/${c.user._id}` : '#/'}><b>{c.user ? fullName(c.user) : 'Unknown user'}</b></a>
            <time>{dateText(c.date_time)}</time><p>{c.comment}</p></div>
        </div>)}
        <form className="comment-form" onSubmit={event => postComment(event, photo._id)}>
          <input value={comments[photo._id] || ''} onChange={event => setComments({ ...comments, [photo._id]: event.target.value })} placeholder="Write a comment…" aria-label="Comment" />
          <button className="primary" disabled={sending === photo._id}>Post</button>
        </form>
      </div>
    </article>)}</div>
  </>;
}

function Comments({ userId }) {
  const [items, setItems] = useState([]);
  const [owner, setOwner] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/user/' + userId + '/comments'), api('/user/' + userId)])
      .then(([list, user]) => { setItems(list); setOwner(user); }).catch(err => setError(err.message));
  }, [userId]);
  return <><div className="page-heading"><span className="eyebrow">CONVERSATIONS</span>
    <h1>{owner ? fullName(owner) + "'s comments" : 'Comments'}</h1></div>
    {error && <p className="alert">{error}</p>}
    {!items.length && !error && <p className="empty panel">No comments yet.</p>}
    {items.map(item => <a className="comment-link panel" key={item._id} href={`#/photos/${item.photo.user_id}/${item.photo._id}`}>
      <img src={imageUrl(item.photo.file_name)} alt="" /><span><b>{item.comment}</b><small>{dateText(item.date_time)} · View photo →</small></span>
    </a>)}
  </>;
}

function App() {
  const [route, setRoute] = useState(window.location.hash);
  const [me, setMe] = useState(null);
  const [checking, setChecking] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [message, setMessage] = useState('');
  const uploadRef = useRef(null);
  useEffect(() => {
    const update = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', update);
    api('/admin/me').then(setMe).catch(() => setMe(null)).finally(() => setChecking(false));
    return () => window.removeEventListener('hashchange', update);
  }, []);
  const [view, userId, photoId] = route.replace(/^#\/?/, '').split('/');
  function onLogin(user) { setMe(user); setMessage(''); window.location.hash = '#/users/' + user._id; }
  async function logout() {
    try { await api('/admin/logout', { method: 'POST' }); setMe(null); window.location.hash = '#/'; }
    catch (err) { setMessage(err.message); }
  }
  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('photo', file);
    try {
      await api('/photos/new', { method: 'POST', body });
      setRefresh(value => value + 1);
      setMessage('Photo added successfully.');
      window.location.hash = '#/photos/' + me._id;
    } catch (err) { setMessage(err.message); }
    event.target.value = '';
  }
  if (checking) return <div className="loading">Loading PhotoShare…</div>;
  return <><header className="topbar"><a className="brand" href={me ? '#/users/' + me._id : '#/'}><span className="brand-mark">✦</span> PhotoShare</a>
    <div className="top-actions">{me ? <><span className="hello">Hi {me.first_name}</span>
      <input ref={uploadRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={uploadPhoto} />
      <button className="primary" onClick={() => uploadRef.current?.click()}>+ Add Photo</button>
      <button className="secondary" onClick={logout}>Logout</button></> : <span className="hello">Please Login</span>}</div>
  </header>
  {!me ? <LoginRegister onLogin={onLogin} /> : <div className="app-layout">
    <Sidebar selectedId={userId} refresh={refresh} />
    <main>{message && <p className="success" role="status">{message}</p>}
      {view === 'users' && userId ? <Profile userId={userId} /> :
       view === 'photos' && userId ? <Photos userId={userId} photoId={photoId} refresh={refresh} onChanged={() => setRefresh(value => value + 1)} /> :
       view === 'comments' && userId ? <Comments userId={userId} /> :
       <div className="welcome panel"><span className="eyebrow">WELCOME TO PHOTOSHARE</span>
         <h1>Hello, {me.first_name}.</h1><p>Choose a person to explore photos and leave comments.</p>
         <a className="primary button-link" href={'#/photos/' + me._id}>View my photos</a>
       </div>}</main>
  </div>}</>;
}

createRoot(document.getElementById('root')).render(<App />);


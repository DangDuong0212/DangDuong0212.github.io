import React, { useEffect, useState } from 'react';
import useModel from '../../lib/useModel.js';
import fetchModel, { imageUrl } from '../../lib/fetchModelData.js';
import ModelState from '../ModelState.js';

const formatDate = (date) => new Date(date).toLocaleString();
export default function UserPhotos({ userId, photoId, refresh, onChanged }) {
  const state = useModel(`/photosOfUser/${encodeURIComponent(userId)}`, refresh);
  const [text, setText] = useState({});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(null);
  async function addComment(event, id) {
    event.preventDefault();
    const comment = text[id]?.trim();
    if (!comment) return setError('Comment cannot be empty.');
    setError('');
    setSending(id);
    try {
      await fetchModel(`/commentsOfPhoto/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment }),
      });
      setText((current) => ({ ...current, [id]: '' }));
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(null);
    }
  }
  useEffect(() => {
    if (!state.loading && state.data && photoId)
      document.getElementById(`photo-${photoId}`)?.scrollIntoView({ block: 'start' });
  }, [state.loading, state.data, photoId]);
  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">PHOTO GALLERY</p>
          <h1>Photos</h1>
        </div>
        <a href={`#/users/${userId}`}>Back to profile</a>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <ModelState state={state}>
        {(photos) => (
          <>
            {!photos.length && <p className="panel muted">This user has no photos.</p>}
            {photoId && !photos.some((p) => p._id === photoId) && (
              <p role="alert" className="error">
                Photo not found.
              </p>
            )}
            {photos.map((photo) => (
              <article
                id={`photo-${photo._id}`}
                key={photo._id}
                className={`panel photo-card ${photoId === photo._id ? 'focused' : ''}`}
              >
                <img
                  className="photo"
                  src={imageUrl(photo.file_name)}
                  alt={photo.file_name}
                />
                <p className="muted">Posted {formatDate(photo.date_time)}</p>
                <h2>Comments ({photo.comments.length})</h2>
                {!photo.comments.length && <p className="muted">No comments yet.</p>}
                {photo.comments.map((c) => (
                  <div className="comment" key={c._id}>
                    {c.user ? (
                      <a href={`#/users/${c.user._id}`} className="author">
                        {c.user.first_name} {c.user.last_name}
                      </a>
                    ) : (
                      <strong>Unknown user</strong>
                    )}
                    <span className="muted date">{formatDate(c.date_time)}</span>
                    <p>{c.comment}</p>
                  </div>
                ))}
                <form
                  className="comment-form"
                  onSubmit={(event) => addComment(event, photo._id)}
                >
                  <input
                    aria-label="Comment"
                    placeholder="Write a comment…"
                    value={text[photo._id] || ''}
                    onChange={(event) =>
                      setText((current) => ({
                        ...current,
                        [photo._id]: event.target.value,
                      }))
                    }
                  />
                  <button className="primary" disabled={sending === photo._id}>
                    Post
                  </button>
                </form>
              </article>
            ))}
          </>
        )}
      </ModelState>
    </section>
  );
}

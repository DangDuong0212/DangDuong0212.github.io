import React from 'react';
import useModel from '../../lib/useModel.js';
import { imageUrl } from '../../lib/fetchModelData.js';
import ModelState from '../ModelState.js';

export default function UserComments({ userId, refresh }) {
  const state = useModel(`/user/${encodeURIComponent(userId)}/comments`, refresh);
  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">SOCIAL ACTIVITY</p>
          <h1>Authored comments</h1>
        </div>
        <a href={`#/users/${userId}`}>Back to profile</a>
      </div>
      <ModelState state={state}>
        {(comments) => (
          <>
            {!comments.length && (
              <p className="panel muted">This user has not authored any comments.</p>
            )}
            {comments.map((c) => (
              <a
                key={c._id}
                className="panel comment-link"
                href={`#/photos/${c.photo.user_id}/${c.photo._id}`}
              >
                <img
                  src={imageUrl(c.photo.file_name)}
                  alt={`Photo: ${c.photo.file_name}`}
                />
                <div>
                  <p>{c.comment}</p>
                  <small className="muted">
                    {new Date(c.date_time).toLocaleString()}
                  </small>
                </div>
              </a>
            ))}
          </>
        )}
      </ModelState>
    </section>
  );
}

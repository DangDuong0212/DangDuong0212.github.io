import React from 'react';
import useModel from '../../lib/useModel.js';
import ModelState from '../ModelState.js';

export default function UserDetail({ userId }) {
  const state = useModel(`/user/${encodeURIComponent(userId)}`);
  return (
    <ModelState state={state}>
      {(user) => (
        <section className="panel">
          <p className="eyebrow">USER PROFILE</p>
          <h1>
            {user.first_name} {user.last_name}
          </h1>
          <dl>
            <dt>Location</dt>
            <dd>{user.location}</dd>
            <dt>Occupation</dt>
            <dd>{user.occupation}</dd>
            <dt>Description</dt>
            <dd>{user.description}</dd>
          </dl>
          <div className="actions">
            <a className="primary" href={`#/photos/${user._id}`}>
              View photos
            </a>
            <a className="secondary" href={`#/comments/${user._id}`}>
              View comments
            </a>
            <a className="secondary" href={`#/posts/${user._id}`}>
              View posts
            </a>
            <a className="secondary" href={`#/videos/${user._id}`}>
              View videos
            </a>
          </div>
        </section>
      )}
    </ModelState>
  );
}

import React from 'react';
import useModel from '../../lib/useModel.js';
import ModelState from '../ModelState.js';

export default function UserList({ selectedId, refresh }) {
  const users = useModel('/user/list', refresh);
  const counts = useModel('/user/counts', refresh);
  const countMap = new Map((counts.data || []).map((x) => [x._id, x]));
  return (
    <aside className="sidebar">
      <h2>People</h2>
      <p className="legend">
        <span className="dot green" /> Photos <span className="dot red" /> Comments
      </p>
      {counts.error && (
        <p role="alert" className="error">
          Counts: {counts.error}
        </p>
      )}
      <ModelState state={users}>
        {(data) => (
          <nav aria-label="Users">
            {data.map((user) => {
              const count = countMap.get(user._id);
              const name = `${user.first_name} ${user.last_name}`;
              return (
                <div
                  key={user._id}
                  className={`user-row ${selectedId === user._id ? 'selected' : ''}`}
                >
                  <a className="user-name" href={`#/users/${user._id}`}>
                    {name}
                  </a>
                  <a
                    className="bubble green"
                    title={`${name}: photos`}
                    aria-label={`${name}: ${count?.photo_count ?? 'unknown'} photos`}
                    href={`#/photos/${user._id}`}
                  >
                    {count?.photo_count ?? '…'}
                  </a>
                  <a
                    className="bubble red"
                    title={`${name}: authored comments`}
                    aria-label={`${name}: ${count?.comment_count ?? 'unknown'} comments`}
                    href={`#/comments/${user._id}`}
                  >
                    {count?.comment_count ?? '…'}
                  </a>
                </div>
              );
            })}
          </nav>
        )}
      </ModelState>
    </aside>
  );
}

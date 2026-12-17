import React from 'react';
import useModel from '../../lib/useModel.js';
import ModelState from '../ModelState.js';
import { imageUrl } from '../../lib/fetchModelData.js';

export default function UserPosts({ userId, refresh }) {
  const state = useModel(`/postsOfUser/${encodeURIComponent(userId)}`, refresh);

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">USER POSTS</p>
          <h1>Posts</h1>
        </div>
        <a href={`#/users/${userId}`}>Back to profile</a>
      </div>
      <ModelState state={state}>
        {(posts) =>
          posts.length === 0 ? (
            <p className="panel muted">This user has no posts.</p>
          ) : (
            posts.map((post) => (
              <article className="panel" key={post._id}>
                <img className="photo" src={imageUrl(post.file_name)} alt="Post" />
                <p className="muted">Posted {new Date(post.date_time).toLocaleString()}</p>
                <p>{post.comments.length} comments</p>
                <a href={`#/photos/${userId}/${post._id}`}>View details</a>
              </article>
            ))
          )
        }
      </ModelState>
    </section>
  );
}

import React from 'react';
import useModel from '../../lib/useModel.js';
import ModelState from '../ModelState.js';

export default function UserVideos({ userId, refresh }) {
  const state = useModel(`/videosOfUser/${encodeURIComponent(userId)}`, refresh);

  return (
    <section>
      <div className="section-head">
        <div>
          <p className="eyebrow">USER VIDEOS</p>
          <h1>Videos</h1>
        </div>
        <a href={`#/users/${userId}`}>Back to profile</a>
      </div>
      <ModelState state={state}>
        {(videos) =>
          videos.length === 0 ? (
            <p className="panel muted">This user has no videos.</p>
          ) : (
            videos.map((video) => (
              <article className="panel" key={video._id}>
                <video
                  controls
                  className="photo"
                  src={`/videos/${encodeURIComponent(video.file_name)}`}
                >
                  Your browser cannot play this video.
                </video>
                <p className="muted">
                  Posted {new Date(video.date_time).toLocaleString()}
                </p>
              </article>
            ))
          )
        }
      </ModelState>
    </section>
  );
}

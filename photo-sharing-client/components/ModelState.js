import React from 'react';
export default function ModelState({ state, children }) {
  if (state.loading)
    return (
      <p role="status" className="muted">
        Loading...
      </p>
    );
  if (state.error)
    return (
      <p role="alert" className="error">
        {state.error}
      </p>
    );
  return children(state.data);
}

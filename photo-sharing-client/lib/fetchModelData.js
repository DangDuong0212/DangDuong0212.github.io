const API_URL = (import.meta.env?.VITE_API_URL || '').replace(/\/$/, '');

// Returns the parsed JSON model; rejects on HTTP or network errors.
export default async function fetchModel(url, options = {}) {
  const endpoint = url.startsWith('/') ? url : `/${url}`;
  const response = await fetch(`${API_URL || '/api'}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: { Accept: 'application/json', ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(
      body.message || body.error || `HTTP ${response.status}: ${response.statusText}`,
    );
  }
  return response.json();
}
export { fetchModel };
export const imageUrl = (fileName) => `${API_URL}/images/${encodeURIComponent(fileName)}`;

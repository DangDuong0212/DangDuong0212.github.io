import { useEffect, useState } from 'react';
import fetchModel from './fetchModelData.js';

export default function useModel(url, refreshKey = 0) {
  const [state, setState] = useState({
    url: null,
    data: null,
    error: null,
    loading: true,
  });
  useEffect(() => {
    const controller = new AbortController();
    setState({ url, data: null, error: null, loading: true });
    fetchModel(url, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted)
          setState({ url, data, error: null, loading: false });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ url, data: null, error: error.message, loading: false });
      });
    return () => controller.abort();
  }, [url, refreshKey]);
  return state.url === url ? state : { data: null, error: null, loading: true };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage, hostHeaders } from './api';

// Calls `fn` now and every `ms` while the tab is visible; refreshes as soon as the tab comes back.
export function usePolling(fn, ms, deps, enabled = true) {
  const saved = useRef(fn);
  saved.current = fn;

  useEffect(() => {
    if (!enabled) return undefined;
    const runIfVisible = () => {
      if (document.visibilityState === 'visible') saved.current();
    };
    saved.current();
    const id = setInterval(runIfVisible, ms);
    document.addEventListener('visibilitychange', runIfVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', runIfVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, enabled, ...deps]);
}

// Live room state. error is null, { kind: 'notfound' } or { kind: 'network', message }.
export function useRoom(code, { voter, enabled = true } = {}) {
  const [room, setRoom] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(
    () =>
      api
        .get(`/rooms/${code}/`, { params: voter ? { voter } : {}, headers: hostHeaders(code) })
        .then(({ data }) => {
          setRoom(data);
          setError(null);
        })
        .catch((err) =>
          setError(err?.response?.status === 404 ? { kind: 'notfound' } : { kind: 'network', message: errorMessage(err) })
        ),
    [code, voter]
  );

  usePolling(load, 2500, [load], enabled);
  return { room, setRoom, error, reload: load };
}

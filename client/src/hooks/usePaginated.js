import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../services/api';

// Reusable paginated list (feed, profile grid, notifications, admin tables).
// fetcher(page) must resolve to { items, hasMore }. The list reloads when `deps` change.
export default function usePaginated(fetcher, deps = []) {
  const [state, setState] = useState({ items: [], page: 0, hasMore: false, loading: true, loadingMore: false, error: '' });
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const requestRef = useRef(0);

  const load = useCallback(async (page) => {
    const requestId = ++requestRef.current;
    setState((s) => ({ ...s, loading: page === 1, loadingMore: page > 1, error: '' }));
    try {
      const { items, hasMore } = await fetcherRef.current(page);
      if (requestId !== requestRef.current) return; // a newer request replaced this one
      setState((s) => ({ items: page === 1 ? items : [...s.items, ...items], page, hasMore, loading: false, loadingMore: false, error: '' }));
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setState((s) => ({ ...s, loading: false, loadingMore: false, error: getErrorMessage(err) }));
    }
  }, []);

  useEffect(() => { load(1); }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = useCallback(() => load(state.page + 1), [load, state.page]);
  const reload = useCallback(() => load(1), [load]);
  const setItems = useCallback((updater) => setState((s) => ({ ...s, items: typeof updater === 'function' ? updater(s.items) : updater })), []);

  return { ...state, loadMore, reload, setItems };
}

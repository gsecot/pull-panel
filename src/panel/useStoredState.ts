import { useEffect, useState } from "react";
import { type Cache, EMPTY_CACHE, getCache, getToken } from "../lib/storage";

// Mirrors the background's view of the world: the panel only renders what the
// service worker has stored, and re-renders when it stores something new.
export function useStoredState(): {
	loading: boolean;
	connected: boolean;
	cache: Cache;
} {
	const [loading, setLoading] = useState(true);
	const [connected, setConnected] = useState(false);
	const [cache, setCache] = useState<Cache>(EMPTY_CACHE);

	useEffect(() => {
		const load = async () => {
			const [token, stored] = await Promise.all([getToken(), getCache()]);
			setConnected(token !== null);
			setCache(stored);
			setLoading(false);
		};
		void load();
		const onChanged = (
			changes: Record<string, chrome.storage.StorageChange>,
			area: string,
		) => {
			if (area === "local" && (changes.token || changes.cache)) void load();
		};
		chrome.storage.onChanged.addListener(onChanged);
		return () => chrome.storage.onChanged.removeListener(onChanged);
	}, []);

	return { loading, connected, cache };
}

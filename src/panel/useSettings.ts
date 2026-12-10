import { useEffect, useState } from "react";
import { getSettings, type Settings } from "../lib/storage";

export function useSettings(): Settings | null {
	const [settings, setSettings] = useState<Settings | null>(null);

	useEffect(() => {
		const load = () => void getSettings().then(setSettings);
		load();
		const onChanged = (_changes: unknown, area: string) => {
			if (area === "sync") load();
		};
		chrome.storage.onChanged.addListener(onChanged);
		return () => chrome.storage.onChanged.removeListener(onChanged);
	}, []);

	return settings;
}

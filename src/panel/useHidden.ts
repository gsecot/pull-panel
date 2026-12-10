import { useEffect, useState } from "react";
import { getHidden, type HiddenPull, touchesHidden } from "../lib/hidden";

export function useHidden(): HiddenPull[] {
	const [hidden, setHidden] = useState<HiddenPull[]>([]);

	useEffect(() => {
		const load = () => void getHidden().then(setHidden);
		load();
		const onChanged = (changes: Record<string, unknown>, area: string) => {
			if (area === "sync" && touchesHidden(changes)) load();
		};
		chrome.storage.onChanged.addListener(onChanged);
		return () => chrome.storage.onChanged.removeListener(onChanged);
	}, []);

	return hidden;
}

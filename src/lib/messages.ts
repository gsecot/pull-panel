export type Message = { type: "refresh" };

export function requestRefresh(): Promise<void> {
	return chrome.runtime.sendMessage({ type: "refresh" } satisfies Message);
}

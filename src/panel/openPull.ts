import { isGitHubUrl } from "../lib/github";

// Focuses the pull request's tab when it is already open, otherwise opens it in
// a new focused tab; with Cmd/Ctrl held it opens in a new window instead.
export async function openPull(url: string, newWindow: boolean): Promise<void> {
	if (!isGitHubUrl(url)) return;
	if (newWindow) {
		await chrome.windows.create({ url });
		return;
	}
	const [existing] = await chrome.tabs.query({
		url: [url, `${url}/*`, `${url}?*`],
	});
	if (existing?.id !== undefined) {
		await chrome.tabs.update(existing.id, { active: true });
		await chrome.windows.update(existing.windowId, { focused: true });
		return;
	}
	await chrome.tabs.create({ url, active: true });
}

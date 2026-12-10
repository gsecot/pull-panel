import type { PullRequest } from "./pulls";

// Pull requests the user chose to hide, such as drafts kept open forever as code
// examples. Each one is its own sync key: a single array would hit the 8 KB
// per-item quota of chrome.storage.sync after a few dozen entries.
export const HIDDEN_PREFIX = "hidden:";

export interface HiddenPull {
	id: string;
	title: string;
	repo: string;
	number: number;
	url: string;
	hiddenAt: string;
}

export function toHidden(pull: PullRequest, now = new Date()): HiddenPull {
	return {
		id: pull.id,
		title: pull.title,
		repo: pull.repo,
		number: pull.number,
		url: pull.url,
		hiddenAt: now.toISOString(),
	};
}

export function hiddenFromStorage(
	items: Record<string, unknown>,
): HiddenPull[] {
	return Object.entries(items)
		.filter(([key]) => key.startsWith(HIDDEN_PREFIX))
		.map(([, value]) => value as HiddenPull)
		.sort((a, b) => b.hiddenAt.localeCompare(a.hiddenAt));
}

export function touchesHidden(changes: Record<string, unknown>): boolean {
	return Object.keys(changes).some((key) => key.startsWith(HIDDEN_PREFIX));
}

export function withoutHidden(
	pulls: PullRequest[],
	hiddenIds: ReadonlySet<string>,
): PullRequest[] {
	return pulls.filter((pull) => !hiddenIds.has(pull.id));
}

export async function getHidden(): Promise<HiddenPull[]> {
	return hiddenFromStorage(await chrome.storage.sync.get(null));
}

export async function hidePull(pull: PullRequest): Promise<void> {
	await chrome.storage.sync.set({ [HIDDEN_PREFIX + pull.id]: toHidden(pull) });
}

export async function unhidePull(id: string): Promise<void> {
	await chrome.storage.sync.remove(HIDDEN_PREFIX + id);
}

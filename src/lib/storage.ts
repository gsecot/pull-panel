import type { TokenSet } from "./auth";
import type { FetchError, Filters } from "./github";
import type { Snapshot } from "./pulls";

export const DEFAULT_POLL_MINUTES = 5;
export const MIN_POLL_MINUTES = 1;
export const MAX_POLL_MINUTES = 60;
export const DEFAULT_TEXT_SIZE = 15;
export const MIN_TEXT_SIZE = 12;
export const MAX_TEXT_SIZE = 20;

export interface Settings extends Filters {
	pollMinutes: number;
	groupByRepo: boolean;
	// Base font size of the panel, in pixels.
	textSize: number;
}

export interface Cache {
	snapshot: Snapshot | null;
	fetchedAt: string | null;
	error: FetchError | null;
	ssoBlockedOrgs: string[];
	// When the panel was last opened: pull requests updated after it are unread.
	lastSeenAt: string | null;
}

export const EMPTY_CACHE: Cache = {
	snapshot: null,
	fetchedAt: null,
	error: null,
	ssoBlockedOrgs: [],
	lastSeenAt: null,
};

// Tokens stay in local storage: sync storage would copy them to every device.
// The access token keeps its own key, which the panel watches to know whether
// it is connected; refresh details live beside it.
export async function getToken(): Promise<string | null> {
	const { token } = await chrome.storage.local.get("token");
	return typeof token === "string" ? token : null;
}

export async function getTokens(): Promise<TokenSet | null> {
	const { token, tokenMeta } = await chrome.storage.local.get([
		"token",
		"tokenMeta",
	]);
	if (typeof token !== "string") return null;
	return {
		accessToken: token,
		...(tokenMeta as Omit<TokenSet, "accessToken"> | undefined),
	};
}

export async function setTokens(tokens: TokenSet | null): Promise<void> {
	if (!tokens) {
		await chrome.storage.local.remove(["token", "tokenMeta", "cache"]);
		return;
	}
	const { accessToken, ...tokenMeta } = tokens;
	await chrome.storage.local.set({ token: accessToken, tokenMeta });
}

export async function getCache(): Promise<Cache> {
	const { cache } = await chrome.storage.local.get("cache");
	const stored = { ...EMPTY_CACHE, ...(cache as Partial<Cache> | undefined) };
	// Snapshots written before sections existed would crash the panel: drop them
	// and let the next refresh replace them.
	if (stored.snapshot && !("sections" in stored.snapshot))
		stored.snapshot = null;
	return stored;
}

export async function updateCache(patch: Partial<Cache>): Promise<Cache> {
	const cache = { ...(await getCache()), ...patch };
	await chrome.storage.local.set({ cache });
	return cache;
}

export function clampPollMinutes(value: number): number {
	if (!Number.isFinite(value)) return DEFAULT_POLL_MINUTES;
	return Math.min(
		MAX_POLL_MINUTES,
		Math.max(MIN_POLL_MINUTES, Math.round(value)),
	);
}

// Accepts "acme, octo-org" or one per line; keeps valid GitHub owner names only,
// since an invalid one would make the whole search fail.
export function normalizeOrgs(input: string | string[]): string[] {
	const parts = Array.isArray(input) ? input : input.split(/[\s,]+/);
	const valid = parts
		.map((part) => part.trim().replace(/^@/, "").toLowerCase())
		.filter((part) => /^[a-z0-9](?:[a-z0-9-]{0,38})$/.test(part));
	return [...new Set(valid)];
}

export function clampTextSize(value: number): number {
	if (!Number.isFinite(value)) return DEFAULT_TEXT_SIZE;
	return Math.min(MAX_TEXT_SIZE, Math.max(MIN_TEXT_SIZE, Math.round(value)));
}

export async function getSettings(): Promise<Settings> {
	const stored = await chrome.storage.sync.get([
		"pollMinutes",
		"orgs",
		"hideReviewDrafts",
		"groupByRepo",
		"textSize",
	]);
	return {
		pollMinutes: clampPollMinutes(
			Number(stored.pollMinutes ?? DEFAULT_POLL_MINUTES),
		),
		orgs: Array.isArray(stored.orgs)
			? normalizeOrgs(stored.orgs as string[])
			: [],
		hideReviewDrafts: stored.hideReviewDrafts === true,
		groupByRepo: stored.groupByRepo !== false,
		textSize: clampTextSize(Number(stored.textSize ?? DEFAULT_TEXT_SIZE)),
	};
}

export async function setSettings(patch: Partial<Settings>): Promise<void> {
	const values: Record<string, unknown> = {};
	if (patch.pollMinutes !== undefined)
		values.pollMinutes = clampPollMinutes(patch.pollMinutes);
	if (patch.orgs !== undefined) values.orgs = normalizeOrgs(patch.orgs);
	if (patch.hideReviewDrafts !== undefined)
		values.hideReviewDrafts = patch.hideReviewDrafts;
	if (patch.groupByRepo !== undefined) values.groupByRepo = patch.groupByRepo;
	if (patch.textSize !== undefined)
		values.textSize = clampTextSize(patch.textSize);
	await chrome.storage.sync.set(values);
}

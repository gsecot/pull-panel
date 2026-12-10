import {
	BadRefreshTokenError,
	needsRefresh,
	refreshTokens,
	type TokenSet,
} from "../lib/auth";
import { GITHUB_CLIENT_ID } from "../lib/config";
import { type FetchResult, fetchPullLists, GitHubError } from "../lib/github";
import { getHidden, touchesHidden, withoutHidden } from "../lib/hidden";
import type { Message } from "../lib/messages";
import {
	getCache,
	getSettings,
	getTokens,
	setTokens,
	updateCache,
} from "../lib/storage";
import { badgeText } from "../lib/unread";

const ALARM = "poll";

async function updateBadge(): Promise<void> {
	const [{ snapshot }, hidden] = await Promise.all([getCache(), getHidden()]);
	const hiddenIds = new Set(hidden.map((pull) => pull.id));
	const reviews = snapshot
		? withoutHidden(snapshot.sections.reviewRequested, hiddenIds)
		: null;
	await chrome.action.setBadgeBackgroundColor({ color: "#1f6feb" });
	await chrome.action.setBadgeText({
		text: badgeText(reviews?.length ?? null),
	});
}

let inFlight: Promise<void> | null = null;

// Swaps the refresh token for a new pair and stores it at once: the old pair
// stops working as soon as GitHub answers. A refresh token that is expired or
// already used means the user has to sign in again.
async function renew(tokens: TokenSet): Promise<TokenSet> {
	if (!tokens.refreshToken) throw new GitHubError({ kind: "unauthorized" });
	try {
		const renewed = await refreshTokens(GITHUB_CLIENT_ID, tokens.refreshToken);
		await setTokens(renewed);
		return renewed;
	} catch (error) {
		if (error instanceof BadRefreshTokenError)
			throw new GitHubError({ kind: "unauthorized" });
		throw new GitHubError({ kind: "network", message: String(error) });
	}
}

async function doRefresh(): Promise<void> {
	let tokens = await getTokens();
	if (!tokens) {
		await updateBadge();
		return;
	}
	try {
		const { orgs, hideReviewDrafts } = await getSettings();
		const filters = { orgs, hideReviewDrafts };
		if (needsRefresh(tokens)) tokens = await renew(tokens);

		let result: FetchResult;
		try {
			result = await fetchPullLists(tokens.accessToken, filters);
		} catch (error) {
			// The token can die before its recorded expiry (clock skew, or a stale
			// expiry from an earlier install): renew once and retry.
			const unauthorized =
				error instanceof GitHubError && error.error.kind === "unauthorized";
			if (!unauthorized || !tokens.refreshToken) throw error;
			tokens = await renew(tokens);
			result = await fetchPullLists(tokens.accessToken, filters);
		}

		await updateCache({
			snapshot: result.snapshot,
			ssoBlockedOrgs: result.ssoBlockedOrgs,
			fetchedAt: new Date().toISOString(),
			error: null,
		});
	} catch (error) {
		const fetchError =
			error instanceof GitHubError
				? error.error
				: { kind: "unexpected" as const, message: String(error) };
		// A revoked token, or one that can no longer be renewed, sends the panel
		// back to the connect screen; any other failure keeps the last good lists
		// on screen, marked as stale.
		if (fetchError.kind === "unauthorized") await setTokens(null);
		else await updateCache({ error: fetchError });
	}
	await updateBadge();
}

// Collapses concurrent triggers (alarm, manual refresh, sign-in) into one request.
function refresh(): Promise<void> {
	inFlight ??= doRefresh().finally(() => {
		inFlight = null;
	});
	return inFlight;
}

async function schedule(): Promise<void> {
	const { pollMinutes } = await getSettings();
	await chrome.alarms.create(ALARM, {
		periodInMinutes: pollMinutes,
		delayInMinutes: pollMinutes,
	});
}

chrome.runtime.onInstalled.addListener(() => {
	void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
	void schedule();
	void refresh();
});

chrome.runtime.onStartup.addListener(() => {
	void schedule();
	void refresh();
});

chrome.alarms.onAlarm.addListener((alarm) => {
	if (alarm.name === ALARM) void refresh();
});

chrome.storage.onChanged.addListener((changes, area) => {
	if (area === "sync" && changes.pollMinutes) void schedule();
	// A filter change makes the cached lists wrong, so fetch again right away.
	if (area === "sync" && (changes.orgs || changes.hideReviewDrafts))
		void refresh();
	if (area === "sync" && touchesHidden(changes)) void updateBadge();
	if (area === "local" && changes.token) {
		// Only a sign-in triggers a fetch; a renewed token replacing an old one
		// happens inside a refresh already.
		if (changes.token.newValue && !changes.token.oldValue) void refresh();
		else void updateBadge();
	}
});

chrome.runtime.onMessage.addListener(
	(message: Message, _sender, sendResponse) => {
		if (message.type === "refresh") {
			void refresh().then(() => sendResponse());
			return true;
		}
		return false;
	},
);

import {
	type PullListsData,
	pullListsData,
	type SectionId,
	type Snapshot,
	toSnapshot,
} from "./pulls";

const GRAPHQL_URL = "https://api.github.com/graphql";

const PULL_LISTS_QUERY = `
query PullLists($reviewRequested: String!, $authored: String!, $assigned: String!, $mentioned: String!) {
	viewer { login }
	reviewRequested: search(query: $reviewRequested, type: ISSUE, first: 50) { nodes { ...Pull } }
	authored: search(query: $authored, type: ISSUE, first: 50) { nodes { ...Pull } }
	assigned: search(query: $assigned, type: ISSUE, first: 50) { nodes { ...Pull } }
	mentioned: search(query: $mentioned, type: ISSUE, first: 50) { nodes { ...Pull } }
}
fragment Pull on PullRequest {
	id number title url isDraft updatedAt reviewDecision
	repository { nameWithOwner }
	author { login avatarUrl }
	commits(last: 1) { nodes { commit { statusCheckRollup { state } } } }
}`;

// Every link the panel opens comes from GitHub's responses or from synced
// storage; checking the origin keeps a tampered value from opening anything else.
export function isGitHubUrl(url: string): boolean {
	try {
		const parsed = new URL(url);
		return parsed.protocol === "https:" && parsed.hostname === "github.com";
	} catch {
		return false;
	}
}

export interface Filters {
	// Owners (organizations or users) to keep; empty keeps everything. Several
	// org: qualifiers are combined with OR by GitHub search.
	orgs: string[];
	hideReviewDrafts: boolean;
}

const BASE = "is:pr is:open archived:false";

// review-requested also matches requests made to a team the viewer belongs to;
// GitHub drops the request once the viewer has submitted a review. Assigned and
// Mentioned leave out the viewer's own pull requests, which people often assign
// to themselves and which already appear under My PRs.
export function buildQueries({
	orgs,
	hideReviewDrafts,
}: Filters): Record<SectionId, string> {
	const scope = orgs.map((org) => `org:${org}`).join(" ");
	const query = (...terms: string[]) =>
		[BASE, ...terms, scope, "sort:updated-desc"].filter(Boolean).join(" ");
	return {
		reviewRequested: query(
			"review-requested:@me",
			hideReviewDrafts ? "draft:false" : "",
		),
		authored: query("author:@me"),
		assigned: query("assignee:@me", "-author:@me"),
		mentioned: query("mentions:@me", "-author:@me"),
	};
}

export type FetchError =
	| { kind: "unauthorized" }
	| { kind: "rate_limited"; resetAt: string | null }
	| { kind: "network"; message: string }
	| { kind: "unexpected"; message: string };

export interface FetchResult {
	snapshot: Snapshot;
	// Organizations whose SAML SSO has not been authorized for this token: their
	// pull requests are silently missing from the search results.
	ssoBlockedOrgs: string[];
}

export class GitHubError extends Error {
	constructor(readonly error: FetchError) {
		super(error.kind);
	}
}

export function parseSsoHeader(header: string | null): string[] {
	if (!header) return [];
	const match = header.match(/organizations=([^;]+)/);
	return match?.[1]
		? match[1]
				.split(",")
				.map((org) => org.trim())
				.filter(Boolean)
		: [];
}

export async function fetchPullLists(
	token: string,
	filters: Filters,
	fetchImpl: typeof fetch = fetch,
): Promise<FetchResult> {
	let response: Response;
	try {
		response = await fetchImpl(GRAPHQL_URL, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				query: PULL_LISTS_QUERY,
				variables: buildQueries(filters),
			}),
		});
	} catch (error) {
		throw new GitHubError({ kind: "network", message: String(error) });
	}

	if (response.status === 401) throw new GitHubError({ kind: "unauthorized" });
	if (response.status === 403 || response.status === 429) {
		if (
			response.headers.get("x-ratelimit-remaining") === "0" ||
			response.status === 429
		) {
			const reset = response.headers.get("x-ratelimit-reset");
			throw new GitHubError({
				kind: "rate_limited",
				resetAt: reset ? new Date(Number(reset) * 1000).toISOString() : null,
			});
		}
	}
	if (!response.ok) {
		throw new GitHubError({
			kind: "unexpected",
			message: `HTTP ${response.status}`,
		});
	}

	const body = (await response.json()) as {
		data?: unknown;
		errors?: { message: string }[];
	};
	const parsed = pullListsData.safeParse(body.data);
	if (!parsed.success) {
		const message =
			body.errors?.map((e) => e.message).join("; ") ?? parsed.error.message;
		throw new GitHubError({ kind: "unexpected", message });
	}

	return {
		snapshot: toSnapshot(parsed.data satisfies PullListsData),
		ssoBlockedOrgs: parseSsoHeader(response.headers.get("x-github-sso")),
	};
}

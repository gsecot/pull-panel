import { describe, expect, it } from "vitest";
import {
	buildQueries,
	type FetchError,
	fetchPullLists,
	GitHubError,
	isGitHubUrl,
	parseSsoHeader,
} from "./github";

const noFilters = { orgs: [], hideReviewDrafts: false };

const data = {
	viewer: { login: "gsecot" },
	reviewRequested: { nodes: [] },
	authored: { nodes: [] },
	assigned: { nodes: [] },
	mentioned: { nodes: [] },
};

function respond(
	status: number,
	body: unknown,
	headers: Record<string, string> = {},
): typeof fetch {
	return async () => new Response(JSON.stringify(body), { status, headers });
}

async function failure(fetchImpl: typeof fetch): Promise<FetchError> {
	try {
		await fetchPullLists("token", noFilters, fetchImpl);
	} catch (error) {
		if (error instanceof GitHubError) return error.error;
		throw error;
	}
	throw new Error("expected fetchPullLists to fail");
}

describe("fetchPullLists", () => {
	it("returns the snapshot and the organizations blocked by SSO", async () => {
		const result = await fetchPullLists(
			"token",
			noFilters,
			respond(
				200,
				{ data },
				{ "X-GitHub-SSO": "partial-results; organizations=21955855,20582480" },
			),
		);
		expect(result.snapshot.viewer).toBe("gsecot");
		expect(result.ssoBlockedOrgs).toEqual(["21955855", "20582480"]);
	});

	it("reports a rejected token as unauthorized", async () => {
		expect(await failure(respond(401, {}))).toEqual({ kind: "unauthorized" });
	});

	it("reports an exhausted rate limit with its reset time", async () => {
		const error = await failure(
			respond(
				403,
				{},
				{ "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1796290000" },
			),
		);
		expect(error).toEqual({
			kind: "rate_limited",
			resetAt: new Date(1796290000 * 1000).toISOString(),
		});
	});

	it("reports a failed request as a network error", async () => {
		const error = await failure(async () => {
			throw new TypeError("Failed to fetch");
		});
		expect(error.kind).toBe("network");
	});

	it("surfaces GraphQL errors when there is no data", async () => {
		const error = await failure(
			respond(200, { data: null, errors: [{ message: "Something broke" }] }),
		);
		expect(error).toEqual({ kind: "unexpected", message: "Something broke" });
	});
});

describe("parseSsoHeader", () => {
	it("returns nothing without the header", () => {
		expect(parseSsoHeader(null)).toEqual([]);
		expect(
			parseSsoHeader("required; url=https://github.com/orgs/acme/sso"),
		).toEqual([]);
	});
});

describe("buildQueries", () => {
	it("searches every section across all organizations by default", () => {
		expect(buildQueries(noFilters)).toEqual({
			reviewRequested:
				"is:pr is:open archived:false review-requested:@me sort:updated-desc",
			authored: "is:pr is:open archived:false author:@me sort:updated-desc",
			assigned:
				"is:pr is:open archived:false assignee:@me -author:@me sort:updated-desc",
			mentioned:
				"is:pr is:open archived:false mentions:@me -author:@me sort:updated-desc",
		});
	});

	it("scopes every section to the chosen organizations", () => {
		const queries = buildQueries({
			orgs: ["acme", "gsecot"],
			hideReviewDrafts: false,
		});
		for (const query of Object.values(queries)) {
			expect(query).toContain("org:acme org:gsecot");
		}
	});

	it("hides drafts from review requests only", () => {
		const queries = buildQueries({ orgs: [], hideReviewDrafts: true });
		expect(queries.reviewRequested).toContain("draft:false");
		expect(queries.authored).not.toContain("draft:false");
		expect(queries.assigned).not.toContain("draft:false");
		expect(queries.mentioned).not.toContain("draft:false");
	});
});

describe("isGitHubUrl", () => {
	it("accepts github.com over HTTPS", () => {
		expect(isGitHubUrl("https://github.com/acme/api/pull/1")).toBe(true);
	});

	it("rejects other hosts, schemes and malformed values", () => {
		expect(isGitHubUrl("https://github.com.evil.example/x")).toBe(false);
		expect(isGitHubUrl("http://github.com/acme/api/pull/1")).toBe(false);
		expect(isGitHubUrl("javascript:alert(1)")).toBe(false);
		expect(isGitHubUrl("not a url")).toBe(false);
	});
});

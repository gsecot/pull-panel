import { describe, expect, it } from "vitest";
import { pullListsData, toSnapshot } from "./pulls";

function node(overrides: Record<string, unknown> = {}) {
	return {
		id: "PR_1",
		number: 1,
		title: "Add things",
		url: "https://github.com/acme/app/pull/1",
		isDraft: false,
		updatedAt: "2026-12-01T10:00:00Z",
		reviewDecision: null,
		repository: { nameWithOwner: "acme/app" },
		author: { login: "octocat", avatarUrl: "https://avatars.example/octocat" },
		commits: {
			nodes: [{ commit: { statusCheckRollup: { state: "SUCCESS" } } }],
		},
		...overrides,
	};
}

function parse(reviewNodes: unknown[], authoredNodes: unknown[] = []) {
	return toSnapshot(
		pullListsData.parse({
			viewer: { login: "gsecot" },
			reviewRequested: { nodes: reviewNodes },
			authored: { nodes: authoredNodes },
			assigned: { nodes: [] },
			mentioned: { nodes: [] },
		}),
	);
}

describe("toSnapshot", () => {
	it("maps a pull request node to the panel model", () => {
		const snapshot = parse([
			node({ reviewDecision: "CHANGES_REQUESTED", isDraft: true }),
		]);
		expect(snapshot.viewer).toBe("gsecot");
		expect(snapshot.sections.reviewRequested).toEqual([
			{
				id: "PR_1",
				number: 1,
				title: "Add things",
				url: "https://github.com/acme/app/pull/1",
				repo: "acme/app",
				isDraft: true,
				updatedAt: "2026-12-01T10:00:00Z",
				author: {
					login: "octocat",
					avatarUrl: "https://avatars.example/octocat",
				},
				ci: "success",
				reviewDecision: "changes_requested",
			},
		]);
	});

	it.each([
		["FAILURE", "failure"],
		["ERROR", "failure"],
		["PENDING", "pending"],
		["EXPECTED", "pending"],
	])("maps the %s check rollup to %s", (state, ci) => {
		const [pull] = parse([
			node({
				commits: { nodes: [{ commit: { statusCheckRollup: { state } } }] },
			}),
		]).sections.reviewRequested;
		expect(pull?.ci).toBe(ci);
	});

	it("reports no CI when the head commit has no checks", () => {
		const [noRollup] = parse([
			node({ commits: { nodes: [{ commit: { statusCheckRollup: null } }] } }),
		]).sections.reviewRequested;
		const [noCommits] = parse([node({ commits: { nodes: [] } })]).sections
			.reviewRequested;
		expect(noRollup?.ci).toBe("none");
		expect(noCommits?.ci).toBe("none");
	});

	it("keeps pull requests whose author account was deleted", () => {
		const [pull] = parse([node({ author: null })]).sections.reviewRequested;
		expect(pull?.author).toBeNull();
	});

	it("skips search results that are not pull requests", () => {
		expect(parse([{}, node()]).sections.reviewRequested).toHaveLength(1);
	});

	it("sorts each list by most recent update", () => {
		const snapshot = parse(
			[],
			[
				node({ id: "old", updatedAt: "2026-11-01T00:00:00Z" }),
				node({ id: "new", updatedAt: "2026-12-02T00:00:00Z" }),
			],
		);
		expect(snapshot.sections.authored.map((pull) => pull.id)).toEqual([
			"new",
			"old",
		]);
	});
});

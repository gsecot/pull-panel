import { describe, expect, it } from "vitest";
import { groupByRepo } from "./grouping";
import type { PullRequest } from "./pulls";

const pull = (repo: string, number: number) =>
	({ id: `${repo}#${number}`, repo, number }) as PullRequest;

describe("groupByRepo", () => {
	it("groups by repository in alphabetical order, newest number first", () => {
		const groups = groupByRepo([
			pull("acme/web", 3),
			pull("octo/Zeta", 1),
			pull("acme/web", 12),
			pull("acme/api", 9),
			pull("acme/api", 40),
		]);
		expect(groups.map((g) => [g.repo, g.pulls.map((p) => p.number)])).toEqual([
			["acme/api", [40, 9]],
			["acme/web", [12, 3]],
			["octo/Zeta", [1]],
		]);
	});

	it("returns no groups for an empty list", () => {
		expect(groupByRepo([])).toEqual([]);
	});
});

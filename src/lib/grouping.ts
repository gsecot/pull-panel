import type { PullRequest } from "./pulls";

export interface RepoGroup {
	repo: string;
	pulls: PullRequest[];
}

// Repositories in alphabetical order, pull requests newest first by number.
export function groupByRepo(pulls: PullRequest[]): RepoGroup[] {
	const groups = new Map<string, PullRequest[]>();
	for (const pull of pulls) {
		const group = groups.get(pull.repo);
		if (group) group.push(pull);
		else groups.set(pull.repo, [pull]);
	}
	return [...groups.entries()]
		.sort(([a], [b]) => a.localeCompare(b, "en", { sensitivity: "base" }))
		.map(([repo, list]) => ({
			repo,
			pulls: list.sort((a, b) => b.number - a.number),
		}));
}

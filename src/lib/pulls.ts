import { z } from "zod";

export type CiState = "success" | "failure" | "pending" | "none";
export type ReviewDecision =
	| "approved"
	| "changes_requested"
	| "review_required"
	| "none";

export interface PullRequest {
	id: string;
	number: number;
	title: string;
	url: string;
	repo: string;
	isDraft: boolean;
	updatedAt: string;
	author: { login: string; avatarUrl: string } | null;
	ci: CiState;
	reviewDecision: ReviewDecision;
}

export const SECTION_IDS = [
	"reviewRequested",
	"authored",
	"assigned",
	"mentioned",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export interface Snapshot {
	viewer: string;
	sections: Record<SectionId, PullRequest[]>;
}

const pullNode = z.object({
	id: z.string(),
	number: z.number(),
	title: z.string(),
	url: z.string(),
	isDraft: z.boolean(),
	updatedAt: z.string(),
	reviewDecision: z.string().nullable(),
	repository: z.object({ nameWithOwner: z.string() }),
	author: z.object({ login: z.string(), avatarUrl: z.string() }).nullable(),
	commits: z.object({
		nodes: z.array(
			z.object({
				commit: z.object({
					statusCheckRollup: z.object({ state: z.string() }).nullable(),
				}),
			}),
		),
	}),
});

// Search results are typed as a union: anything that is not a pull request comes
// back as an empty object and is skipped.
const searchResult = z.object({
	nodes: z.array(z.union([pullNode, z.object({}).strict()])),
});

export const pullListsData = z.object({
	viewer: z.object({ login: z.string() }),
	reviewRequested: searchResult,
	authored: searchResult,
	assigned: searchResult,
	mentioned: searchResult,
});

export type PullListsData = z.infer<typeof pullListsData>;

function mapCi(state: string | undefined): CiState {
	switch (state) {
		case "SUCCESS":
			return "success";
		case "FAILURE":
		case "ERROR":
			return "failure";
		case "PENDING":
		case "EXPECTED":
			return "pending";
		default:
			return "none";
	}
}

function mapReviewDecision(decision: string | null): ReviewDecision {
	switch (decision) {
		case "APPROVED":
			return "approved";
		case "CHANGES_REQUESTED":
			return "changes_requested";
		case "REVIEW_REQUIRED":
			return "review_required";
		default:
			return "none";
	}
}

function mapPull(node: z.infer<typeof pullNode>): PullRequest {
	return {
		id: node.id,
		number: node.number,
		title: node.title,
		url: node.url,
		repo: node.repository.nameWithOwner,
		isDraft: node.isDraft,
		updatedAt: node.updatedAt,
		author: node.author,
		ci: mapCi(node.commits.nodes[0]?.commit.statusCheckRollup?.state),
		reviewDecision: mapReviewDecision(node.reviewDecision),
	};
}

function mapList(result: z.infer<typeof searchResult>): PullRequest[] {
	return result.nodes
		.filter((node): node is z.infer<typeof pullNode> => "id" in node)
		.map(mapPull)
		.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function toSnapshot(data: PullListsData): Snapshot {
	return {
		viewer: data.viewer.login,
		sections: {
			reviewRequested: mapList(data.reviewRequested),
			authored: mapList(data.authored),
			assigned: mapList(data.assigned),
			mentioned: mapList(data.mentioned),
		},
	};
}

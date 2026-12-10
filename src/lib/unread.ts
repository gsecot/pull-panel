import type { PullRequest } from "./pulls";

// A pull request is unread when it changed after the panel was last opened. With
// no previous visit nothing is unread, so the first run is not all dots.
export function unreadIds(
	pulls: PullRequest[],
	lastSeenAt: string | null,
): Set<string> {
	if (!lastSeenAt) return new Set();
	const seen = Date.parse(lastSeenAt);
	return new Set(
		pulls
			.filter((pull) => Date.parse(pull.updatedAt) > seen)
			.map((pull) => pull.id),
	);
}

export function badgeText(reviewCount: number | null): string {
	if (reviewCount === null || reviewCount === 0) return "";
	return reviewCount > 99 ? "99+" : String(reviewCount);
}

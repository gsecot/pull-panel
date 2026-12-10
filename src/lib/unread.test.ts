import { describe, expect, it } from "vitest";
import type { PullRequest } from "./pulls";
import { badgeText, unreadIds } from "./unread";

const pull = (id: string, updatedAt: string) =>
	({ id, updatedAt }) as PullRequest;

describe("unreadIds", () => {
	it("marks pull requests updated after the last visit", () => {
		const pulls = [
			pull("a", "2026-12-01T10:00:00Z"),
			pull("b", "2026-12-01T12:00:00Z"),
		];
		expect(unreadIds(pulls, "2026-12-01T11:00:00Z")).toEqual(new Set(["b"]));
	});

	it("marks nothing before the first visit", () => {
		expect(unreadIds([pull("a", "2026-12-01T10:00:00Z")], null).size).toBe(0);
	});
});

describe("badgeText", () => {
	it.each([
		[null, ""],
		[0, ""],
		[3, "3"],
		[120, "99+"],
	])("shows %s review requests as %j", (count, text) => {
		expect(badgeText(count)).toBe(text);
	});
});

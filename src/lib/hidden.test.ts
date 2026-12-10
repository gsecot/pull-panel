import { describe, expect, it } from "vitest";
import {
	HIDDEN_PREFIX,
	hiddenFromStorage,
	toHidden,
	touchesHidden,
	withoutHidden,
} from "./hidden";
import type { PullRequest } from "./pulls";

const pull = (id: string) =>
	({
		id,
		title: `Pull ${id}`,
		repo: "acme/app",
		number: 1,
		url: `https://github.com/acme/app/pull/${id}`,
	}) as PullRequest;

describe("hidden pull requests", () => {
	it("filters hidden pull requests out of a list", () => {
		expect(
			withoutHidden([pull("a"), pull("b")], new Set(["a"])).map((p) => p.id),
		).toEqual(["b"]);
	});

	it("reads only hidden entries from sync storage, most recently hidden first", () => {
		const older = toHidden(pull("a"), new Date("2026-12-01T00:00:00Z"));
		const newer = toHidden(pull("b"), new Date("2026-12-02T00:00:00Z"));
		const items = {
			pollMinutes: 5,
			[`${HIDDEN_PREFIX}a`]: older,
			[`${HIDDEN_PREFIX}b`]: newer,
		};
		expect(hiddenFromStorage(items).map((h) => h.id)).toEqual(["b", "a"]);
	});

	it("detects storage changes that touch the hidden list", () => {
		expect(touchesHidden({ [`${HIDDEN_PREFIX}x`]: {} })).toBe(true);
		expect(touchesHidden({ orgs: {} })).toBe(false);
	});
});

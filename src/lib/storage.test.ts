import { describe, expect, it } from "vitest";
import { clampPollMinutes, clampTextSize, normalizeOrgs } from "./storage";

describe("normalizeOrgs", () => {
	it("splits on commas, spaces and newlines, dropping duplicates and @", () => {
		expect(normalizeOrgs("Acme, @octo-org\nacme  gsecot")).toEqual([
			"acme",
			"octo-org",
			"gsecot",
		]);
	});

	it("drops names GitHub would reject, which would fail the whole search", () => {
		expect(
			normalizeOrgs([
				"acme",
				"-bad",
				"has space",
				"under_score",
				"",
				"a".repeat(40),
			]),
		).toEqual(["acme"]);
	});
});

describe("clampPollMinutes", () => {
	it.each([
		[0, 1],
		[5, 5],
		[90, 60],
		[Number.NaN, 5],
	])("clamps %s to %s", (input, output) => {
		expect(clampPollMinutes(input)).toBe(output);
	});
});

describe("clampTextSize", () => {
	it.each([
		[8, 12],
		[15, 15],
		[16.4, 16],
		[30, 20],
		[Number.NaN, 15],
	])("clamps %s to %s", (input, output) => {
		expect(clampTextSize(input)).toBe(output);
	});
});

import { describe, expect, it } from "vitest";
import { needsRefresh, parseTokenResponse } from "./auth";

const now = Date.parse("2026-12-07T10:00:00Z");

describe("parseTokenResponse", () => {
	it("records when an expiring token and its refresh token run out", () => {
		const tokens = parseTokenResponse(
			{
				access_token: "ghu_a",
				expires_in: 28800,
				refresh_token: "ghr_r",
				refresh_token_expires_in: 15897600,
				token_type: "bearer",
			},
			now,
		);
		expect(tokens).toEqual({
			accessToken: "ghu_a",
			refreshToken: "ghr_r",
			expiresAt: "2026-12-07T18:00:00.000Z",
			refreshExpiresAt: new Date(now + 15897600 * 1000).toISOString(),
		});
	});

	it("keeps a non-expiring token without refresh details", () => {
		expect(
			parseTokenResponse({ access_token: "gho_a", token_type: "bearer" }, now),
		).toEqual({
			accessToken: "gho_a",
			refreshToken: undefined,
			expiresAt: undefined,
			refreshExpiresAt: undefined,
		});
	});

	it("returns null for error responses", () => {
		expect(
			parseTokenResponse({ error: "authorization_pending" }, now),
		).toBeNull();
	});
});

describe("needsRefresh", () => {
	const tokens = {
		accessToken: "a",
		refreshToken: "r",
		expiresAt: "2026-12-07T18:00:00Z",
	};

	it("waits while the token has more than five minutes left", () => {
		expect(needsRefresh(tokens, Date.parse("2026-12-07T17:54:00Z"))).toBe(
			false,
		);
	});

	it("renews within five minutes of expiry, or after it", () => {
		expect(needsRefresh(tokens, Date.parse("2026-12-07T17:56:00Z"))).toBe(true);
		expect(needsRefresh(tokens, Date.parse("2026-12-08T09:00:00Z"))).toBe(true);
	});

	it("never renews a token that has no refresh token", () => {
		expect(
			needsRefresh(
				{ accessToken: "a", expiresAt: "2026-12-07T18:00:00Z" },
				now + 1e9,
			),
		).toBe(false);
		expect(needsRefresh({ accessToken: "a" }, now)).toBe(false);
	});
});

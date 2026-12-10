// GitHub OAuth device flow. It needs no client secret, which an extension could
// not keep: the web flow's token exchange still requires one, even with PKCE.

const DEVICE_CODE_URL = "https://github.com/login/device/code";
const TOKEN_URL = "https://github.com/login/oauth/access_token";
export const SCOPES = "repo read:org";

export interface DeviceCode {
	deviceCode: string;
	userCode: string;
	verificationUri: string;
	expiresIn: number;
	interval: number;
}

async function postForm(
	url: string,
	params: Record<string, string>,
): Promise<Record<string, unknown>> {
	const response = await fetch(url, {
		method: "POST",
		headers: {
			Accept: "application/json",
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: new URLSearchParams(params),
	});
	if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
	return (await response.json()) as Record<string, unknown>;
}

export async function requestDeviceCode(clientId: string): Promise<DeviceCode> {
	const body = await postForm(DEVICE_CODE_URL, {
		client_id: clientId,
		scope: SCOPES,
	});
	if (typeof body.device_code !== "string") {
		throw new Error(
			String(
				body.error_description ?? body.error ?? "Device code request failed",
			),
		);
	}
	return {
		deviceCode: body.device_code,
		userCode: String(body.user_code),
		verificationUri: String(body.verification_uri),
		expiresIn: Number(body.expires_in),
		interval: Number(body.interval),
	};
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// With expiring tokens turned on for the OAuth App, an access token lasts eight
// hours and comes with a refresh token that lasts six months from its last use.
// Apps without expiring tokens get a token that never expires and no refresh.
export interface TokenSet {
	accessToken: string;
	refreshToken?: string;
	expiresAt?: string;
	refreshExpiresAt?: string;
}

export class BadRefreshTokenError extends Error {}

export function parseTokenResponse(
	body: Record<string, unknown>,
	now = Date.now(),
): TokenSet | null {
	if (typeof body.access_token !== "string") return null;
	const at = (seconds: unknown) =>
		typeof seconds === "number" && seconds > 0
			? new Date(now + seconds * 1000).toISOString()
			: undefined;
	return {
		accessToken: body.access_token,
		refreshToken:
			typeof body.refresh_token === "string" ? body.refresh_token : undefined,
		expiresAt: at(body.expires_in),
		refreshExpiresAt: at(body.refresh_token_expires_in),
	};
}

const REFRESH_MARGIN_MS = 5 * 60 * 1000;

// Renew a few minutes early, so a poll never goes out with a token about to die.
export function needsRefresh(tokens: TokenSet, now = Date.now()): boolean {
	if (!tokens.refreshToken || !tokens.expiresAt) return false;
	return Date.parse(tokens.expiresAt) - now < REFRESH_MARGIN_MS;
}

// Device-flow tokens refresh without a client secret. Each refresh invalidates
// both the old access token and the old refresh token, so the new pair must be
// stored before anything else uses them.
export async function refreshTokens(
	clientId: string,
	refreshToken: string,
): Promise<TokenSet> {
	const body = await postForm(TOKEN_URL, {
		client_id: clientId,
		grant_type: "refresh_token",
		refresh_token: refreshToken,
	});
	const tokens = parseTokenResponse(body);
	if (tokens) return tokens;
	if (body.error === "bad_refresh_token")
		throw new BadRefreshTokenError(
			String(body.error_description ?? body.error),
		);
	throw new Error(
		String(body.error_description ?? body.error ?? "Token refresh failed"),
	);
}

export async function pollForToken(
	clientId: string,
	code: DeviceCode,
	signal: AbortSignal,
): Promise<TokenSet> {
	let interval = code.interval;
	const deadline = Date.now() + code.expiresIn * 1000;

	while (Date.now() < deadline) {
		await sleep(interval * 1000);
		if (signal.aborted) throw new Error("Sign-in cancelled");

		const body = await postForm(TOKEN_URL, {
			client_id: clientId,
			device_code: code.deviceCode,
			grant_type: "urn:ietf:params:oauth:grant-type:device_code",
		});
		const tokens = parseTokenResponse(body);
		if (tokens) return tokens;

		switch (body.error) {
			case "authorization_pending":
				break;
			case "slow_down":
				interval = Number(body.interval ?? interval + 5);
				break;
			default:
				throw new Error(String(body.error_description ?? body.error));
		}
	}
	throw new Error("The sign-in code expired, start again");
}

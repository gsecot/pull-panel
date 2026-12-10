// Client ID of the Pull Panel OAuth App. It is public by design: the device
// flow sends it from the browser and needs no client secret. Set
// VITE_GITHUB_CLIENT_ID to sign in through your own OAuth App instead.
const DEFAULT_CLIENT_ID = "Ov23liEgMWa6ktmJiDwj";

export const GITHUB_CLIENT_ID: string =
	import.meta.env.VITE_GITHUB_CLIENT_ID || DEFAULT_CLIENT_ID;

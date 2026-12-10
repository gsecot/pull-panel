import type { FetchError } from "../lib/github";
import { timeAgo } from "./timeAgo";

interface Props {
	error: FetchError | null;
	fetchedAt: string | null;
	ssoBlockedOrgs: string[];
}

function describe(error: FetchError): string {
	switch (error.kind) {
		case "rate_limited":
			return error.resetAt
				? `Rate limited until ${new Date(error.resetAt).toLocaleTimeString()}`
				: "Rate limited";
		case "network":
			return "GitHub is unreachable";
		default:
			return `Refresh failed: ${"message" in error ? error.message : error.kind}`;
	}
}

export function Banners({ error, fetchedAt, ssoBlockedOrgs }: Props) {
	return (
		<>
			{error && (
				<p className="banner warn">
					{describe(error)}
					{fetchedAt && ` — showing lists from ${timeAgo(fetchedAt)}`}
				</p>
			)}
			{ssoBlockedOrgs.length > 0 && (
				<p className="banner warn">
					Pull requests from {ssoBlockedOrgs.join(", ")} are missing: authorize
					this app for SAML SSO in{" "}
					<a
						href="https://github.com/settings/applications"
						target="_blank"
						rel="noreferrer"
					>
						your GitHub settings
					</a>
					.
				</p>
			)}
		</>
	);
}

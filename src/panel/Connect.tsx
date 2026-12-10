import { useEffect, useRef, useState } from "react";
import { type DeviceCode, pollForToken, requestDeviceCode } from "../lib/auth";
import { GITHUB_CLIENT_ID } from "../lib/config";
import { isGitHubUrl } from "../lib/github";
import { setTokens } from "../lib/storage";
import { Icon } from "./Icon";

// The flow runs in the panel, which stays open while you approve the code in a
// tab; a service worker could be stopped mid-wait.
export function Connect() {
	const [code, setCode] = useState<DeviceCode | null>(null);
	const [error, setError] = useState<string | null>(null);
	const abort = useRef<AbortController | null>(null);

	useEffect(() => () => abort.current?.abort(), []);

	const start = async () => {
		setError(null);
		abort.current?.abort();
		abort.current = new AbortController();
		try {
			const deviceCode = await requestDeviceCode(GITHUB_CLIENT_ID);
			if (!isGitHubUrl(deviceCode.verificationUri))
				throw new Error("Unexpected verification page from GitHub");
			setCode(deviceCode);
			await chrome.tabs.create({ url: deviceCode.verificationUri });
			await setTokens(
				await pollForToken(GITHUB_CLIENT_ID, deviceCode, abort.current.signal),
			);
		} catch (e) {
			if (!abort.current?.signal.aborted)
				setError(e instanceof Error ? e.message : String(e));
			setCode(null);
		}
	};

	if (!GITHUB_CLIENT_ID) {
		return (
			<main className="connect">
				<p className="banner warn">
					No OAuth client ID: set VITE_GITHUB_CLIENT_ID in .env.local and
					rebuild.
				</p>
			</main>
		);
	}

	return (
		<main className="connect">
			<Icon name="PullRequest" className="mark" size="3em" />
			<h1>Pull Panel</h1>
			<p className="muted">
				Your pull requests and review requests, kept up to date.
			</p>
			{code ? (
				<>
					<p>Enter this code on GitHub:</p>
					<p className="user-code">{code.userCode}</p>
					<p className="muted">Waiting for approval on GitHub…</p>
				</>
			) : (
				<button type="button" className="btn btn-primary" onClick={start}>
					Connect GitHub
				</button>
			)}
			{error && <p className="banner warn">{error}</p>}
		</main>
	);
}

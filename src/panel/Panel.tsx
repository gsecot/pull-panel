import { useEffect, useState } from "react";
import { withoutHidden } from "../lib/hidden";
import { requestRefresh } from "../lib/messages";
import { SECTION_IDS, type SectionId } from "../lib/pulls";
import { updateCache } from "../lib/storage";
import { unreadIds } from "../lib/unread";
import { Banners } from "./Banners";
import { Connect } from "./Connect";
import { Icon } from "./Icon";
import { PullSection } from "./PullSection";
import { Settings } from "./Settings";
import { timeAgo } from "./timeAgo";
import { useHidden } from "./useHidden";
import { useSettings } from "./useSettings";
import { useStoredState } from "./useStoredState";

const SECTIONS: Record<SectionId, { title: string; empty: string }> = {
	reviewRequested: {
		title: "Review requested",
		empty: "No reviews waiting 🎉",
	},
	authored: { title: "My PRs", empty: "No open pull requests" },
	assigned: { title: "Assigned", empty: "Nothing assigned to you" },
	mentioned: { title: "Mentioned", empty: "No open mentions" },
};

export function Panel() {
	const { loading, connected, cache } = useStoredState();
	const settings = useSettings();
	const hidden = useHidden();

	// Applies to every screen of the panel, the connect and settings views too.
	useEffect(() => {
		if (settings)
			document.documentElement.style.setProperty(
				"--text-size",
				`${settings.textSize}px`,
			);
	}, [settings]);
	const [view, setView] = useState<"lists" | "settings">("lists");
	const [refreshing, setRefreshing] = useState(false);
	// The previous visit, captured once per panel opening: dots stay visible while
	// the panel is open and are cleared by the next opening.
	const [seenBefore, setSeenBefore] = useState<string | null | undefined>(
		undefined,
	);

	useEffect(() => {
		if (loading || seenBefore !== undefined) return;
		setSeenBefore(cache.lastSeenAt);
		void updateCache({ lastSeenAt: new Date().toISOString() });
	}, [loading, cache.lastSeenAt, seenBefore]);

	if (loading) return null;
	if (!connected) return <Connect />;
	if (view === "settings") {
		return (
			<Settings
				viewer={cache.snapshot?.viewer ?? null}
				onClose={() => setView("lists")}
			/>
		);
	}

	const refresh = async () => {
		setRefreshing(true);
		try {
			await requestRefresh();
		} finally {
			setRefreshing(false);
		}
	};

	const hiddenIds = new Set(hidden.map((pull) => pull.id));
	const sections = cache.snapshot
		? Object.fromEntries(
				SECTION_IDS.map((id) => [
					id,
					withoutHidden(cache.snapshot?.sections[id] ?? [], hiddenIds),
				]),
			)
		: null;
	const unread = sections
		? unreadIds(Object.values(sections).flat(), seenBefore ?? null)
		: new Set<string>();

	const activeFilters = [
		settings?.orgs.length ? `orgs: ${settings.orgs.join(", ")}` : "",
		settings?.hideReviewDrafts ? "review drafts hidden" : "",
		hidden.length ? `${hidden.length} hidden` : "",
	].filter(Boolean);

	return (
		<main className="lists">
			<header className="toolbar">
				<Icon name="PullRequest" className="mark" size="1.3em" />
				<h1>Pull requests</h1>
				<button
					type="button"
					className="btn icon-btn"
					onClick={refresh}
					disabled={refreshing}
					title="Refresh"
					aria-label="Refresh"
				>
					<Icon name="Sync" className={refreshing ? "spin" : undefined} />
				</button>
				<button
					type="button"
					className="btn icon-btn"
					onClick={() => setView("settings")}
					title="Settings"
					aria-label="Settings"
				>
					<Icon name="Gear" />
				</button>
			</header>
			<p className="subhead">
				{cache.fetchedAt ? `Updated ${timeAgo(cache.fetchedAt)}` : "Loading…"}
				{activeFilters.length > 0 &&
					` · Filtered: ${activeFilters.join(" · ")}`}
			</p>
			<Banners
				error={cache.error}
				fetchedAt={cache.fetchedAt}
				ssoBlockedOrgs={cache.ssoBlockedOrgs}
			/>
			{sections &&
				SECTION_IDS.map((id) => (
					<PullSection
						key={id}
						{...SECTIONS[id]}
						pulls={sections[id] ?? []}
						unread={unread}
						grouped={settings?.groupByRepo ?? true}
					/>
				))}
		</main>
	);
}

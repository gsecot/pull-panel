import { useEffect, useState } from "react";
import { unhidePull } from "../lib/hidden";
import {
	DEFAULT_TEXT_SIZE,
	getSettings,
	MAX_POLL_MINUTES,
	MAX_TEXT_SIZE,
	MIN_POLL_MINUTES,
	MIN_TEXT_SIZE,
	normalizeOrgs,
	setSettings,
	setTokens,
} from "../lib/storage";
import { Icon } from "./Icon";
import { openPull } from "./openPull";
import { useHidden } from "./useHidden";

interface Props {
	viewer: string | null;
	onClose: () => void;
}

export function Settings({ viewer, onClose }: Props) {
	const [pollMinutes, setPollMinutes] = useState<number | null>(null);
	const [orgs, setOrgs] = useState("");
	const [hideReviewDrafts, setHideReviewDrafts] = useState(false);
	const [groupByRepo, setGroupByRepo] = useState(true);
	const [textSize, setTextSize] = useState(DEFAULT_TEXT_SIZE);
	const hidden = useHidden();

	useEffect(() => {
		void getSettings().then((settings) => {
			setPollMinutes(settings.pollMinutes);
			setOrgs(settings.orgs.join(", "));
			setHideReviewDrafts(settings.hideReviewDrafts);
			setGroupByRepo(settings.groupByRepo);
			setTextSize(settings.textSize);
		});
	}, []);

	const saveOrgs = () => {
		const normalized = normalizeOrgs(orgs);
		setOrgs(normalized.join(", "));
		void setSettings({ orgs: normalized });
	};

	return (
		<main className="settings">
			<header className="toolbar">
				<button
					type="button"
					className="btn icon-btn"
					onClick={onClose}
					title="Back"
					aria-label="Back"
				>
					<Icon name="ArrowLeft" />
				</button>
				<h1>Settings</h1>
			</header>
			<label className="field">
				Refresh every
				<input
					type="number"
					min={MIN_POLL_MINUTES}
					max={MAX_POLL_MINUTES}
					value={pollMinutes ?? ""}
					onChange={(event) => setPollMinutes(Number(event.target.value))}
					onBlur={() =>
						pollMinutes !== null && void setSettings({ pollMinutes })
					}
				/>
				minutes
			</label>
			<label className="field stacked">
				Only these organizations
				<input
					type="text"
					placeholder="all organizations"
					value={orgs}
					onChange={(event) => setOrgs(event.target.value)}
					onBlur={saveOrgs}
					onKeyDown={(event) => event.key === "Enter" && saveOrgs()}
				/>
				<span className="note">
					Comma-separated; your username covers your personal repos.
				</span>
			</label>
			<label className="field">
				Hide drafts in Review requested
				<input
					type="checkbox"
					checked={hideReviewDrafts}
					onChange={(event) => {
						setHideReviewDrafts(event.target.checked);
						void setSettings({ hideReviewDrafts: event.target.checked });
					}}
				/>
			</label>
			<label className="field">
				Group by repository
				<input
					type="checkbox"
					checked={groupByRepo}
					onChange={(event) => {
						setGroupByRepo(event.target.checked);
						void setSettings({ groupByRepo: event.target.checked });
					}}
				/>
			</label>
			<label className="field">
				Text size
				<select
					value={textSize}
					onChange={(event) => {
						const size = Number(event.target.value);
						setTextSize(size);
						void setSettings({ textSize: size });
					}}
				>
					{Array.from(
						{ length: MAX_TEXT_SIZE - MIN_TEXT_SIZE + 1 },
						(_, i) => MIN_TEXT_SIZE + i,
					).map((size) => (
						<option key={size} value={size}>
							{size} px{size === DEFAULT_TEXT_SIZE ? " (default)" : ""}
						</option>
					))}
				</select>
			</label>
			<section className="hidden-list">
				<h2 className="form-title">Hidden pull requests</h2>
				{hidden.length === 0 ? (
					<p className="box blankslate">
						None. Use the eye button on a pull request to hide it.
					</p>
				) : (
					<ul className="box">
						{hidden.map((pull) => (
							<li key={pull.id} className="pull">
								<a
									href={pull.url}
									onClick={(event) => {
										event.preventDefault();
										void openPull(pull.url, event.metaKey || event.ctrlKey);
									}}
								>
									<span className="body">
										<span className="title">{pull.title}</span>
										<span className="meta">
											{pull.repo}#{pull.number}
										</span>
									</span>
								</a>
								<button
									type="button"
									className="btn btn-sm"
									onClick={() => void unhidePull(pull.id)}
								>
									Show
								</button>
							</li>
						))}
					</ul>
				)}
			</section>
			<div className="field">
				<span>Connected as {viewer ? <strong>{viewer}</strong> : "…"}</span>
				<button
					type="button"
					className="btn btn-danger"
					onClick={() => void setTokens(null)}
				>
					Disconnect
				</button>
			</div>
		</main>
	);
}

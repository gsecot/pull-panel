import { useState } from "react";
import { groupByRepo } from "../lib/grouping";
import type { PullRequest } from "../lib/pulls";
import { Icon } from "./Icon";
import { PullRow } from "./PullRow";

interface Props {
	title: string;
	pulls: PullRequest[];
	unread: Set<string>;
	empty: string;
	grouped: boolean;
}

export function PullSection({ title, pulls, unread, empty, grouped }: Props) {
	const [open, setOpen] = useState(true);

	const rows = (list: PullRequest[], showRepo: boolean) => (
		<ul>
			{list.map((pull) => (
				<PullRow
					key={pull.id}
					pull={pull}
					unread={unread.has(pull.id)}
					showRepo={showRepo}
				/>
			))}
		</ul>
	);

	return (
		<section className="section">
			<h2>
				<button
					type="button"
					className="section-toggle"
					onClick={() => setOpen(!open)}
					aria-expanded={open}
				>
					<span className="chevron">
						<Icon name={open ? "ChevronDown" : "ChevronRight"} />
					</span>
					{title}
					<span className="counter">{pulls.length}</span>
				</button>
			</h2>
			{open &&
				(pulls.length === 0 ? (
					<p className="box blankslate">{empty}</p>
				) : (
					<div className="box">
						{grouped
							? groupByRepo(pulls).map((group) => (
									<div key={group.repo} className="repo-group">
										<h3 className="repo-name">{group.repo}</h3>
										{rows(group.pulls, false)}
									</div>
								))
							: rows(pulls, true)}
					</div>
				))}
		</section>
	);
}

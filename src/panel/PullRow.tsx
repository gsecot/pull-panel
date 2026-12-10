import { hidePull } from "../lib/hidden";
import type { CiState, PullRequest, ReviewDecision } from "../lib/pulls";
import { Icon, type IconName } from "./Icon";
import { openPull } from "./openPull";
import { timeAgo } from "./timeAgo";

const CI: Record<
	Exclude<CiState, "none">,
	{ icon: IconName; label: string }
> = {
	success: { icon: "Check", label: "Checks passed" },
	failure: { icon: "X", label: "Checks failed" },
	pending: { icon: "DotFill", label: "Checks running" },
};

// The wording of GitHub's own pull request dashboard.
const REVIEW: Record<ReviewDecision, string> = {
	review_required: "Awaiting approval",
	approved: "Approved",
	changes_requested: "Changes requested",
	none: "",
};

interface Props {
	pull: PullRequest;
	unread: boolean;
	// Off inside a repository group, whose header already names the repository.
	showRepo: boolean;
}

export function PullRow({ pull, unread, showRepo }: Props) {
	const review = pull.isDraft ? "Not ready" : REVIEW[pull.reviewDecision];
	const reviewState = pull.isDraft ? "draft" : pull.reviewDecision;
	const ci = pull.ci === "none" ? null : CI[pull.ci];

	return (
		<li className="pull">
			<a
				href={pull.url}
				onClick={(event) => {
					event.preventDefault();
					void openPull(pull.url, event.metaKey || event.ctrlKey);
				}}
			>
				{unread && (
					<span className="unread" title="Updated since your last visit" />
				)}
				<Icon
					name={pull.isDraft ? "PullRequestDraft" : "PullRequest"}
					className={pull.isDraft ? "state draft" : "state open"}
					label={pull.isDraft ? "Draft pull request" : "Open pull request"}
				/>
				<span className="body">
					<span className="title">{pull.title}</span>
					<span className="meta">
						<span>
							{showRepo ? pull.repo : ""}#{pull.number}
						</span>
						<span className="author">
							{pull.author ? (
								<img className="avatar" src={pull.author.avatarUrl} alt="" />
							) : (
								<span className="avatar ghost" />
							)}
							{pull.author?.login ?? "ghost"}
						</span>
						<span title={new Date(pull.updatedAt).toLocaleString()}>
							{timeAgo(pull.updatedAt)}
						</span>
					</span>
					{(review || ci) && (
						<span className="status">
							{review && (
								<span className={`review ${reviewState}`}>
									<Icon
										name={reviewState === "approved" ? "Check" : "DotFill"}
									/>
									{review}
								</span>
							)}
							{ci && (
								<span className={`ci ${pull.ci}`}>
									<Icon name={ci.icon} />
									{ci.label}
								</span>
							)}
						</span>
					)}
				</span>
			</a>
			<button
				type="button"
				className="btn-invisible hide"
				title="Hide this pull request (restore it from Settings)"
				aria-label={`Hide ${pull.repo}#${pull.number}`}
				onClick={() => void hidePull(pull)}
			>
				<Icon name="EyeClosed" />
			</button>
		</li>
	);
}

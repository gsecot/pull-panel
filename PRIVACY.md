# Privacy policy

Last updated: December 10, 2026

Pull Panel for GitHub ("the extension") is an open source Chrome extension
that lists your GitHub pull requests in Chrome's side panel. This policy
explains what data it handles. In short: everything stays in your browser,
and it talks only to GitHub.

## Data the extension handles

- **GitHub access token.** When you connect your GitHub account, GitHub issues
  an OAuth access token (and, when the app uses expiring tokens, a refresh
  token). The extension stores them in `chrome.storage.local` on your device
  and sends them only to GitHub, to authenticate its requests.
- **Pull request data.** The extension fetches from GitHub's API the pull
  requests you authored, that request your review, that are assigned to you or
  that mention you: their titles, numbers, repositories, authors and avatars,
  update times, review and check states, and your GitHub username. The last
  result is cached in `chrome.storage.local` so the panel opens instantly.
- **Settings.** Your preferences (refresh interval, organization filter,
  display options) and the list of pull requests you chose to hide are stored
  in `chrome.storage.sync`, which Chrome syncs across the browsers signed into
  your Google account if you have Chrome sync turned on.

## What the extension does not do

- It does not send any data to the developer or to any server other than
  `github.com` and `api.github.com`. There is no backend, analytics, tracking
  or advertising.
- It does not sell, share or transfer your data to third parties.
- It does not use your data for any purpose other than showing your pull
  requests in the side panel.
- It does not read the content of the web pages you visit. Its access to
  `github.com` is used for signing in and for finding an already open tab of a
  pull request you click.

## Retention and deletion

Data stays on your device until you remove it. **Disconnect** in the
extension's settings deletes the token and the cached pull requests;
uninstalling the extension deletes everything it stored. You can also revoke
the extension's access at any time from
<https://github.com/settings/applications>.

Data that GitHub holds about you is governed by
[GitHub's privacy statement](https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement).

## Changes and contact

Changes to this policy are published in this file, whose history is public on
GitHub. For questions, open an issue at
<https://github.com/gsecot/pull-panel/issues>.

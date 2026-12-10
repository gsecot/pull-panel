# Pull Panel

A Chrome (MV3) extension in the spirit of Arc's Live Folders: a side panel with
your open GitHub pull requests and the ones waiting for your review, kept up to
date in the background. It uses GitHub's official GraphQL API, never page
scraping, and talks to no server other than GitHub.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshot-dark.png">
  <img alt="The Pull Panel side panel listing pull requests grouped by repository, with review and check states" src="assets/screenshot-light.png">
</picture>

## What it shows

- **Review requested**: `is:pr is:open review-requested:@me`, which includes
  requests made to your teams. A pull request leaves the list once you submit a
  review.
- **My PRs**: `is:pr is:open author:@me`, drafts included.
- **Assigned**: `assignee:@me`, and **Mentioned**: `mentions:@me`. Both leave
  out your own pull requests (`-author:@me`), which are already under My PRs.

Each row shows whether the pull request is open or a draft, its title,
number, author and last update, the review state in GitHub's words (Awaiting
approval, Approved, Changes requested, Not ready) and the state of its checks.
Rows updated since you last opened the panel get a blue dot, and the toolbar
badge counts pending review requests. The panel follows GitHub's look, in
light and dark mode.

Clicking a row focuses its tab if it is already open, otherwise opens it in a
new tab and focuses it; Cmd/Ctrl-click opens it in a new window.

### Settings

- **Refresh every N minutes**: 5 by default, from 1 to 60. The toolbar also has
  a manual refresh button.
- **Only these organizations**: limits every section to some organizations
  (several `org:` qualifiers, combined with OR; your username covers your
  personal repositories).
- **Hide drafts in Review requested** (`draft:false`).
- **Group by repository**: on by default; repositories in alphabetical order,
  pull requests newest first by number. Off, each section is a flat list sorted
  by last update.
- **Text size**: 12 to 20 px, 15 by default; icons, avatars and labels scale
  with it.
- **Hidden pull requests**: to drop a pull request you never want to see, such
  as a draft kept open as a code example, hover it and press the eye button. It
  leaves every list and the badge count, and Settings lists it with a **Show**
  button to bring it back.

Active filters are shown under the toolbar.

## Install

There is no Chrome Web Store release; build it from source (Node.js 22.12 or
later):

```sh
git clone https://github.com/gsecot/pull-panel.git
cd pull-panel
npm install
npm run build
```

Open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked**
and pick the `dist/` folder. Click the toolbar icon to open the side panel, then
**Connect GitHub**: the panel shows a code to enter on the GitHub page it opens.

To update, run `git pull && npm install && npm run build` and press **Reload**
on the extension's card. Keep loading from the same folder: the extension ID
depends on the path, and the stored token and settings depend on the ID.

### Organizations with OAuth App restrictions

If an organization restricts OAuth App access, its pull requests are missing
until an owner approves the app; you can request approval from the app's entry
in your GitHub settings. If the organization uses SAML single sign-on, the
panel names it in a banner until you authorize the token for it.

### Using your own OAuth App

The extension signs in through the Pull Panel OAuth App, whose client ID
is built in (`src/lib/config.ts`). A client ID is public by design, and the
device flow needs no client secret. To sign in through your own app instead,
register one at <https://github.com/settings/applications/new> (any homepage
and callback URL: the device flow uses neither), tick **Enable Device Flow**,
then:

```sh
cp .env.example .env.local   # then set VITE_GITHUB_CLIENT_ID
npm run build
```

## How it works

- **Sign-in**: GitHub OAuth device flow, with scopes `repo` and `read:org`.
  When the OAuth App issues expiring tokens (eight hours), the extension renews
  them with the refresh token a few minutes before they expire, so you stay
  signed in; you connect again only after six months without use, or after
  revoking the app on GitHub.
- **Polling**: one GraphQL query fetches all four lists on a `chrome.alarms`
  schedule; filter changes trigger an immediate refresh.
- **Storage**: the token and the last result live in `chrome.storage.local`,
  so the panel opens instantly and the token never syncs to other devices.
  Settings and the hidden list live in `chrome.storage.sync` and follow your
  Chrome profile.
- **Errors**: a revoked token returns to the connect screen; network failures
  and rate limits keep the last lists on screen with a warning.

Out of scope for now: desktop notifications, an Arc-like tab group or
bookmarks folder mode, GitHub Enterprise, several accounts.

## Security and privacy

- **Data flow**: the extension talks only to `github.com` (sign-in) and
  `api.github.com` (GraphQL). There is no backend, analytics or telemetry.
- **Permissions**: `storage` for the token, cache and settings; `alarms` for
  polling; `sidePanel` for the panel; host access to `github.com` and
  `api.github.com` for the API calls and to find an already open pull request
  tab. The extension reads no page content.
- **Token scope**: GitHub's search returns private pull requests only to tokens
  with the `repo` scope, and OAuth Apps have no read-only alternative, so the
  token could also write to your repositories. The extension only reads. If
  that is too broad for you, revoke it any time from
  <https://github.com/settings/applications>; **Disconnect** in Settings
  deletes it from the browser.
- **Token storage**: `chrome.storage.local` is not encrypted at rest, like the
  storage of any browser extension: anyone with access to your browser profile
  can read the token.
- **Device flow phishing**: only enter a code that the panel itself showed you
  a moment ago. A code sent to you by someone else would give them a token for
  your account.

See also the [privacy policy](PRIVACY.md).

To report a vulnerability, use GitHub's private vulnerability reporting on this
repository rather than a public issue.

## Develop

```sh
npm install
npm run dev        # rebuilds dist/ on change
npm test
npm run check      # Biome lint and format check
npm run build      # typecheck and production build
npm run icons      # regenerate PNG icons from assets/icon.svg
npm run package    # build and zip dist/ for the Chrome Web Store
```

See [RELEASE.md](RELEASE.md) for cutting a release and publishing it to the
Chrome Web Store.

## License

[MIT](LICENSE). The icons in the panel come from Primer Octicons, also MIT; see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Pull Panel is not affiliated with or endorsed by GitHub.

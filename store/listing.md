# Chrome Web Store listing

Text and answers to paste into the Chrome Web Store developer dashboard. The
images are in this folder; `npm run package` builds the upload zip.

## Package

- **Upload:** `pull-panel-<version>.zip` from the GitHub release (see
  `RELEASE.md`), or from `npm run package` locally. Every upload needs a new
  version: `npm version patch` bumps both `package.json` and the manifest.

## Store listing tab

- **Name** (from the manifest): Pull Panel for GitHub
- **Summary** (from the manifest, at most 132 characters): Your open GitHub
  pull requests and review requests, always up to date in the side panel.
- **Category:** Developer Tools
- **Language:** English
- **Store icon:** `public/icons/icon-128.png`
- **Screenshots** (1280×800): `screenshot-light.png`, `screenshot-dark.png`
- **Small promo tile** (440×280): `promo-small.png`
- **Homepage URL:** https://github.com/gsecot/pull-panel
- **Support URL:** https://github.com/gsecot/pull-panel/issues

### Description

```text
Pull Panel keeps your GitHub pull requests one click away, in Chrome's side panel, and keeps them up to date on its own.

WHAT YOU SEE
• Review requested: pull requests waiting for your review, including requests to your teams. The toolbar badge counts them.
• My PRs: the pull requests you opened, drafts included.
• Assigned and Mentioned: pull requests assigned to you or mentioning you.

Each row shows whether the pull request is open or a draft, its title, repository and number, author and last update, the review state (Awaiting approval, Approved, Changes requested, Not ready) and the state of its checks. Pull requests updated since you last opened the panel get a blue dot.

MADE FOR DAILY USE
• Refreshes in the background every 5 minutes (configurable from 1 to 60), plus a refresh button.
• Clicking a pull request switches to its tab if it is already open; Cmd/Ctrl-click opens a new window.
• Group by repository, or a flat list by last update.
• Limit everything to some organizations, and hide drafts from your review queue.
• Hide pull requests you never want to see, and bring them back from Settings.
• Adjustable text size; follows your light or dark theme.

PRIVATE BY DESIGN
• Sign in with GitHub's device flow: no password ever goes through the extension.
• Uses GitHub's official API only. No backend, analytics or tracking: your token and data are stored only in your browser.
• Open source under the MIT license: https://github.com/gsecot/pull-panel

Organizations that restrict third-party OAuth Apps need to approve Pull Panel before their pull requests appear; organizations with SAML single sign-on are named in a banner until you authorize them.

Pull Panel is not affiliated with or endorsed by GitHub.
```

## Privacy practices tab

### Single purpose

```text
Pull Panel shows the signed-in user's open GitHub pull requests (authored, review requested, assigned and mentioned) in Chrome's side panel and keeps the list up to date.
```

### Permission justifications

**storage**

```text
Stores the GitHub access token and the last fetched pull request lists on the device, so the side panel opens instantly, and the user's settings and hidden pull requests.
```

**alarms**

```text
Schedules the background refresh of the pull request lists at the interval the user chooses (5 minutes by default).
```

**sidePanel**

```text
The extension's whole interface is a side panel that lists the user's pull requests; clicking the toolbar icon opens it.
```

**Host permissions (https://github.com/\*, https://api.github.com/\*)**

```text
api.github.com: fetches the user's pull requests through GitHub's GraphQL API. github.com: signs the user in with GitHub's OAuth device flow and renews the token; it also lets the extension find an already open tab of a pull request so that clicking it switches to that tab instead of opening a duplicate. The extension never reads or changes page content.
```

### Remote code

**No, I am not using remote code.** All JavaScript ships in the package; the
extension only exchanges JSON with GitHub's API.

### Data usage

Tick:

- **Authentication information** (the GitHub OAuth token)
- **Personally identifiable information** (GitHub username and the names and
  avatars of pull request authors)
- **Website content** (titles and states of the user's pull requests)

Certify all three:

- I do not sell or transfer user data to third parties, outside of the
  approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my
  item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for
  lending purposes.

### Privacy policy URL

https://github.com/gsecot/pull-panel/blob/main/PRIVACY.md

## Distribution tab

- **Payments:** free
- **Visibility:** Public (or Unlisted to share it by link only)
- **Regions:** all

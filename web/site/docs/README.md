# komando docs

How to use komando and the Komando apps, grouped by the platform the reader uses. The pages are static HTML in this
folder. The site still needs no build step to serve: the built pages are committed.

## The tree

Four groups, in this order, and one place for what all of them rely on. The group names and the addresses are the
platform class, never a device or a vendor (owner, 2026-12-05: "Android salah satunya ya, bukan ecosystem apple aja").

| Group | Address | What it covers today | Built by |
|---|---|---|---|
| CLI | `/docs/cli/` | the komando command line on macOS, Linux and Windows (22 pages) | `scripts/docsgen` |
| Desktop | `/docs/desktop/` | Komando for Mac, built and in testing; Windows and Linux apps planned (22 pages and What is coming) | `build_apps.py` |
| Tablet | `/docs/tablet/` | Komando on iPad, built and in testing: one page, what differs from the phone; Android tablets planned | `build_apps.py` |
| Mobile | `/docs/mobile/` | Komando on iPhone, built and in testing: five pages and What is coming; Android phones planned | `build_apps.py` |
| Shared by all | `/docs/shared/<page>/` | install, targets, safety, secrets, settings, security standards, glossary, cloud plan (8 pages) | `scripts/docsgen` |

`/docs/` is the home: the four groups as cards, then the Shared pages. Every page has an Indonesian twin under `/id/docs/`
at the same address, with the same pages and the same heading anchors.

Each of Desktop, Tablet and Mobile has a table that says which systems it covers and where each stands: built and in
testing with no download yet, or planned with no date (`STATUS` in `build_apps.py`). Nothing on these pages shows or
describes a screen that does not exist; a held screen carries a "Coming" marker and is listed on the group's What is
coming page.

## Where the pages come from

| Path | Source |
|---|---|
| `/docs/` and `/docs/cli/` | made by `scripts/docsgen`: one card per page, in the sections of `sections` in `scripts/docsgen/main.go` |
| `/docs/cli/<feature>/`, `/docs/shared/<feature>/` | `docs/features/<feature>.md` in sgnd/komando, read only; each page names the commit it was built from. Which folder a page lives in is `sections` (and `nav.json` for the shared pages) |
| `/docs/cli/getting-started/`, `switch-from-termius/`, `agent-skill/`, `/docs/shared/cloud-plan/` | `src/cli/<slug>.md`, `src/shared/cloud-plan.md`: this site's own pages, written only from komando's docs and README |
| `/docs/<platform>/` (desktop, tablet, mobile) | `src/<platform>/index.md`, with the status table and the list of the group's pages built by `build_apps.py` |
| `/docs/<platform>/<page>/` | `src/<platform>/<page>.md`; the page lists, titles and summaries are `PAGES` in `build_apps.py`, the Indonesian words `../i18n/apps.id.json` |
| `/docs/desktop/coming/`, `/docs/mobile/coming/` | `COMING` in `build_apps.py`: every part not built yet, and the platforms whose page lists it |

`nav.json` is the one list both builders read for the side navigation: the platforms in order, and the shared pages with
their titles in both languages. `docsgen` stops when a title in it differs from the page's own.

A section inside a page has an anchor made the way GitHub makes it, so the feature pages' own `#links` keep working.

## Build and check

From the repository root. `KOMANDO` is your checkout of sgnd/komando at the release tag:

```bash
python3 -I web/site/docs/build_apps.py
go run scripts/docsgen/main.go -src KOMANDO/docs/features -tag vX.Y.Z -out web/site/docs
```

`docsgen` builds the CLI and shared pages and checks every internal link and anchor of the whole docs tree (a link that
starts with `/` counts as broken, because the domain is not decided). `-check` only checks. `build_apps.py --check` checks
the three app groups. Edit `src/**/*.md` or the feature pages in sgnd/komando, never the built `index.html` files. Build
again after each komando release, so the docs match it. `-tag` names that release: every built page carries it (`<meta name="docs-source" content="sgnd/komando vX.Y.Z">`), and `test/docs-source.test.mjs` fails while it differs from the release the home page names (`content/home.en.mjs`), so the docs cannot fall behind unseen. Words of the command line's docs the site does not show (an "example" message) are reworded by `rewords` in docsgen until the command line's docs change them.

A source with an en or em dash stops the build with its line number, except a number range (`4–43`), which `docsgen`
writes `4 to 43` (`4 sampai 43` in Indonesian).

## Links between pages

In an app page source: `[text](docs:desktop/agent#anchor)`, `docs:mobile/pair`, `docs:shared/safety`, `docs:cli/getting-started`
(the group, the page, an optional anchor), `site:#anchor` for the home page, `#anchor` on the same page. In a CLI or shared
page: `NAME.md` for another feature page, `site:docs/desktop/` for any page of the site (the same language).

## Pictures

`{shot:NAME|caption}` on a line of its own names a picture of the app. NAME is an entry of `../pictures/pictures.json`; the
page shows it, light and dark, only when the entry is `ready`. How a picture gets in and how the check works:
`../README.md`, "Pictures".

## Redirects

The addresses before the grouping (`/docs/<page>/`, `/guide/…`) redirect to the new ones: `../redirects.json`, written to
`_redirects` by `web/deploy/build_dist.py`. See `../README.md`, "Redirects".

## Help links from the apps

The apps' Help menu and per-screen help can link to a page; the path is stable. Suggested links from the Mac app (not
wired yet; the Help menu opens komando's README today, see `ProductConfig.helpURL` in the apps repo):

| In the app | Link |
|---|---|
| Help › Komando Help | `/docs/desktop/` |
| Welcome, Install komando | `/docs/desktop/first-ten-minutes/` |
| Add a Host, Edit Host… | `/docs/desktop/add-a-host/`, `/docs/desktop/log-in/` |
| What do you want to add? | `/docs/desktop/add-a-connection/` |
| Home, Findings | `/docs/desktop/home-and-findings/` |
| A server's Terminal, Logs, Updates, Containers tabs | `/docs/desktop/open-a-terminal/`, `/docs/desktop/logs/`, `/docs/desktop/updates/`, `/docs/desktop/containers/` |
| Files | `/docs/desktop/files/` |
| Vault, Snippets, Port forwarding | `/docs/desktop/vault/`, `/docs/desktop/snippets/`, `/docs/desktop/port-forwarding/` |
| The agent (⌘J) | `/docs/desktop/agent/` |
| The phone app's Welcome and pairing | `/docs/mobile/pair/` |

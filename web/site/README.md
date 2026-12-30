# Komando website

The static site for the free Komando command line and the free Komando apps: the home page, the pricing, security,
compare and download pages, and the docs (`docs/`),
grouped by platform (CLI, Desktop, Tablet, Mobile, and Shared by all), built on the Meridian design system, in English and
Indonesian (`id/`, see "Languages"). The HTML is committed, so serving the site needs no build step.

## How the pages are made

| Part | Made by | From |
|---|---|---|
| `index.html`, `id/index.html`, `404.html`, `id/404.html`, `docs/index.html`, `id/docs/index.html` | `build.mjs` (Node 26.13.1, pnpm 11.24.0) | `content/home.en.mjs` and `content/home.id.mjs` (the copy, `notFound` for the 404 pages, `common` for the words every page shares) and `content/docs.en.mjs`, `content/docs.id.mjs` (the docs home). The markup is design round 4's (approved on 2026-12-22), class for class, so the pages match it 1:1; the 404 pages are Meridian's shared page |
| `pricing/`, `security/`, `compare/`, `download/` and the same under `id/` | `pages.mjs`, called by `build.mjs` | `content/<page>.en.mjs` and `content/<page>.id.mjs`, in the design's markup |
| the shared parts: head, header, footer, page frame, icons, drawings, logos, the mark | `parts.mjs` | Meridian's glyphs (`@efolusi/meridian/icons`) drawn at the design's 2 px stroke, `art/*.svg` (the round 4 drawings in the design's colours, inlined), `glyphs/*.svg` (product logos in the text colour, inlined), `brand/komando*.svg` (the mark: see "Logo") |
| `_shell/en/` and `_shell/id/`: `head.html`, `header.html`, `footer.html` | `build.mjs` | the same header and footer; `{{root}}` is the way up to `web/site/`, `{{switch}}` the address of the page in the other language, `data-nav="ID"` marks a link the builder sets `aria-current` on |
| `assets/meridian/` | `build.mjs` | copied from the pinned `@efolusi/meridian` package: `styles.css` (the tokens, the fonts and the element defaults), `components.css` (the docs pages), `not-found.css`, `tokens/`, the fonts and the licence |
| `docs/desktop|tablet|mobile/…`, `id/docs/…` | `docs/build_apps.py` | `docs/src/<platform>/*.md` and `*.id.md`, framed by the shell partials; the Indonesian words are in `i18n/apps.id.json` |
| `docs/cli/…`, `docs/shared/…`, `id/docs/…` | `scripts/docsgen` | Komando's `docs/features` and `docs/src/cli`, `docs/src/shared`, and their `*.id.md`, framed by the shell partials; the Indonesian words are in `i18n/docs.id.json` |
| `_redirects` (in `web/dist`) | `web/deploy/build_dist.py` | `redirects.json`: see "Redirects" |
| `assets/shots/<platform>/<name>-<theme>.png` | `web/deploy/sync_pictures.py` | the renders of the apps, listed in `pictures/pictures.json`: see "Pictures" |
| `docs/docs.css` | by hand | the docs pages (every page under `docs/` but the docs home) in the look of the round 4 docs home: the header's 1200 px width, the display title, the label breadcrumb, the dark code boxes, cards for the page list, the contents and the previous and next links; at 1280 px and wider "On this page" is a column at the right |
| `assets/site.css` | by hand | the CSS of design round 4 on Meridian's tokens, part by part: the tokens the design adds, the shell (header, footer, buttons, badges; the docs pages load it too), the base of the marketing pages (`body.pg`), the motion of design round 3's motion spec (hero entrance, stage build, the approval window, command pulse, typed session, step rail, card and button hover and press, Copy, FAQ, scroll reveals of each section's heading and main picture and of the parts that would hold still: the logo row, the pricing and compare tables and the limits list, each with its reduced-motion form), then each page under its own body class (`pg-home`, `pg-pricing`, `pg-security`, `pg-compare`, `pg-download`, `pg-docs`). Where a Meridian part looks different from the design, the design's look is written here |
| `assets/site.js` | by hand | the header menu on a phone, the Copy buttons (the check, "Copied" for 2 s, the status region), the moving drawings (every motion comes to rest within 5 s on its finished frame and plays again when the visitor points at a drawing, focuses something in its section or scrolls back to it, so no page has a pause button; reduced motion shows the finished frame; WCAG 2.2.2), the scroll reveals, the typed session and its step rail (each step is a button: it shows the session up to that step and stops the typing), the FAQ's height (180 ms open, 150 ms close), the docs search (a combobox over the site's own list of every docs page, drawn by `build.mjs`: typing filters it to eight rows with the words marked, the arrows move, Enter opens, Escape closes and then clears; an open state before a word and a no-match state that offers the feature guide; Ctrl-/ or Cmd-/ puts the cursor in it, a shortcut with a modifier for WCAG 2.1.4), the docs pages' "On this page" (it marks the section being read), the folding page list, and, in browsers that do not prerender (Safari, Firefox), fetching pages ahead with `rel=prefetch` on hover, focus or touch and for the header and previous/next links once loaded and in view; Chrome and Edge fetch ahead from the speculation rules file the pages name in a header (see `_headers` below). The theme button (light and dark only; a first visit follows the device; `localStorage` `efolusi-theme`, cookie `efolusi_theme`) is `marketing.js`, loaded before `site.js`; `build.mjs` copies it, `theme.js` and `theme-init.js` from the package into `assets/meridian/browser/`. Every page reads whole without `site.js` |

Build everything, in this order (the docs read the shell, so build it first). Each builder writes
both languages:

```bash
cd web/site && pnpm install && node build.mjs && node --test test/ && cd ../..
python3 -I web/site/docs/build_apps.py
go run scripts/docsgen/main.go -src KOMANDO/docs/features -tag vX.Y.Z -out web/site/docs
python3 -I web/deploy/test_build_dist.py && python3 -I web/deploy/test_redirects.py && python3 -I web/deploy/test_pictures.py && python3 -I web/deploy/check_pictures.py && python3 -I web/deploy/build_dist.py
(cd scripts/docsgen && gofmt -l . && go vet main.go main_test.go && go test main.go main_test.go)
```

A Meridian upgrade is a version bump in `package.json` and in the version that `test/meridian.test.mjs` and `test/build.test.mjs` assert, then the same commands.

## Drawings

Each file in `art/` is drawn in this order: the ground (the boards), then the dashed links, then the parts, each in a
`<g data-part="name">`, back to front. A link names its two parts (`data-link="a b"`) and runs on the ground from the
centre of one part's footprint to the centre of the other's, along the two ground axes, with one bend at most; because
it is painted before every part, each part hides its ends. A faint "Coming soon" part has an opaque face of the ground's
colour under each faint face, so no link shows through it. `test/art-links.test.mjs` checks these rules, that no link
passes under a third part, that at least four dashes show between two parts at the drawing's smallest size, and that a
padlock's shackle stands in the middle of its top face. A label (the suite's "Coming soon" badge, the hero's target
chips) stands clear of the drawing with a short upright leader to the middle of its part's top: the badge is placed in
the drawing's own units (`.art-soon` in `assets/site.css`), the chips at the stage's scale (`.tc1` to `.tc6`). When a
part moves, its label's place moves with it. A test passes some pictures that look wrong: look at every changed drawing
at 2x in both themes before calling it done.

## Draft pages (switched off)

Issues efolusi/komando#53 and #58. The Mac download, privacy, support and pricing pages are drafts in `content/drafts/`, in both languages. Since design round 4 (2026-12-22) the site has live pricing and download pages of its own (`pages.mjs`): the draft pricing page is superseded by the live one, and the draft Mac download page waits to become the Mac card of the live download page when the Mac app ships. A draft is told apart by its draft banner and its folder, never by its name. They are not in the navigation, not in the sitemap and not deployed: `build_dist.py` copies an allowlist and `content/` is not on it. `node build.mjs` renders them to `content/drafts/out/<lang>/<page>.html`, only so a reviewer can open them (noindex, a visible "Draft" banner, every open point shown as TODO).

| File | Holds |
|---|---|
| `content/drafts/config.json` | One place for the state: `switchedOn`, `downloadHost` (`komando.efolusi.com`, the product domain), `feedPath` and `archivePath` (the path convention on that host), `minMacOS`, and `macApp` (`released`, `version`, `sha256`, `releaseNotesUrl`) |
| `content/drafts/copy.en.mjs`, `copy.id.mjs` | The copy, block for block in both languages |
| `content/drafts/render.mjs` | The renderer `build.mjs` calls |
| `web/deploy/check_download.py` | The CI check: while off, nothing names the drafts and no fake version or checksum is in `config.json`; once switched on, the version, checksum, host, an empty TODO list and a real archive with the named sha256 are required |

Until the apps can be downloaded the download page says only that they are built and in testing and need an Apple Developer account first: no date, no link. The privacy text is copied from the apps repo's `PRIVACY.md`; the pricing text from `plans.md` ("What always stays free"). No price is named (none is decided yet).

The links inside the drafts (the home page, the guide and docs, the language switch) are relative and written for the current depth, `content/drafts/out/<lang>/`. They work when you open the built files there, and break if a page moves to another folder, so check them again when the pages are switched on and given their real addresses.

To switch on, after review: fill `config.json` (released, version, sha256, release notes), clear every TODO, add the pages to `build_dist.py`'s allowlist and to the navigation, then run `python3 -I web/deploy/check_download.py`.

From then on the footer also shows efolusi.com's Platform terms, Privacy notice and Status (`content/home.*.mjs`, `shell.footer.legal`).

## Logo

The mark and the tab icons are efolusi/efolusi's `brand/logos/` (commit 2c55a3e), copied as they are; the site draws
none of its own. The shape is the three chevrons; the colours are Komando's copper.

| Form | File | Where |
|---|---|---|
| With its box, `#CD8F69` with the mark in `#1E1A14`, the same in both themes | `brand/komando-box-light.svg`, `brand/komando-box-dark.svg` | the header (`markBox` in `parts.mjs`), the tab icons, the share picture |
| Without a box, copper: `#A8623A` on a light page, `#E7B496` on a dark one | `brand/komando-light.svg`, `brand/komando-dark.svg` | the footer of every page, the docs included (`--mark-plain` in `assets/site.css`) |
| One colour, in the text colour | `brand/komando.svg` | the compare page's disc |
| Tab icons: `favicon.ico` (16, 32, 48), `icon.svg` (light or dark box after the browser), `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | the site's root, from `brand/logos/favicons/komando/`, with `manifest.webmanifest` | every page's head (`iconLinks` in `parts.mjs`); the not-found pages show `icon.svg` |

The icon addresses carry `?v=` and the day the files were taken (`ICONS_V` in `parts.mjs`, and the manifest), so a
browser fetches new icons. A new logo release: copy the files again, change that day in both places, rebuild. `test/build.test.mjs`
holds the files to their sha256 and the colours to the approved ones.

## Social card

`share.jpg` (1200 by 630, the og and Twitter image) is drawn from `brand/share-card.html`: the Komando mark with its box, the home headline, no version number. To change it, edit that file and render it with headless Chrome, then convert to JPEG:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1200,630 --screenshot=/tmp/card.png "file://$PWD/web/site/brand/share-card.html"
sips -s format jpeg -s formatOptions 90 /tmp/card.png --out web/site/share.jpg
```

## Docs groups

The side navigation of every docs page shows four groups in this order, in both languages, and one place for what they share (the docs home is the design's page: the first five minutes, the agents card and the feature guide; a "Shared by all" breadcrumb goes to its feature guide)
(the design of 2026-12-05):

- **CLI** (`/docs/cli/`): the sections in `sections` in `scripts/docsgen/main.go` (Start here, What Komando manages, Safety and secrets, Reference). A page in no section stops the build, so a new feature page is placed on purpose. The section names are translated in `i18n/docs.id.json`.
- **Desktop**, **Tablet**, **Mobile** (`/docs/desktop/`, `/docs/tablet/`, `/docs/mobile/`): the apps' pages, `PAGES` in `docs/build_apps.py`. Each landing carries a status table of its systems (`STATUS`): built and in testing with no download, or planned with no date. Tablet is one page; its sidebar links the Mobile pages, so no fact is copied.
- **Shared by all** (`/docs/shared/`): install, targets, safety, secrets, settings, security standards, glossary, cloud plan; the list is `docs/nav.json`, one copy of each fact, linked from every group's sidebar.
- **Platform names** are the class, never a vendor: the addresses and the group names say `desktop`, `tablet`, `mobile`; a page about one system says so in its title ("What is different on iPad"). Indonesian: Desktop, Tablet, Ponsel (the glossary has no entry for these three yet).
- **Breadcrumbs:** `Docs > Platform > Page` (`Docs > Shared by all > Page`; `Docs > Platform` on a landing). One `nav` with an ordered list, the last item `aria-current="page"`; `breadcrumb` in `docs/build_apps.py` and in `scripts/docsgen/main.go`, styled by `.g-crumbs` in `docs/docs.css`. The label is translated ("Breadcrumb", "Jejak navigasi").
- **Titles:** `<Page> · <Platform> · Docs · Komando`, for example `Servers · CLI · Docs · Komando` and `Servers · Desktop · Docs · Komando`, because the groups share page names.
- **Agent skill:** `docs/src/cli/agent-skill.md` and `.id.md`, in the CLI's Safety and secrets section after `rotate`. Written only from the `docs/features` pages at the commit the docs name; the English feature pages cannot link to it, so the CLI home lead and `getting-started` do.
- **Cloud plan:** `docs/src/shared/cloud-plan.md` and `.id.md`. The plan is not live: the page says so and names no price or date. Write the real pages at private beta.

## Redirects

The site is a Worker with static assets. Its script runs only on the two home pages and `/en` (see "Language at the root"); every other address, these redirects among them, is served by Workers static assets, which read a `_redirects` file beside `_headers`.
`redirects.json` lists every address the site had before the docs were grouped by platform (`/docs/<page>/`, `/guide/` and
`/guide/<page>/`, site tag v0.17.24) and where it goes now: 55 pairs, in English; `build_dist.py` writes both languages
(`/id` in front) and each rule with and without its trailing slash, status 301, 220 lines, under the limit of 2,000.
`web/deploy/test_redirects.py` builds the site and checks that every target is a page in both languages, no rule hides a
page, there is no chain, and the file has every rule both ways. A fragment survives a redirect when the target has none:
`/docs/safety/#x` lands on `/docs/shared/safety/#x`. The old phone page `/guide/iphone-and-ipad/` was split, so its anchors
land on `/docs/mobile/`, whose first lines point to the pages the sections went to. The redirects stay as long as the site
lives; they are the addresses people and search engines hold, not a shim.

## Pictures

The site's pictures of the apps are real renders, never a design card, with sample data and a stand-in profile name. They
are on the docs pages. Since design round 4 the home page shows drawings of Komando's world (`art/`), not app screens. Each drawing says what it
shows in one sentence for a screen reader (`drawings` in `content/home.<lang>.mjs`); the hero's drawing is part of the
stage, which carries its own sentence. A part that is not built yet is drawn dashed and faded (`class="site-soon"` in the
SVG) with Meridian's soon badge on the drawing.

| Part | Job |
|---|---|
| `pictures/pictures.json` | the source list: for each picture its name, platform, source file, page or state of the app, what must be visible, alt text in both languages, `ready` or `pending`, and the sha256 of each copied file; at the top the apps build and commit the renders are from |
| `web/deploy/sync_pictures.py --from DIR` | copies the renders of a pictures folder (its `index.md` says `build:`, `commit:` and `profile: stand-in`) to `assets/shots/<platform>/<name>-<light or dark>.png`, 1280 × 820 (the render is 2560 × 1640, halved with macOS `sips`), and records them. A missing render leaves the entry `pending` |
| `web/deploy/check_pictures.py` | CI: fails when a page names a picture not in the list, the two languages name different pictures, a ready picture has a missing, wrong-sized or changed file (its sha256 differs from the list: run the sync again), a ready picture is named by no page, or a file belongs to no ready picture |
| `{shot:NAME\|caption}` in a page source | shows the picture, light and dark, once its entry is ready; left out while pending |

Now (apps build 853 plus `ca11521e`, profile name "You"): 9 ready (new-host, new-connection, edit-host, welcome, new-forward, vault, database-query, server-logs, server-updates) and 16 pending. A pending entry with a `hold` in `pictures.json` is never copied, even when a render exists: the hold says why (a word the code no longer uses, a render that shows the wrong state, a page not drawn yet). Every placed picture was read, light and dark, before it went in; the page caption says what the picture shows.

One naming pattern (`<platform>/<name>-<theme>.png`) and one size (1280 × 820). Tablet and Mobile have no pictures: the iPhone and iPad
apps have no snapshot path yet (the apps' `docs/snapshots.md` is the Mac app only), so those groups describe the app in
words.

## Languages

English is at `/`, Indonesian at `/id/`. Same slugs, so a switch between languages is one prefix
(`/docs/desktop/vpn/` and `/id/docs/desktop/vpn/`). Page list: `i18n/page-map.md`.

- **Twin rule.** A page is built in Indonesian only when it has an Indonesian source: the home page
  (`content/home.id.mjs`), a docs page with `docs/src/<group>/<slug>.id.md` (every docs page has one, and a test fails when
  the two languages differ). A page without a twin would not be built under `/id/`. A link to it from an Indonesian page goes to the English page. Its own
  language switch goes to the Indonesian docs home, which says the other pages are English.
- **Every page** has `<html lang>`, a canonical link, and `hreflang` links: `en` and `x-default` (the English page), and
  `id` when the twin exists. The header carries the language switch, the full name of the other language, named in the language it goes
  to, with `hreflang` (below 1200 px the globe alone, named by its label; a 44 px target on a phone).
- **Anchors.** An Indonesian page keeps its English page's heading anchors, heading by heading, so a link such as
  `/docs/desktop/log-in/#make-or-import-a-key` works in both languages. The build stops if the two sources have a different
  number of headings. Keep every Indonesian source heading for heading with its English page.
- **Words.** Page titles, summaries, groups, the interface text the builders write and the "coming" lists are in
  `i18n/apps.id.json` and `i18n/docs.id.json`; the home page's and the shell's are in `content/home.id.mjs`. A string
  that is missing stops the build: an Indonesian page never falls back to English.
- **Stays as it is** in both languages: product names, commands, flags, file names, error codes, and the app's own button
  and menu names (the drawn app screens are the app's English interface; only their description for screen readers and
  the few lines `content/home.id.mjs` names are Indonesian; there is no drawn Upgrade sheet any more: the editions table is
  text, because the sheet is not built).
- **Releases.** `set_release.py` writes the tag into the home and download pages of both languages, and the tag and the
  install script's sha256 into both first Desktop pages. Check the version numbers in the Indonesian copy against the release (`i18n/page-map.md`).
- A new language is a new folder beside `id/`, its `_shell/<lang>/` and word files; nothing else is hard-wired to two.

## Where the facts come from

| On the page | Source of truth |
|---|---|
| The release the pages name (the hero's "Production ready: CLI vX.Y.Z", the download page's badges and its Releases link) | Written in at release time, never fetched by the page: `python3 -I web/deploy/set_release.py vX.Y.Z` writes the tag into `content/home.en.mjs`, swaps it in every `data-release` element of the home and download pages and in the download page's `releases/tag/` link, writes the tag and the sha256 of that tag's `install.sh` into `docs/src/desktop/first-ten-minutes.md`, and rebuilds the Desktop docs. The install line on the home and download pages is the README's `/main/` line, as the design has it. Run it with each Komando release, in a site pull request; the steps up to the live page are "Release" in the repository `README.md`, and `web/deploy/check_release.py --live` checks the live page. The install script (from sgnd/komando#183 on) checks that the release is signed with the Komando project's key, as `komando update` does, and installs nothing otherwise; the page says so only once the tag it names holds that script |
| The release marker in every page's head, `<meta name="release" content="<full git sha>">` | Written at build time by `web/deploy/build_dist.py`, never committed: `GITHUB_SHA` in CI (on a `v*` tag it is the tag's commit) or `git rev-parse HEAD` of the checkout. `curl -s https://komando.efolusi.com/ \| grep 'name="release"'` shows which commit is live, as `GET /healthz` does for the APIs |
| Every `komando …` command | `komando schema` (v0.18.1): every command name on the English pages checked against the command list of the CLI repo on 2026-11-29 |
| Safety: queries read-only by default, targets you protect ask first (never "every target starts read-only") | sgnd/komando `docs/features/safety.md` at v0.33.1: line 36 (only `database KIND query`, `cache redis raw` and `cluster kubernetes raw` read unless `--write`) and lines 62 to 64 (a protected target asks before every command Komando does not know only reads); held by `test/cli-claims.test.mjs` |
| Install on Windows: the zip from the release (the download page) | sgnd/komando `install.sh` lines 34 to 36 and `README.md` (Install) at v0.33.1, and the release's assets (`gh release view v0.33.1 -R sgnd/komando --json assets`); held by `test/cli-claims.test.mjs` |
| Touch ID is named for a Mac only (the session's lede, its divider and step 3 on the home page; the security page's fourth check; the pricing table). The design said "then Touch ID" for every system and "A key press never allows" | sgnd/komando `docs/features/safety.md:250` and `settings.md:125` to `131` at v0.33.1: on macOS Allow once counts only after Touch ID, an Apple Watch or the login password; Windows keeps a plain window that counts a real mouse or keyboard, so a key press can allow there |
| Go version for `go install` | `go.mod` in sgnd/komando (`go 1.27.5`) |
| Apps: free, everything local; the upgrade (sync, teams, built-in AI, phone approval) coming, not built, no price, no buy link | Decided on 2026-11-12. The apps implement it on their branches: Mac `bfe3f07` (no trial, one Upgrade sheet, no Buy link), iPhone and iPad `3a6e85c` and `aa04a63` (an Upgrade section, nothing for sale), and `docs/product.md` `afe7d6c` |
| The apps, sync, approval from the phone, teams and the assistant carry the design's "Coming soon" badge while `content/drafts/config.json` says the Mac app is not released (2026-12-22: the product is shown as ready, so an unbuilt part is labelled) | held by `test/cli-claims.test.mjs` |
| Komando's window on the hero (komando needs your OK, Run a command on, Asked by, Status: Protected, Deny, Allow once, and the Indonesian words) | sgnd/komando `internal/cli/approval_words_id.go` at v0.33.1; held by `test/build.test.mjs` |
| Prices on the pricing page and the home page | sample prices, labelled on the page ("Sample prices, not final"); the paid plans are coming soon |

## Waiting on a decision

1. **The upgrade's name, price and how it is bought**, once it is built. The page lists it as coming, with no price
   and no link. The CLI's sync design (`docs/design/sync-security.md`, decision 4) says it is sold only through Apple
   in-app purchase.
2. **Downloads for the apps**: where Komando for Mac comes from (Developer ID outside the store, as the sync design
   says) and the App Store link for iPhone and iPad. The page has no download link for either yet.
3. **Privacy policy and terms**, before the page collects anything (an email form, a checkout).
4. **Marketing fonts**: the move to Meridian replaces Instrument Sans and DM Mono (chosen 2026-11-13) with
   Meridian's Figtree, Bricolage Grotesque and JetBrains Mono. Keep Meridian's, or keep the old pair as a brand
   override (`guidelines/theming.md`).

## Decided

- **Design round 4, 1:1** (2026-12-22): the round 4 design was approved, and the live pages match it 1:1. Since then the marketing pages and the docs home are the design's markup and CSS (`parts.mjs`, `build.mjs`, `pages.mjs`, `assets/site.css`), not Meridian's marketing components (`Hero`, `Section`, `SiteHeader`, `SiteFooter` and the rest); Meridian gives the tokens, the fonts, the glyphs and the theme script, and the docs pages keep Meridian's components. The words are the design's, except where a sentence was false about the command line (Touch ID is a Mac's; the README lists them under "Where the facts come from"). The older Meridian entries below describe the site before that day.
- **Page titles** (2026-11-27): the home page is `Komando · <tagline>`; every other page is `<Page> · Komando`, and a docs page puts its platform and `Docs` before the product (`Servers · CLI · Docs · Komando`, `Servers · Desktop · Docs · Komando`), because the groups share page names (the platform split of 2026-12-05 extended this pattern). The docs home is `Docs · Komando`. Indonesian: `Dokumentasi`.
- **Footer** (design round 4, 2026-12-22): `© <year> PT Efolusi Dunia Teknologi. The command line is free software under AGPL-3.0.` The design's line named the person; the site under efolusi names the company, as the holder decision of 2026-12-20 says. The year is worked out by `parts.mjs` (`YEAR`); the pages are committed, so rebuild in January. Platform terms, Privacy notice and Status (efolusi.com's pages and status page) show in the footer only when `content/drafts/config.json` has `switchedOn: true`.
- **Not-found pages**: `404.html` and `id/404.html`, with `"not_found_handling": "404-page"` in `wrangler.jsonc`. Cloudflare serves the nearest one up the path, so `/id/...` gets the Indonesian page. Since Meridian 2.6.0 each is Meridian's shared 404 page, both languages in each file (the page's own first), as the shared file has them: the Komando mark, one link home per language, two stylesheets (`assets/meridian/styles.css` and, since Meridian 2.8.0, `assets/meridian/not-found.css`), no script, no `<style>`, no `style` attribute, light or dark from the system (no theme script). It has no header, footer or Docs link any more. `build.mjs` writes both from `notFound` in `content/home.*.mjs`. Every address in them starts at the root, they carry `noindex` and are not in the sitemap.
- **Button sizes** (design round 4, 2026-12-22): the design's: 40 px (`btn-m`) in the header, 48 px elsewhere, 44 px on a phone; both hero actions one size.
- **Meridian 2.21.0** (2026-12-30, from 2.18.0): the site takes the tokens, `components.css` and `marketing.js` of 2.21.0 (one focus ring) and `@efolusi/meridian/lang` for the language at the root (see "Language at the root"). `SiteHeaderTools` and the new `SiteHeader` props change nothing here: since design round 4 the header is the site's own markup, and it already draws the tools in that order and form (language as globe and code, named `Bahasa Indonesia (ID)`, theme, GitHub as an icon, Download; `test/header-standard.test.mjs`).
- **Meridian 2.5.0** (2026-11-27): `data-shape="pill"` is on the `html` element of every page (the four builders and the drafts renderer), so buttons, tags and badges are pills and fields are 16 px; the site draws none of that. Page titles of the guide and the docs are `ef-page-title`, the "Coming" and "In testing" markers are Meridian's warning Badge, the agent names are Meridian's Tag, links in running text are Meridian's classless anchors (underlined by Meridian). The site has no `--ember-*` token, no text field and no forced-colors rule. Stays: the underline of the breadcrumb and the contents list (navigation lists, not running text) and the drawn app screens (`.kmd`) with the apps' own pill and blue.
- **Meridian 2.5.1** (2026-11-28): classless links in `li`, `td`, `caption`, `label` and the Alert description are underlined by Meridian too, so the site's own `li` and `td` underline rule in `guide.css` is deleted. The site has no `Input`, so the password reveal change does not apply.
- **Meridian 2.5.2** (2026-11-28): the link underline no longer reaches classless links inside `nav`, `role=navigation`, `menu`, `menubar`, `tablist` and `toolbar` (a defect of 2.5.1). The side navigation sits in a `nav`, so the site's `.g-side li a` rule is deleted. Links in running text are still underlined.
- **Meridian 2.6.0** (2026-11-28): the theme toggle is Meridian's (no border at rest, one size with the menu button and the language link, fill on hover only where a pointer can hover), so the `.ef-theme-toggle` block in `site.css` and tests 1, 2 and 5 of `test/theme-toggle.test.mjs` are deleted. The 404 pages are Meridian's shared page (see Not-found pages).
- **Meridian 2.11.0** (2026-12-03, from 2.6.0, through the unmerged 2.10.0 work of 2026-12-02): `build.mjs` copies `not-found.css` and the 404 pages link it after `styles.css` (the 404 rules left `styles.css` in 2.8.0). A hero pair of buttons is one width at 640 px and below, and the secondary button's edge is darker, 3:1 against its surface: both are look changes of the home page (checked on 2026-12-03). The header menu on a phone (860 px and below) lies over the page under the bar, over a scrim, with a Settings group; the page behind does not scroll; Escape, the scrim, the close button and a link close it. `header()` passes the theme button in `SiteHeader`'s `themeToggle` prop (the bar still shows it, the menu draws it in Settings), `languageSwitch` is a `LanguageSwitch` element, and `site.js` no longer swaps the menu icon (`SiteHeader` draws the menu and close glyphs both). `marketing.js` is the 2.11.0 copy.
- **Header** (2026-12-24, replaces the footer place of design round 4): the page links stand at the left, 32 px after the wordmark; the tools stand at the right in the order language, theme, GitHub, Download, as on the other Efolusi sites. The language link and Meridian's plain theme button left the footer, which the approved design draws without them. The page links fold into the menu below 1000 px; the phone menu is unchanged. Undo: put the two back into `footer()` in `parts.mjs`.
- **Footer** (2026-11-28): checked, nothing left to build: wording, entity and the computed year are in `build.mjs`; efolusi.com's legal links stay behind the draft pages switch.
- **Side list** (2026-11-28): under `pointer: coarse` each link of the page list is at least `--tap-min` (44 px) high, at every width; a mouse keeps the compact list.
- **Dashes** (2026-11-28): `scripts/docsgen` writes a number range such as `4–43` as `4 to 43` (`sampai` on an Indonesian page) and stops on any other en or em dash in a source, naming its line.

- **Fonts** (2026-11-13): the app screens drawn on the page (`.kmd`) use the system fonts like the apps
  (`-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif` and `ui-monospace, "SF Mono", Menlo,
  monospace`, from `design/tokens.json`). On a device without SF Pro the screens fall back to that system's own UI
  font. The marketing text uses Meridian's fonts (see Waiting on a decision, 5).
- **Domain** (2026-11-18): `https://komando.efolusi.com`, a subdomain of efolusi.com. The home page and
  the docs carry `<link rel="canonical">` and an absolute `og:image` on it (`SITE_URL` in
  `docs/build_apps.py`, `siteURL` in `scripts/docsgen`).
- **Hosting** (2026-11-18): a Cloudflare Worker with static assets, on `komando.efolusi.com`, deployed from
  `main` only. See "Git and deploy".

- **Meridian** (2026-11-20, issues #5 and #7): the site is built on `@efolusi/meridian`, as the
  rule for every product page asks.

## Dependencies

- **npm:** `pnpm-workspace.yaml` sets `minimumReleaseAge: 20160`, so pnpm takes a package only 14 days after its
  release. Our own packages (`@efolusi/*`) are exempt.
- **Go:** `scripts/docsgen` uses only the standard library, so it has no `go.mod` or `go.sum`. Go modules have no
  release age setting; a module added later is pinned by `go.sum`, and its age is checked by hand.
- **Wrangler:** `npx` in the deploy workflow does not read `pnpm-workspace.yaml`. The workflow names an exact
  version; check its age by hand when you change it. `npx` also resolves Wrangler's own dependencies at run
  time, with no age limit and no lockfile.

## Language at the root

The Efolusi sites share one rule (Meridian's `@efolusi/meridian/lang`): the stored choice (cookie `lang`), then the browser
language, then the country, then English. English stays at `/` and Indonesian at `/id/`.

- `worker.mjs` runs first on `/`, `/id`, `/id/`, `/en` and `/en/*` only (`run_worker_first` in `wrangler.jsonc`); every other page is a
  static asset. `build_dist.py` copies files by name, so the script is never published.
- A visit to `/` from outside the site is guessed: a reader whose language is Indonesian gets `307` to `/id/`, with
  `Cache-Control: private, no-store` and `Vary: Cookie, Accept-Language`. The English home carries the same headers,
  because it too depends on the guess. A guess is not stored.
- A visit from a page of this site is never guessed over: the language button stays a plain link. When it lands on the
  other home page, the page stores that language in the cookie for a year. The button on a deeper page leads to the twin
  page and stores nothing, since only the home pages run the script.
- `/en` and `/en/…` go `307` (`Cache-Control: private, no-store`, so no browser keeps it) to the same page without the prefix, on this host only.
- The script imports Meridian's `lang.js` from `assets/meridian/`, which `build.mjs` copies with the other Meridian files, so the deploy bundles it without installing anything. The site checks run `wrangler deploy --dry-run`.
- Workers logs and traces are off (`observability` in `wrangler.jsonc`): they may cost money.
- `test/worker.test.mjs` checks each step of the rule, an English browser from Indonesia (English), the cache headers and
  `/en`. Pages the script returns keep their `_headers` (checked with `wrangler dev`: the CSP is on `/id/`).

## Git and deploy

The site lives in `efolusi/komando`, under `web/site/`. It deploys as a Cloudflare Worker with static assets
(`wrangler.jsonc`, Worker `komando`, custom domain `komando.efolusi.com` only, the script `worker.mjs` on the home pages and `/en` only) from a `v*` tag on
`main` (`.github/workflows/deploy-site.yml`). Never serve `web/site` itself; serve what `web/deploy/build_dist.py`
writes to `web/dist/`:

- It copies only what a visitor needs (an allowlist: `index.html`, `404.html`, `share.jpg`, the tab icons and `manifest.webmanifest`, `assets/`,
  the docs pages (every platform folder) and `docs/docs.css`, and the same pages under `id/`, `id/404.html` among them). `build.mjs`, `content/`, `_shell/`, `glyphs/` (inlined into the pages at build time), `test/`, `node_modules/` and the
  notes stay behind. Hidden files and symbolic links are refused.
- It puts the release marker in the head of every page (see "Where the facts come from"), checks that each page has
  exactly one, and writes `sitemap.xml` (every page but the two not-found pages, with `hreflang` alternates for the pages that exist in both
  languages and a `lastmod`: the day the page's committed file last changed in git) and `robots.txt` (everything allowed, the sitemap's address).
- `web/deploy/search.py` writes what search and AI answer engines read beside the pages, from the built pages
  themselves: a JSON-LD block in the head of every page but the not-found pages (the home pages: efolusi.com's
  company record by its `@id`, the website, the command line as a `SoftwareApplication` whose author, copyright
  holder and publisher is the person who makes it; every other page a `BreadcrumbList`; a docs article also a
  `TechArticle` with `dateModified`, the same day as its `lastmod`), `llms.txt` (what Komando is, its facts, who makes
  it, every English docs page) and `llms-full.txt` (every English docs page as Markdown). The sitemap, `robots.txt`
  and both `llms` files are cached for an hour and served stale for a day while a new copy is read.
  `test/search.test.mjs` checks all of it, and that every page has its own title and description: the product pages
  a title of at most 60 characters and a description of 110 to 160; the docs pages that miss that today are listed in
  `test/search-gaps.json`, by cause, and the list may only shrink.
- It makes Meridian's `styles.css` one file: its `@import`s are inlined and `components.css` keeps only the rules whose
  `ef-` classes a page or a script uses (the pages render pixel for pixel as before; from about 69 KB of stylesheets in
  ten requests to 27 KB in two, gzip). `docs/docs.css` is published as `assets/docs.css`.
- It publishes every stylesheet without its comments (a `/*! licence */` stays; the sources keep theirs): the heaviest
  page's stylesheets go from 33 129 to 21 829 gzip bytes. `test/budget.test.mjs` holds them to 32 KB.
- It publishes every file under `assets/` with its content in its name (`site.<10 hex of its sha256>.css`) and rewrites
  every link to it: in the pages, in a stylesheet's `url()` and in a script's `import`. A changed file is a new address.
- It writes `_headers`: a Content-Security-Policy whose `script-src` is `'self'`, Cloudflare's analytics beacon and
  the sha256 of every inline script, worked out at each build (the site has none: Meridian's `theme-init.js` is a same-origin file in the
  head, so `'self'` covers it and no Meridian release can make a hash stale); `frame-ancestors 'none'`, HSTS, `nosniff`,
  a strict referrer policy, `Speculation-Rules: "/speculation-rules.json"` (the file it writes beside the pages:
  Chrome and Edge fetch a same-site page ahead when a link is held under the pointer for a moment, and draw it ahead
  when the link is pressed), and
  `Cache-Control: public, max-age=31536000, immutable` for `/assets/*` (safe because every name there carries its
  content: the files that keep their names, the licence and version texts and the icon credits, are published under
  `/notices/` instead). The pages keep the Workers default (`public, max-age=0, must-revalidate`), so a deploy is
  seen at once. Nothing loads from a CDN: Meridian's CSS and fonts are served from `assets/meridian/`. `style-src` is
  `'self'` only: no page has a `style="..."` attribute or a `<style>` element, and the build stops when one does.
- `test/budget.test.mjs` builds the output into a scratch folder and holds every page to its speed budget (gzip bytes
  of the page, of its stylesheets, its scripts and the fonts it preloads, and the number of those requests).
- It writes `_redirects` from `redirects.json` (see "Redirects").

Check it locally with `npx wrangler@4.164.0 dev` after `build_dist.py`.

# Komando site

The website of Komando at <https://komando.efolusi.com>, in English and Indonesian: the home, pricing, security, compare and download pages, and the docs, grouped by platform (CLI, Desktop, Tablet, Mobile, and Shared by all).
The command line is free and open source; the Komando apps are coming soon.
It is static HTML served by the Cloudflare Worker `komando` (`wrangler.jsonc`).

- `web/site/`: the pages. How they are built and where each fact comes from: `web/site/README.md`.
- `web/deploy/`: `build_dist.py` writes `web/dist` and its `_headers`; `set_release.py` writes a Komando release into
  the pages; `check_release.py` says when the checkout or the live site names an older release (see "Release").
- `scripts/docsgen/`: builds the command line docs from Komando's `docs/features`.

The Komando command line, with its install line, is at <https://github.com/sgnd/komando>.

## Develop

```bash
python3 -m http.server 8767 --bind 127.0.0.1 --directory web/site
python3 -I web/deploy/test_build_dist.py
python3 -I web/deploy/build_dist.py
```

The page tests are `node --test test/` in `web/site` (after `pnpm install`); the browser tests
skip when no Chrome is found (set `CHROME` to its path). The full build order is in `web/site/README.md`, "How the
pages are made", and `.github/workflows/site.yml` lists what CI runs on a pull request.

## Deploy

`.github/workflows/deploy-site.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.

The deploy job, in order:

1. Refuses anything but a `v*` tag whose commit is on `main`.
2. Refuses a tag whose commit is the live release's commit or does not hold it (an older commit, or an old side
   branch merged into `main` after the live release): no tag goes backwards. The live commit is the home page's
   `<meta name="release">`; when it cannot be read, this only warns, so a broken site stays fixable by a new tag.
3. Refuses a commit whose home page names an older Komando release than the newest one
   (`check_release.py`; a failed GitHub lookup only warns).
4. Builds `web/dist` and deploys it.
5. Reads the live site (`check_release.py --live --sha <tag commit>`): it waits up to two minutes until both home pages
   (`/` and `/id/`) carry the tag's commit in `<meta name="release">`, then checks that they name the same release as
   the commit and that it is the newest one. A red last step means the deploy did not reach visitors, or the page lags.

The site's `v*` tags are the site's own numbers, one patch higher than the last site tag (`git tag --sort=-v:refname`).
They are not the Komando release the page names: site tag `v0.16.2` shipped Komando `v0.17.0`.

## Release

The Komando release the site names lives in one place, `web/site/content/home.en.mjs` (`release`).
Only `web/deploy/set_release.py` writes it, and it writes the same tag into the home and download pages, in both languages,
and into both first Desktop pages (with the sha256 of that tag's `install.sh`).
The page never asks GitHub at build or visit time.

Checklist for each Komando release (CLI tag `vX.Y.Z` in sgnd/komando), the same day:

1. The Komando release `vX.Y.Z` is published (it is "Latest" on <https://github.com/sgnd/komando/releases>).
2. In a site branch from `main`: `python3 -I web/deploy/set_release.py vX.Y.Z`. It reads that tag's `install.sh`, writes
   the tag and its sha256, and rebuilds the Desktop docs. Commit every file it changed, run the site checks
   (`web/site/README.md`) and open a pull request.
3. Merge it on green CI. "Site release check" on `main` turns green.
4. Tag `main` with the next site tag and push the tag. "Deploy site" deploys it and ends with the live check.
5. Done when that run is green. Check from outside at any time:

   ```bash
   python3 -I web/deploy/check_release.py --live
   ```
6. After the deploy, check the live not-found pages (the `_headers` rules apply to their body): an unknown path at the
   root and one under `/id/` must answer `404` with the page of its language and carry the `Content-Security-Policy`
   header.

   ```bash
   curl -s -D - -o /dev/null https://komando.efolusi.com/no-such-page | grep -iE '^(HTTP|content-security-policy)'
   curl -s -D - -o /dev/null https://komando.efolusi.com/id/no-such-page | grep -iE '^(HTTP|content-security-policy)'
   ```

Every January, rebuild the site (`web/site/README.md`, "How the pages are made") and release it: the footer year comes from the clock of
the build, so the committed pages keep last year's until then.

"Site release check" (`.github/workflows/site-release-check.yml`, not a required check) runs the same script: on each
push to `main` it checks the committed release; every day, and by hand (`gh workflow run site-release-check.yml`), it
checks the live site. Its message names the fix:

| The check says | Fix |
|---|---|
| the home page (or the live page) names `vA`, the newest Komando release is `vB` | steps 2 to 4 with `vB` |
| the live page names `vA`, this checkout names `vB` | step 4: the release is merged, not deployed |
| `https://komando.efolusi.com/` serves commit `X`, not the deployed `Y` | the deploy did not reach visitors: run "Deploy site" again on the tag |

A lookup of the newest release that fails (no network, a rate limit) only warns, so a GitHub outage blocks nothing.
To go back to an older site, revert on `main` and tag again; the deploy refuses a commit that names an older Komando
release than the newest one.

## Security

Report a security problem privately, as [SECURITY.md](SECURITY.md) says, not in a public issue.

## Licence

The [Efolusi Reference License](LICENSE): you may read the source and run the site on your own machine to see how
Meridian is wired. The Komando command line has its own licence, AGPL-3.0.

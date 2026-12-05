# Page map

The site has 65 pages per language, 130 in all (counted 2026-12-05: home 1, docs 64). Every page has an Indonesian twin under `/id/`. Paths keep the English slugs, so a switch between languages is one prefix. The addresses name a platform class (`cli`, `desktop`, `tablet`, `mobile`) or `shared`, never a vendor.

| Page | English | Indonesian | Built by | Source |
|---|---|---|---|---|
| Home | `/` | `/id/` | `build.mjs` | `content/home.en.mjs`, `content/home.id.mjs` (from `i18n/home.id.md`) |
| Docs home (the four platforms, then Shared by all) | `/docs/` | `/id/docs/` | `scripts/docsgen` | `nav.json`, `i18n/docs.id.json` |
| CLI home | `/docs/cli/` | `/id/docs/cli/` | `scripts/docsgen` | `sections` in `scripts/docsgen/main.go` |
| CLI pages (22) | `/docs/cli/<slug>/` | `/id/docs/cli/<slug>/` | `scripts/docsgen` | komando `docs/features/<slug>.md`, or for `getting-started`, `switch-from-termius` and `agent-skill` `docs/src/cli/<slug>.md`; Indonesian twin `docs/src/cli/<slug>.id.md` |
| Shared pages (8) | `/docs/shared/<slug>/` | `/id/docs/shared/<slug>/` | `scripts/docsgen` | komando `docs/features/<slug>.md`, or for `cloud-plan` `docs/src/shared/cloud-plan.md`; Indonesian twin `docs/src/shared/<slug>.id.md` |
| Desktop home | `/docs/desktop/` | `/id/docs/desktop/` | `docs/build_apps.py` | `docs/src/desktop/index.md`, `PAGES`, `STATUS` |
| Desktop pages (22) and What is coming | `/docs/desktop/<slug>/` | `/id/docs/desktop/<slug>/` | `docs/build_apps.py` | `docs/src/desktop/<slug>.md` and `.id.md`; `coming` is made from `COMING` |
| Tablet (one page) | `/docs/tablet/` | `/id/docs/tablet/` | `docs/build_apps.py` | `docs/src/tablet/index.md` and `.id.md`, `STATUS` |
| Mobile home | `/docs/mobile/` | `/id/docs/mobile/` | `docs/build_apps.py` | `docs/src/mobile/index.md`, `PAGES`, `STATUS` |
| Mobile pages (5) and What is coming | `/docs/mobile/<slug>/` | `/id/docs/mobile/<slug>/` | `docs/build_apps.py` | `docs/src/mobile/<slug>.md` and `.id.md`; `coming` from `COMING` |
| 404 | (Worker `404-page`) | (nearest one up the path) | `build.mjs` | `notFound` in `content/home.*.mjs` |

Old addresses (`/docs/<page>/`, `/guide/…`) redirect: `redirects.json`, 55 pairs per language.

Rules for the build:

- `<html lang="en">` on English pages, `<html lang="id">` on Indonesian ones; every page links its twin with `<link rel="alternate" hreflang>`, plus `hreflang="x-default"` pointing to the English page.
- The header and the footer carry a language switch that keeps the path (`/docs/desktop/vpn/` and `/id/docs/desktop/vpn/`).
- An Indonesian page keeps the heading anchors of its English page.
- Commands, flags, file names and error codes stay as they are in both languages; only the prose is translated.
- The sitemap (`sitemap.xml`, written by `web/deploy/build_dist.py`) lists both trees, with `hreflang` alternates on every page that exists in both languages; it does not list the old addresses.
- Check the version numbers in the copy (v0.23.1, Go 1.27.4, Claude Opus 5.5) against the release at publish time.

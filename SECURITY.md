# Security

This repository holds the website of Komando, served at
[komando.efolusi.com](https://komando.efolusi.com). A security problem here is
one in the site itself: its pages, its headers and Content-Security-Policy, or
its deploy workflow.

## Report a problem

Please do not open a public issue for a security problem. Report it privately,
through GitHub's private vulnerability reporting for this repository:

1. Open the [Security tab](https://github.com/efolusi/komando/security).
2. Click **Report a vulnerability**.

Include what you found, how to reproduce it, and what an attacker could do with
it. Once it is fixed, the next release of the site says that a security fix
shipped.

A problem in the Komando command line belongs in
[sgnd/komando](https://github.com/sgnd/komando/security), not here.

## Supported versions

Only the release that the live site serves gets fixes. The
`<meta name="release">` tag of a page names its commit.

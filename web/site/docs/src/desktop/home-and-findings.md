Home is the first place in the sidebar (⌘1). It tells you what needs attention, what is running, and what happened lately, so you do not have to read komando's output.

## The three sections

- **Needs attention**: up to two findings, each one sentence ("web-1 allows root to log in with a password."), what the button does, and the button. A finding is something komando's health check, its doctor, found wrong.
- **Running now**: VPNs and forwards that are up. A line for background jobs comes with the Jobs screen, which is coming soon. {coming:held-screens}
- **Recent activity**: what happened lately, with a link to the **Audit log**.

When nothing needs attention, the section says "Everything looks fine." with **Refresh**.

{shot:home|Home: Needs attention with two findings, Running now and Recent activity.}

## Fix a finding

Each finding has one button. What it does:

- **Fix**: komando changes the setting for you. It asks first, "Run the fix?", and shows what changes and the exact command, each word as it will run, with any hidden character spelled out. Click **Run the Fix**.
- **Protect Host** or **Protect Connection**: marks the target protected, so every change on it asks first. It asks "Protect staging-db?" first.
- **Remove Connection**, **Remove Host** or **Remove Group**: takes out what the finding names, such as a connection that copies another one. It asks first.
- **Add Password**: opens a sheet to save the missing password. See [Vault](docs:desktop/vault#a-missing-password).
- **View**: opens the target's tab.
- **How to Fix**: for something komando cannot change for you, because it needs a file, a value or a decision only you have. It shows komando's own words and the command to run, with **Copy Command**, which copies one line and says "Copied". It changes nothing. Click **Close** when you are done.

A finding gets a one-click button only when its command changes komando's own setup on this Mac and needs no safety flag. A command that runs on a server, such as restarting a service, always shows under **How to Fix**, for you to run yourself.

After a fix, a banner says "Done. web-1 is fixed; the finding clears on the next check."

**Cancel** on any question changes nothing. On a protected target the question also says komando will run it with `--yes`.

## Every finding

Click **View all** in Needs attention. The Findings page, under **Safety** in the sidebar, lists every finding, then **Passed** with the checks that are fine. **Refresh** runs the checks now.

## Security updates

A card for servers with security updates waiting is coming to Home. {coming:home-updates} Today, open a server's [Updates](docs:desktop/updates) tab.

## On the command line

`komando doctor` runs the same checks.

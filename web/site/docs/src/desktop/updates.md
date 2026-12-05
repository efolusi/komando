> The Updates tab only reads today. Installing updates and the Reboot button are not in the app yet. {coming:held-screens}

The **Updates** tab shows the updates a server is waiting for, the security ones first. It also tells you when a server needs a reboot to finish an update.

## See what is waiting

Open the server and click the **Updates** tab. Komando asks the server which updates are waiting; this changes nothing.

**Updates waiting** lists each package: its name, the version installed, the new version, and its kind. Security updates are marked **Security** and come first. The line under the title says how many, such as "12 updates, 3 of them for security."

**About these updates**, on the right, says which tool installs packages on the server (apt, dnf and the like), how old its package list is, whether it needs a reboot, and which services need a restart after an update.

If nothing is waiting, the tab says "web-1 is up to date" and how old the package list is.

{shot:server-updates|The Updates tab on web-1 when nothing is waiting: Updates waiting, and About these updates.}

## Get the newest list

A server only knows about updates in its package list. If the list is old, click **Refresh** under About these updates. It downloads the newest list and checks again; it installs nothing. On a protected server it asks first.

## Install updates

Installing updates is not in the app yet. Where the buttons would be, the tab shows **Install updates** with "Not in this version of komando." There is no **Allow changes** box on this tab. Install them on the command line (see below).

## Reboot when an update needs it

When an update needs a reboot, a card at the top says "web-1 needs a reboot to finish an update." and why, such as "The new Linux kernel starts after a reboot." The **Reboot…** button is not in the app yet: the card says "Not in this version of komando." Reboot the server on the command line.

komando never reboots a server on its own.

Security updates will also show on Home. {coming:home-updates}

## When it can't

- Some package tools (apk, zypper, pacman) cannot say which updates are security ones through komando: the list then has no **Kind** column, and the line under the title only counts the updates.

## The System row

The **System** row of **About these updates**, and **Right now**, **System** and **Up for** on the server's Overview, are not in the app yet. {coming:held-screens}

## On the command line

`komando snippet exec pkg-security web-1` and `komando snippet exec pkg-upgradable web-1` read the same, installing goes through `komando host ssh exec web-1 --sudo -- apt-get install -y --only-upgrade PACKAGE`, and a reboot is `komando host ssh exec web-1 --sudo -- systemctl reboot`.

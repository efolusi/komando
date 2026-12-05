The **Logs** tab reads what a server writes down as it runs: its system journal, one service's log, or a log file. You can read the last lines. Following new ones as they arrive is not in the app yet. {coming:held-screens}

## Read the logs

1. Open the server and click the **Logs** tab.
2. In the first menu, pick what to read:
   - **System Journal**: everything systemd records on the server. This is the default.
   - **Service…**: one service's log. Type its name, such as `nginx`, and press Return.
   - **Log file…**: a file. Type its full path, such as `/var/log/nginx/error.log`, and press Return.
3. In the second menu, pick how much: **Last 100 lines**, **Last 200 lines** (the default), **Last 1,000 lines**, or a time: **Last 15 minutes**, **Last hour** or **Last 24 hours**. A log file has no times, so pick a number of lines for it.

Each line shows the time, the program that wrote it, and its text. Warnings show in yellow and errors in red. The newest line is at the bottom.

{shot:server-logs|The Logs tab on web-1: the system journal, the last 200 lines.}

## Follow new lines

Following is not in the app yet: the status bar says "Follow: Not in this version of komando." Click **Refresh** (⌘R) to read again, or follow the log on the command line (see below).

## "Cut short"

When the server had more lines than you asked for, the status bar says so, for example "Cut short: only the last 200 lines. Pick more lines to see further back." Pick a bigger number in the second menu to read further.

## If something goes wrong

- Only part of the log shows: a yellow banner says "You see only what this login user may read. The log may hold more.", with **Read with sudo**. It reads that source again through `sudo` on the server.
- komando failed: a red banner with its message and hint, and **Try Again**. When the log needs root, the banner also has **Read with sudo**.

## On the command line

`komando snippet exec logs web-1 --var unit=nginx` reads a service's journal, `komando host ssh exec web-1 --sudo -- tail -n 200 PATH` a file, and `journalctl -f` in `komando host ssh shell web-1` follows one.

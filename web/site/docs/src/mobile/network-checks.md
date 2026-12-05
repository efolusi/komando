## The read key and Network checks

The phone uses two keys, both in its secure chip:

- The **read key** works without Face ID. It can only read.
- The **change key** works only after Face ID. It is used when you change something.

With komando 0.15.0 and newer, the read key also stays off the network. It can read how your servers are doing, but it cannot make a server or the komando computer reach out to another address. So a stolen or tricked read key cannot send your data somewhere else.

### What works without Network checks

- Home, Targets and Activity.
- **Test Connection**.

**Right now** on a server (CPU, memory and disk), the **Health** and **Disk** quick checks read this way, and the **Services** check are not in the app yet. {coming:held-screens}

### What needs Network checks

- Network checks, such as a `curl` or `nc` run on the server, which reach the network from it.
- Running a snippet other than health and disk from Shortcuts.

Without Network checks, such a check stops and says so, with komando's own message. Nothing runs.

### Turn Network checks on

Network checks is a switch on Welcome, above **Copy Both Lines**. It is off at first.

1. In Settings, tap **Forget This Computer** (**Forget This Mac** when komando runs on your Mac), or start on Welcome.
2. Turn **Network checks** on.
3. Tap **Copy Both Lines**.
4. On the komando computer, open `~/.ssh/authorized_keys`. Delete the phone's old read line, then paste the new lines.
5. On the phone, type the address and tap **Connect**.

Settings then says what the read key may do: "Reads only, no network" or "Reads, with network checks".

### When the line and the switch differ

Pairing checks that the read key's line on the komando computer matches the switch. When they differ it pairs nothing and says, for example, "The read key's line on mac-mini does not allow network checks, but Network checks is on here." This happens when an older line for the same key is still in `authorized_keys` (the first line wins), or when you changed the switch after copying the lines.

Delete the old line and paste the lines again, or turn the switch to match the line you want to keep.

### After you update komando

Pull down to refresh on the phone. It reads komando's version again on every refresh, so you do not need to pair again.

With a komando older than 0.15.0 nothing changes: the read key reads as before, the switch has no effect, and Settings says "Reads only".

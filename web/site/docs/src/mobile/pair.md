The phone does not run komando itself. It talks to the machine where komando lives, over SSH: a server, or your Mac with Remote Login turned on.

## Pair the phone

1. Open the app. It says "Komando on call".
2. The phone makes two keys, kept in its secure chip: one that "Reads, without Face ID" and one for "Changes, after Face ID". Leave **Network checks** off unless you need it (see [The read key and Network checks](docs:mobile/network-checks#the-read-key-and-network-checks)). Tap **Copy Both Lines**.
3. Add the two lines to `~/.ssh/authorized_keys` on the machine that runs komando. Each line lets komando decide what that key may run.
4. Under "2. Where komando lives", type its `user@address` and tap **Connect**.
5. The first time, the phone shows the machine's identity. Run the command it shows on that machine, compare, and tap **It Matches, Trust This Host**.

The phone needs a passcode. Without one it says "Set a passcode first: Settings → Face ID & Passcode." komando on that machine must be version 0.13.0 or newer; the phone says so plainly when it is older. The read key's network rule below needs komando 0.15.0.

To look around first, tap **Try the Demo**. It shows sample servers and findings, nothing real.


## If pairing goes wrong

- The machine does not accept the phone's key: add the lines again, exactly as copied.

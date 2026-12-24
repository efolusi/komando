# Switch from Termius

Bring your Termius hosts into komando through an SSH config file, and find where each everyday task lives once your servers are there.

Termius and komando both keep a list of your servers and log in to them over SSH.

## Bring your hosts over

komando does not read Termius's data. It reads an SSH config file, the plain list of hosts that `ssh` itself uses:

1. Put your hosts in `~/.ssh/config`, one `Host` block each, if they are not there already. Copy the address, user, port and key path from each host in Termius.
2. See what komando would add, without adding anything:
   `komando import ssh-config --dry-run`
3. Import them, for example into a group:
   `komando import ssh-config --group work`
4. Check that komando can log in to all of them:
   `komando test @work`

To read another file, add its path: `komando import ssh-config FILE`. `ProxyJump` lines come in too, so a server behind a jump host keeps its way there.

Importing the same file again changes nothing, and komando lists whatever it could not import, with the reason.

## Passwords and keys

An SSH config file holds no passwords. At your terminal, komando asks for a password when a server wants one, as `ssh` does. To save it once in komando's vault, so that scripts and AI agents can log in too:

```bash
komando host ssh edit web1 --ask-password      # stored as credential:web1-pass
```

Or move to a key. komando makes one and puts it on your servers, logging in with their current login to do it:

```bash
komando credential key create deploy
komando credential key install deploy @work --set-default
```

Keys that already work with `ssh` on this computer work with komando too. More in [Servers](servers.md#log-in-with-a-key).

## Where everyday tasks live

| Task | In komando |
|------|------------|
| Open a terminal on a server | `komando host ssh shell web1` |
| Run one command on many servers | `komando host ssh exec @web -- uptime` |
| Save a command and run it again | `komando snippet create` and `komando snippet exec` ([Running commands](commands.md#snippets-ready-made-and-saved-commands)) |
| Copy files to and from a server | `komando copy` ([Files](files.md#copy-files)) |
| Copy from one server to another | `komando copy web1:/var/backups/db.sql.gz web2:/var/backups/` |
| Forward a port | `komando host ssh tunnel start db1 -L 15432:localhost:5432` ([Private servers and tunnels](tunnels.md#forward-any-port)) |
| Reach a server through a jump host | `komando host ssh add db1 admin@10.0.0.5 --via bastion` |
| Keep passwords and keys | `komando credential` ([Secrets](secrets.md)) |

Typed alone at your terminal, most of these ask for what is missing, one line at a time.

## What works differently

- **It is a command line.** Every task is a command you can type, put in a script, or hand to an AI agent. Free komando apps for Mac, iPhone and iPad that run these same commands are coming soon; the [Desktop](site:docs/desktop/), [Tablet](site:docs/tablet/) and [Mobile](site:docs/mobile/) docs describe them.
- **AI agents use it safely.** Passwords stay in komando's vault, and no komando command shows them to an agent. Connect yours with `komando agent skill install` ([Getting started](getting-started.md#5-connect-your-ai-agent)).
- **Production asks first.** Mark a server with `komando host ssh edit web1 --protected`, and every change on it needs a yes ([Safety](safety.md)).
- **More than servers.** The same list holds databases, caches, queues, storage, clusters and VPNs.
- **A record of everything.** `komando audit list` shows what was done, and by whom.

## Moving to another computer

`komando export --to komando-backup.json` saves your servers, connections, VPNs and saved commands, with no passwords. On the other computer, `komando import komando komando-backup.json` brings them back. The details are in [Moving in and moving computers](import.md#move-to-another-computer).

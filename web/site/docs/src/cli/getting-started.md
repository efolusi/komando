# Getting started

Install komando, add one server, check that komando can log in, look around on it and connect your AI agent, all from a terminal.

komando is one program you run in a terminal.

## 1. Install komando

Copy the install line from [Install komando in one line](site:download/) on the download page and paste it into a terminal (on macOS the **Terminal** app). On Windows, and for other ways to install, read [Install, update, remove](install.md).

Then check that it works:

```bash
komando version
```

It says `command not found`? The installer put komando in a folder your terminal does not look in yet. Run the `export PATH=...` line it printed, and add that line to `~/.zshrc` (macOS) or `~/.bashrc` (Linux) so it stays.

## 2. Add a server

Type `komando` alone and pick Servers, or type `komando host ssh add`, and answer the questions on one screen: a name, the address, the user, the port, how komando logs in, and whether it is production. Set `prompt_style` to `lines` if you want one question per line. komando shows the full command before it runs, so next time you can type it yourself:

```bash
komando host ssh add web1 ubuntu@203.0.113.10
```

If `ssh` already works on this computer, komando usually works too: it uses the same keys and the same ssh-agent. More about logins in [Servers](servers.md).

Already have a list of servers in `~/.ssh/config`? Bring them all in at once. The dry run shows what would be added first:

```bash
komando import ssh-config --dry-run
komando import ssh-config
```

Other sources, such as a `.env` file, `~/.pgpass` or PuTTY, are in [Moving in and moving computers](import.md).

## 3. Check it and look around

```bash
komando test web1      # can komando log in?
komando snippet exec facts web1     # what is this server, and what needs attention?
```

The `facts` snippet reports the OS, CPU, memory, disk, load, the package manager and the tools that are installed. It also says what needs attention, such as an OS that no longer gets security updates. More in [Health and network checks](health.md).

Run one command, or open a shell on the server:

```bash
komando host ssh exec web1 -- uptime
komando host ssh shell web1
```

Everything after `--` is the command that runs on the server. [Running commands](commands.md) shows long tasks and saved commands too.

## 4. Protect production

Mark a production server as protected. Every change on it then asks you first, at your terminal:

```bash
komando host ssh edit web1 --protected
```

[Safety](safety.md) explains what komando stops, and what to do when it stops you.

## 5. Connect your AI agent

```bash
komando agent skill install
```

This connects your agent (Claude Code, Codex, Cursor or Gemini CLI) to komando. Passwords stay in komando's vault, and no komando command shows them to the agent. Run it again after each `komando update`. [Agent skill](agent-skill.md) says what it sets up and what still asks you first.

## Where to go next

- [Targets](targets.md): work on one server, a group, a tag or everything at once.
- [Files](files.md): read, edit and copy files safely.
- [Databases](databases.md) and [Caches](caches.md): query them from the same command line.
- [Glossary](glossary.md): the words komando uses, in plain language.

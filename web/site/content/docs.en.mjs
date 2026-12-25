// The English copy of the docs home, word for word the approved design of round 4 (2026-12-22). The first five minutes
// are the command line's README at the release the home page names (README.md:55, 93-101, 110, 119-127; AGENTS.md:9).
// The Indonesian twin is docs.id.mjs; build.mjs renders both to docs/index.html and id/docs/index.html.

export const meta = {
  title: 'Docs · Komando',
  description: 'Everything komando does, step by step: the first five minutes, the guide for AI agents and one page per kind of work.',
};

export const hero = {
  label: 'Docs',
  title: 'Everything komando does, step by step',
  lede: 'Start with five minutes, then find any task in the feature guide. Every page names the exact command.',
  search: 'Search the docs by task, target or command',
  searchLabel: 'Search the docs',
  results: 'Docs pages',
  // shown in the open list before a word is typed; {n} is the number of pages
  hint: 'Type a task, a target or a command. {n} pages to search.',
  // {n} pages match; the list itself shows at most eight
  found: '{n} pages match.',
  found1: 'One page matches.',
  // {q} is what was typed
  noMatch: 'No page matches “{q}”. Try one word, such as database or VPN, or open the feature guide below.',
  guide: 'Open the feature guide',
};

export const start = {
  title: 'Your first five minutes',
  steps: [
    ['See what Komando does', 'At your terminal it opens a menu with six groups.', 'komando'],
    ['Add a server', 'It asks one question per line, then shows the command it made.', 'komando host ssh add web1 ubuntu@203.0.113.10 --protected'],
    ['Test it and look around', 'Can Komando reach it, and what is this server?', 'komando test web1'],
    ['Give it to your AI agent', 'Restart the agent, then ask: why is web1 slow?', 'komando agent skill install'],
  ],
  // step 4 points down to the agents section
  more: 'More below',
};

export const agents = {
  title: 'For AI agents',
  lede: 'The skill teaches these agents to use Komando.',
  // sgnd/komando v0.33.1: internal/capability/agent.go:10, internal/engine/caller.go:42-47
  names: ['Claude Code', 'Codex', 'Cursor', 'Gemini CLI'],
  chipsLabel: 'Agents the skill teaches',
  other: 'Any other agent: set this in the environment it runs commands in.',
  // internal/cli/guide.go:45; internal/engine/caller.go:48 lists it, and :69-83 count any value
  env: 'KOMANDO_AGENT=1',
  action: 'Read AGENTS.md',
  page: 'https://github.com/sgnd/komando/blob/main/AGENTS.md',
};

export const guides = {
  title: 'The feature guide',
  lede: 'One page per kind of work.',
  open: 'Open',
  topics: [
    ['server', 'Servers', 'Run commands, sessions, files and tunnels.', 'docs/cli/servers/'],
    ['database', 'Databases', 'Query, back up and restore.', 'docs/cli/databases/'],
    ['zap', 'Caches and queues', 'Read keys, peek at topics and messages.', 'docs/cli/caches/'],
    ['hard-drive', 'Storage', 'Buckets and file servers.', 'docs/cli/storage/'],
    ['network', 'Clusters and registries', 'Kubernetes, Docker Swarm, OCI images.', 'docs/cli/cluster/'],
    ['lock', 'VPNs', 'Reach things behind a private network.', 'docs/cli/vpn/'],
    ['key', 'Secrets', 'The vault, keys and password references.', 'docs/shared/secrets/'],
    ['shield-check', 'Safety', 'Protected targets, approvals, the audit log.', 'docs/shared/safety/'],
  ],
};

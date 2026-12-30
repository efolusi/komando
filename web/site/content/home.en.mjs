// The English copy of the home page and the shell, word for word the approved design of round 4 (2026-12-22), except
// where a sentence of the design says more than the command line does (listed in the README, "Words held to the command
// line"). A field named *Html holds a little inline markup (code, a data-release span); every other field is plain text.
// The Indonesian twin is home.id.mjs; build.mjs renders both. Every sentence about the command line is held to
// sgnd/komando at the release below: the file and line of each is in test/cli-claims.test.mjs and the README.

import { CONTACT, NEW_ISSUE, RELEASES } from './contact.mjs';

export const release = 'v0.35.0';

export const meta = {
  lang: 'en',
  title: 'Komando · the DevOps workspace for you and your AI agent',
  description: 'One safe gate for every server, database, cache, queue, bucket, cluster and VPN. Your AI agent does the work; a protected change waits for your yes.',
  ogDescription: 'Your AI agent runs the command, you give the yes. Protected targets ask first, passwords stay in a sealed vault, and every command is recorded.',
};

export const shell = {
  brandLabel: 'Komando home',
  skip: 'Skip to content',
  navLabel: 'Main',
  menu: 'Open menu',
  menuClose: 'Close menu',
  download: 'Download',
  // label is the name in full, in the language it goes to
  // the header's language button shows the code of the language it switches to; its name and tooltip say it in full
  switch: { hrefLang: 'id', code: 'ID', label: 'Bahasa Indonesia' },
  nav: [
    { id: 'product', label: 'Product', page: '' },
    { id: 'pricing', label: 'Pricing', page: 'pricing/' },
    { id: 'compare', label: 'Compare', page: 'compare/' },
    { id: 'docs', label: 'Docs', page: 'docs/' },
  ],
  footer: {
    tagline: 'The DevOps workspace for you and your AI agent. Every server, database and cluster behind one safe gate.',
    columns: [
      { heading: 'Product', links: [
        { label: 'Overview', page: '' },
        { label: 'Pricing', page: 'pricing/' },
        { label: 'Compare', page: 'compare/' },
        { label: 'Download', page: 'download/' },
      ] },
      { heading: 'Trust', links: [
        { label: 'Security', page: 'security/' },
        { label: 'Limits', page: 'security/#limits' },
        { label: 'Report a flaw', page: 'https://github.com/sgnd/komando/blob/main/SECURITY.md' },
      ] },
      { heading: 'Docs', links: [
        { label: 'Get started', page: 'docs/cli/getting-started/' },
        { label: 'Feature guide', page: 'docs/#guides' },
        { label: 'For AI agents', page: 'docs/#agents' },
      ] },
      { heading: 'Project', links: [
        { label: 'Source on GitHub', page: 'https://github.com/sgnd/komando' },
        { label: 'Releases', page: RELEASES },
        { label: 'Open an issue', page: NEW_ISSUE },
        { label: CONTACT, page: `mailto:${CONTACT}` },
        { label: 'License', page: 'https://github.com/sgnd/komando/blob/main/LICENSE' },
      ] },
    ],
    // {year} is worked out by build.mjs
    rights: '© {year} PT Efolusi Dunia Teknologi. The command line is free software under AGPL-3.0.',
    // efolusi.com's pages; they show only once the draft pages are on
    legal: [
      { label: 'Platform terms', href: 'https://efolusi.com/en/terms' },
      { label: 'Privacy notice', href: 'https://efolusi.com/en/privacy' },
      { label: 'Status', href: 'https://stats.uptimerobot.com/SrVLCmD6V7' },
    ],
    star: 'Star on GitHub',
    starLabel: 'Komando on GitHub',
  },
};

// The not-found page: a title, one sentence, one link home (Meridian 404.html).
export const notFound = {
  title: 'Page not found',
  sub: 'The link may be old, or the page was renamed. Go back to the home page and look from there.',
  home: 'Back to home',
};

// Words every page shares.
export const common = {
  copy: 'Copy',
  copied: 'Copied',
  copiedStatus: 'Install command copied.',
  commandCopied: 'Command copied: komando host ssh exec web1 --yes -- systemctl restart nginx.',
  // a docs home line's Copy: what the status region says, with the line copied
  copiedLine: 'Copied: {line}.',
  blockedStatus: 'The browser blocked the clipboard. The command is selected: press Cmd-C or Ctrl-C.',
  copyInstall: 'Copy the install command',
  ready: 'Available now',
  soon: 'Coming soon',
};

// What each drawing shows, read out by a screen reader (one sentence each).
export const drawings = {
  hero: 'Your AI agent asks to restart nginx on web1; Komando stops it at the gate until you click Allow once on your own screen, then records who asked and who allowed.',
  suite: 'One Komando engine in the middle, linked to the command line on a laptop, which works today, and drawn dashed to the apps on a desktop screen, a phone and a sync server, which are coming soon.',
  reach: 'Komando in the middle of eight tiles: servers, databases, caches, queues, storage, clusters, registries and VPNs.',
  safe: 'A laptop linked to a card of names in front of a locked safe: the agent sees only the names, never the stored values.',
  record: 'Five records in a row, each pinned to the one before it: a chain in which an edited record breaks its link.',
  install: 'A laptop linked to a parcel with a shield on it: the installer checks the release signature before Komando goes on the computer.',
};

export const hero = {
  title: 'Your AI agent runs the command. You give the yes.',
  sub: 'Komando is the DevOps workspace for you and your AI agent. Every server, database, cache, queue, bucket, cluster and VPN sits behind one safe gate, and a protected change waits for you.',
  primary: 'Download Komando',
  secondary: 'Watch a real session',
  installShort: 'curl -fsSL …/sgnd/komando/main/install.sh | sh',
  bubble: { author: 'Claude Code', text: 'nginx on web1 stopped answering. You said yes, so I will restart it.' },
  command: 'komando host ssh exec web1 --yes -- systemctl restart nginx',
  // komando's own window, its real words (internal/cli/approval_words_id.go at the release)
  window: { label: 'Komando approval window: Run a command on web1, Deny or Allow once', panel: 'komando needs your OK', title: 'Run a command on web1', askedBy: 'Asked by Claude Code', status: 'Status: Protected', deny: 'Deny', allow: 'Allow once' },
  chips: [['web1', 'protected'], ['prod-db', 'postgres'], ['prod-k8s', 'kubernetes'], ['prod-redis', 'redis'], ['office', 'wireguard'], ['backups', 's3']],
  chipsLabel: 'The targets on the picture',
  audit: 'Recorded: who asked, who allowed, what ran',
  factsHtml: [
    ['shield-check', `Production ready: CLI <span data-release>${release}</span>`],
    ['monitor', 'macOS, Linux and Windows'],
    ['message-square', 'Claude Code, Codex, Cursor, Gemini CLI'],
    ['github', 'Free and open source, AGPL-3.0'],
  ],
};

export const works = {
  title: 'Works with what you already run',
  logos: ['postgresql', 'mongodb', 'clickhouse', 'snowflake', 'redis', 'apachekafka', 'rabbitmq', 'natsdotio', 'kubernetes', 'docker', 'wireguard', 'openvpn', 'tailscale'],
  more: 'And MySQL, Oracle, SQL Server, BigQuery, Memcached, Amazon S3 and SQS, Google Cloud Storage and Pub/Sub, Azure Blob, Cisco AnyConnect and GlobalProtect.',
};

export const suite = {
  title: 'One workspace for DevOps, on every screen',
  lede: 'The command line is the engine and it is ready today. The apps, sync and teams run on the same engine and the same safety rules.',
  cli: {
    title: 'Komando command line',
    body: 'One file for macOS, Linux and Windows, with its own SSH, database and VPN clients built in.',
    lines: ['komando test web1', 'komando database postgres query prod-db "select now()"', 'komando agent skill install'],
    points: [
      'Reads unless you say otherwise; dangerous commands stop',
      'Passwords sealed in a vault your agent cannot read through Komando',
      'Text for you, JSON for your agent, a record of everything',
    ],
    primary: 'Download the CLI',
    secondary: 'Read the docs',
  },
  items: [
    ['laptop', 'Apps for Mac, iPhone and iPad', 'Terminal tabs, files and your whole inventory, run by the same engine.'],
    ['smartphone', 'Approve from your phone', 'Your agent asks; your phone shows the command; you allow it once.'],
    ['refresh-cw', 'Sync between your devices', 'End-to-end encrypted. The server holds only what it cannot read.'],
    ['users', 'Teams', 'Shared vaults with roles, team approvals and a recovery kit.'],
    ['message-square', 'Built-in AI assistant', 'Ask about a server in your own words, inside the apps.'],
  ],
};

// A real run, in the order the command line answers (common.go:355, approval_hint.go:47, caches.md:169).
export const session = {
  title: 'One change on a protected server, start to end',
  lede: 'The agent\'s terminal with Komando\'s own messages. The window, and on a Mac the Touch ID check, happen on your screen, not in the agent\'s.',
  tab: 'Claude Code',
  asks: 'Claude Code asks you in the chat. You say yes.',
  screen: 'On your screen: Allow once, then on a Mac Touch ID.',
  stepsLabel: 'The four steps',
  step: 'Step',
  steps: [
    ['message-square', 'The agent tries', 'web1 is protected, so Komando stops the restart, exits 6 and says what to do next.'],
    ['user', 'The agent asks you', 'In the chat. It adds `--yes` only after you agree.'],
    ['fingerprint', 'You allow it once', 'Komando\'s own window on your screen, then on a Mac Touch ID. Deny, and nothing runs.'],
    ['file-text', 'It is recorded', 'Who asked, who allowed, what ran. `komando audit check` finds an edited record.'],
  ],
};

export const callers = {
  title: 'Who runs the command decides who is asked',
  lede: 'The same command, three callers. Komando tells them apart and never lets an agent answer for you.',
  cards: [
    ['user', 'You, at a terminal', 'Komando asks first. The default answer is No.', 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]'],
    ['code', 'A script or a CI job', 'Nothing is asked. It stops with exit 6 and a code. A CI job is never a person.', '  "ok": false,\n  "error": {\n    "code":\u00a0"PROTECTED_TARGET",\n    …'],
    ['message-square', 'Your AI agent', 'Never asked in its own terminal. With `--yes`, a window opens on your screen.', 'Run a command on web1\nAsked by Claude Code\nCommand: systemctl restart nginx\n[\u00a0Deny\u00a0]  [\u00a0Allow\u00a0once\u00a0]'],
  ],
};

export const kinds = {
  title: 'Every target, one way to name it',
  lede: 'Add a target once. You, your scripts and your agent reach it by its name.',
  rows: [
    ['server', 'Servers', 'docs/cli/servers/', [':SSH', ':WinRM'], false],
    ['database', 'Databases', 'docs/cli/databases/', ['postgresql', 'mongodb', 'clickhouse'], true],
    ['zap', 'Caches', 'docs/cli/caches/', [':Redis', ':Memcached', ':Valkey'], true],
    ['layers', 'Queues', 'docs/cli/queues/', ['apachekafka', 'rabbitmq', 'natsdotio'], true],
    ['hard-drive', 'Storage', 'docs/cli/storage/', [':S3', ':GCS', ':Azure Blob'], true],
    ['network', 'Clusters', 'docs/cli/cluster/', ['kubernetes', 'docker:Docker Swarm'], false],
    ['package', 'Registries', 'docs/cli/registry/', [':Docker Hub', ':GHCR', ':Harbor'], true],
    ['lock', 'VPNs', 'docs/cli/vpn/', ['wireguard', 'openvpn', 'tailscale'], true],
    ['globe', 'Sites', 'docs/cli/sites/', [':Internal pages via a bastion or VPN'], false],
    // the sixth field marks a kind the command line does not have yet: it shows "Coming soon" (see test/home-features)
    ['key-round', 'Credential stores', 'docs/cli/servers/#passwords-from-your-password-manager', [':AWS Secrets Manager', ':HashiCorp Vault'], true, true],
  ],
  more: 'and more',
};

export const vault = {
  title: 'Passwords stay in the vault, away from your agent',
  lede: 'The agent works with names. Komando fetches the value, uses it and keeps it out of what the agent reads.',
  chip: 'Only names are shown',
  points: [
    ['key', 'Sealed with AES-256-GCM, the key in your OS keychain', false],
    ['eye-off', 'No Komando command shows an agent a value', false],
    ['triangle-alert', 'Not sealed against other programs that run as your user', true],
  ],
  // the Security page left the header's links (one header for every product site); it keeps this link and the footer's
  more: 'How Komando keeps you safe',
};

export const record = {
  title: 'A record that shows when someone edits it',
  lede: 'Every command lands in the audit log: who ran it, which agent, where, and the result.',
  chip: 'Each record carries the hash of the one before',
};

export const plans = {
  title: 'Free for you, paid for teams',
  lede: 'Security is never a paid extra.',
  plans: [
    { name: 'Free', price: '$0', per: '', note: 'The command line today, the apps when they ship.', ready: true,
      points: ['Every target kind', 'Vault, approvals, audit log', 'Agent skill for your AI agent'], action: 'Download', page: 'download/' },
    { name: 'Pro', pop: true, price: '$9', per: 'a month', note: 'For one person on several devices.', ready: false,
      points: ['Everything in Free', 'Sync between your devices', 'Approve from your phone, AI assistant'], action: 'See Pro', page: 'pricing/' },
    { name: 'Team', price: '$15', per: 'a user a month', note: 'For teams that share servers.', ready: false,
      points: ['Everything in Pro', 'Shared vaults with roles', 'Team approvals, recovery kit'], action: 'See Team', page: 'pricing/' },
  ],
  compare: 'Compare every plan',
};

export const faq = {
  title: 'Questions people ask first',
  lede: 'The answers come from the README and the safety guide.',
  // the words of the lede that link their source
  sources: [['README', 'https://github.com/sgnd/komando#readme'], ['safety guide', 'docs/shared/safety/']],
  items: [
    ['What is Komando?', 'Komando is a free, open-source command line for the DevOps work you share with your AI agent. Your servers, databases, caches, queues, buckets, clusters and VPNs sit behind one safe gate: passwords stay in its vault, and a change to a target you protect waits for your yes.'],
    ['Can my agent see my passwords?', 'No Komando command shows a password to an agent, and a value in a server\'s output is hidden as well as Komando can. The vault is not sealed against other programs that run as your user.'],
    ['Which agents does it work with?', '<code>komando agent skill install</code> teaches Claude Code, Codex, Cursor and Gemini CLI to use Komando. For any other agent, set <code>KOMANDO_AGENT=1</code> in the environment it runs commands in.'],
    ['Does Komando send anything about me?', 'No. It has no usage statistics and no crash reports. At most once a day it asks GitHub for the newest release tag, and <code>komando config set update_notice off</code> stops that.'],
    ['What does it cost?', 'The command line is free and open source under AGPL-3.0. The apps will be free for one person. Sync, approval from your phone, the AI assistant and teams are the paid plans, coming soon.'],
    ['Which systems does it run on?', 'The command line runs on macOS, Linux and Windows. On macOS and Linux one line installs it; on Windows you take the zip from the release. The Komando apps for desktop, tablet and phone are coming soon.'],
    ['What if a server\'s host key changes?', 'Komando refuses to connect and says so (<code>HOSTKEY_MISMATCH</code>). The first time, it shows you the key\'s fingerprint.'],
  ],
};

export const closing = {
  title: 'Start with the free command line',
  primary: 'Download Komando',
  secondary: 'Read the docs',
};

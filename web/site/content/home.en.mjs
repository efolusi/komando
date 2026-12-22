// The English copy of the home page and the shell. build.mjs renders it with Meridian's marketing components.
// A field named *Html holds a little inline markup (code, links, strong); every other field is plain text.
// The Indonesian twin is home.id.mjs; build.mjs renders both. Every sentence about the command line is held to
// sgnd/komando at the release below: the file and line of each is in test/cli-claims.test.mjs and the README.

export const release = 'v0.33.0';
export const installSha = '1cc33f33ea8397f726e091d1689e2d53f14f58ec5baf8bd2259833e056f2f073';

export const meta = {
  lang: 'en',
  title: 'Komando · the DevOps workspace for you and your AI agent',
  description: 'Your AI agent runs the command, you give the yes. One safe gate for every server, database, cache, queue, bucket, cluster and VPN. The command line is free and open source.',
  ogDescription: 'Your AI agent runs the command, you give the yes. Protected targets ask first, passwords stay in a sealed vault, and every command is recorded.',
};

export const shell = {
  brandLabel: 'Komando home',
  skip: 'Skip to content',
  // label is the name in full (the footer link), short the code the header switch shows
  switch: { hrefLang: 'id', label: 'Bahasa Indonesia', short: 'ID', ariaLabel: 'Baca halaman ini dalam bahasa Indonesia' },
  nav: [
    { id: 'product', label: 'Product', page: '' },
    { id: 'pricing', label: 'Pricing', page: 'pricing/' },
    { id: 'compare', label: 'Compare', page: 'compare/' },
    { id: 'security', label: 'Security', page: 'security/' },
    { id: 'docs', label: 'Docs', page: 'docs/' },
  ],
  install: 'Install komando',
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
        { label: 'Report a flaw', href: 'https://github.com/sgnd/komando/blob/main/SECURITY.md' },
      ] },
      { heading: 'Docs', links: [
        { label: 'Get started', page: 'docs/cli/getting-started/' },
        { label: 'Command line', page: 'docs/cli/' },
        { label: 'Apps', page: 'docs/desktop/' },
        { label: 'For AI agents', page: 'docs/cli/agent-skill/' },
      ] },
      { heading: 'Project', links: [
        { label: 'Source on GitHub', href: 'https://github.com/sgnd/komando' },
        { label: 'Releases', href: 'https://github.com/sgnd/komando/releases' },
        { label: 'License', href: 'https://github.com/sgnd/komando/blob/main/LICENSE' },
      ] },
    ],
    // {year} is worked out by build.mjs. The three links are efolusi.com's and show only once the draft pages are on.
    rights: '© {year} PT Efolusi Dunia Teknologi. All rights reserved.',
    legal: [
      { label: 'Platform terms', href: 'https://efolusi.com/en/terms' },
      { label: 'Privacy notice', href: 'https://efolusi.com/en/privacy' },
      { label: 'Status', href: 'https://stats.uptimerobot.com/SrVLCmD6V7' },
    ],
    trademarks: 'Product names and logos are trademarks of their owners.',
  },
};

// The not-found page (rows W43, W68): a title, one sentence, one link home (Meridian 404.html).
export const notFound = {
  title: 'Page not found',
  sub: 'The link may be old, or the page was renamed. Go back to the home page and look from there.',
  home: 'Back to home',
};

// Words every page shares: the Copy button, the pause button of a moving picture, the plan marks.
export const common = {
  copy: 'Copy',
  copyInstall: 'Copy the install command',
  pause: 'Pause motion',
  play: 'Play motion',
  ready: 'Available now',
  sample: 'Sample prices, not final',
};

// What each drawing shows, read out by a screen reader (one sentence each).
export const drawings = {
  suite: 'One komando engine in the middle, linked to the command line on a laptop, which works today, and drawn dashed to the apps on a desktop screen, a phone and a sync server, which are coming soon.',
  reach: 'komando in the middle of eight tiles, one for each kind of target it reaches: servers, databases, caches, queues, storage, clusters, registries and VPNs.',
  safe: 'A laptop whose line stops short of a locked safe: the agent never reaches the stored values and sees only their names.',
  record: 'Five records in a row, each pinned to the one before it: a chain in which an edited record breaks its link.',
  install: 'A laptop linked to a parcel with a shield on it: the installer checks the release signature before komando goes on the computer.',
};

export const hero = {
  title: 'Your AI agent runs the command. You give the yes.',
  sub: 'komando is the DevOps workspace for you and your AI agent. Every server, database, cache, queue, bucket, cluster and VPN sits behind one safe gate, and a change on a protected target waits for you.',
  primary: 'Download komando',
  secondary: 'See a real session',
  installLabel: 'Install command',
  // The picture on the stage: the agent's message, komando's own window (its real words, approval_words_id.go) and the targets.
  stageLabel: 'Claude Code asks to restart nginx on web1. komando opens its own window on your screen: Run a command on web1, Deny or Allow once.',
  bubble: { author: 'Claude Code', text: 'nginx on web1 stopped answering. You said yes, so I will restart it.' },
  command: 'komando host ssh exec web1 --yes -- systemctl restart nginx',
  window: { panel: 'komando needs your OK', title: 'Run a command on web1', askedBy: 'Asked by Claude Code', status: 'Status: Protected', deny: 'Deny', allow: 'Allow once' },
  chips: [['web1', 'protected'], ['prod-db', 'postgres'], ['prod-k8s', 'kubernetes'], ['prod-redis', 'redis'], ['office', 'wireguard'], ['backups', 's3']],
  audit: 'Recorded: who asked, who allowed, what ran',
  facts: [
    ['shield-check', 'Command line ready today'],
    ['monitor', 'macOS, Linux and Windows'],
    ['message-square', 'Claude Code, Codex, Cursor, Gemini CLI'],
    ['github', 'Free and open source, AGPL-3.0'],
  ],
};

export const works = {
  title: 'Works with what you already run',
  logos: [['postgresql', 'PostgreSQL'], ['mysql', 'MySQL'], ['mongodb', 'MongoDB'], ['clickhouse', 'ClickHouse'], ['snowflake', 'Snowflake'], ['redis', 'Redis'], ['apachekafka', 'Kafka'], ['rabbitmq', 'RabbitMQ'], ['natsdotio', 'NATS'], ['kubernetes', 'Kubernetes'], ['docker', 'Docker Swarm'], ['wireguard', 'WireGuard'], ['openvpn', 'OpenVPN'], ['tailscale', 'Tailscale']],
  more: 'And Oracle, SQL Server, BigQuery, memcached, Amazon S3 and SQS, Google Cloud Storage and Pub/Sub, Azure Blob, AnyConnect and GlobalProtect.',
};

// The old tool and the komando line that does the same job (approved 2026-12-03; stays).
export const oneCommand = {
  titleHtml: 'The komando command line puts SSH sessions, a database client, <span class="nw">redis-cli</span>, storage consoles, kubectl and VPNs behind one command.',
  ledeHtml: 'It gives your AI agent the same reach, and no komando command shows it a <strong>single password</strong>.',
  swapLabel: 'The tool you use today and the komando line that does the same job',
  swap: [
    ['ssh', 'komando host ssh exec web-1 -- uptime'],
    ['psql', 'komando database postgres query prod-db "select count(*) from users"'],
    ['redis-cli', 'komando cache redis raw prod-redis -- GET session:42'],
    ['aws s3 ls', 'komando storage s3 object list backups 2026/'],
    ['kubectl', 'komando cluster kubernetes raw prod-k8s -- get pods'],
    ['wg-quick', 'komando vpn wireguard start office'],
  ],
  agentsHtml: 'AI agents komando recognises by itself. For any other agent, set <code>KOMANDO_AGENT=1</code>.',
  agents: [
    ['claude-code', 'Claude Code'],
    ['openai', 'Codex'],
    ['cursor', 'Cursor'],
    ['gemini', 'Gemini CLI'],
  ],
};

export const suite = {
  title: 'One workspace for DevOps, on every screen',
  lede: 'The command line is the engine. The apps, sync and teams run on the same engine and the same safety rules.',
  cli: {
    title: 'komando command line',
    body: 'One file for macOS, Linux and Windows, with its own SSH, database and VPN clients built in.',
    host: 'Three first commands',
    lines: ['komando test web1', 'komando database postgres query prod-db "select now()"', 'komando agent skill install'],
    points: [
      'Queries only read unless you add <code>--write</code>; dangerous commands stop',
      'Passwords sealed in a vault that no komando command shows your agent',
      'Text for you, JSON for your agent, a record of everything',
    ],
    primary: 'Download the command line',
    secondary: 'Read the docs',
  },
  items: [
    ['laptop', 'Apps for Mac, iPhone and iPad', 'Terminal tabs, files and your whole inventory, run by the same engine.'],
    ['smartphone', 'Approve from your phone', 'Your agent asks, your phone shows the command, you allow it once.'],
    ['refresh-cw', 'Sync between your devices', 'End-to-end encrypted. The server holds only what it cannot read.'],
    ['users', 'Teams', 'Shared vaults with access levels, and approval by a second person.'],
    ['message-square', 'Built-in AI assistant', 'Ask about a server in your own words, inside the apps.'],
  ],
};

// A real run, in the order the command line answers (common.go:355, approval_hint.go:47, caches.md:169).
export const session = {
  title: 'One change on a protected server, start to end',
  lede: 'The agent\'s terminal with komando\'s own answers. komando\'s window opens on your screen, not in the agent\'s.',
  host: 'Claude Code',
  lines: [
    { type: 'cmd', text: 'komando host ssh exec web1 -o json -- systemctl restart nginx' },
    { type: 'out', text: '{ "ok": false,' },
    { type: 'danger', text: '"error": { "code": "PROTECTED_TARGET",' },
    { type: 'out', text: '"message": "this changes protected server: web1",' },
    { type: 'out', text: '"hint": "check with --dry-run, ask the user; once they agree, run it again with --yes (komando then asks them in a window on their screen)" } }' },
    { type: 'cmd', text: 'echo $?' },
    { type: 'out', text: '6' },
    { type: 'info', text: 'Claude Code asks you in the chat. You say yes.' },
    { type: 'cmd', text: 'komando host ssh exec web1 --yes -- systemctl restart nginx' },
    { type: 'info', text: 'On your screen: Allow once (on a Mac, then Touch ID).' },
    { type: 'cmd', text: 'komando host ssh exec web1 -- systemctl is-active nginx' },
    { type: 'success', text: 'active' },
  ],
  stepsLabel: 'The four steps',
  steps: [
    ['message-square', 'The agent tries', 'web1 is protected, so komando stops the restart, exits 6 and says what to do next.'],
    ['user', 'The agent asks you', 'In the chat. It adds --yes only after you agree.'],
    ['fingerprint', 'You allow it once', 'komando\'s own window on your screen, and on a Mac Touch ID after it. Deny, and nothing runs.'],
    ['file-text', 'It is recorded', 'Who asked, who allowed, what ran. komando audit check finds an edited record.'],
  ],
};

export const callers = {
  title: 'Who runs the command decides who is asked',
  lede: 'The same command, three callers. komando tells them apart and never lets an agent answer for you.',
  cards: [
    { icon: 'user', title: 'You, at a terminal', body: 'komando asks first. The default answer is No.', host: 'Your terminal',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 -- systemctl restart nginx' }, { type: 'question', text: 'web1 (protected): about to run `komando host ssh exec web1 -- systemctl restart nginx`, which can change it. Continue? [y/N]' }] },
    { icon: 'code', title: 'A script or a CI job', body: 'Nothing is asked. It stops with exit 6 and a code. A CI job is never a person.', host: 'CI job',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 -- systemctl restart nginx' }, { type: 'danger', text: 'PROTECTED_TARGET  exit 6' }] },
    { icon: 'message-square', title: 'Your AI agent', body: 'Never asked in its own terminal. With --yes, komando\'s window opens on your screen.', host: 'Agent terminal',
      lines: [{ type: 'cmd', text: 'komando host ssh exec web1 --yes -- systemctl restart nginx' }, { type: 'info', text: 'komando needs your OK: Deny or Allow once' }] },
  ],
};

export const kinds = {
  title: 'Eight kinds of target, one way to name them',
  lede: 'Add a target once. You, your scripts and your agent reach it by its name.',
  rows: [
    ['server', 'Servers', [], 'SSH, with sessions that survive a dropped connection'],
    ['database', 'Databases', ['postgresql', 'mysql', 'mongodb', 'clickhouse', 'snowflake'], 'Oracle, SQL Server, BigQuery'],
    ['zap', 'Caches', ['redis'], 'Valkey, memcached'],
    ['layers', 'Queues', ['apachekafka', 'rabbitmq', 'natsdotio'], 'SQS, Pub/Sub'],
    ['hard-drive', 'Storage', [], 'S3, Google Cloud Storage, Azure Blob, SFTP, SMB, FTP'],
    ['network', 'Clusters', ['kubernetes', 'docker'], 'Kubernetes, Docker Swarm'],
    ['package', 'Registries', [], 'Container registries'],
    ['lock', 'VPNs', ['wireguard', 'openvpn', 'tailscale'], 'AnyConnect, GlobalProtect, IPsec'],
  ],
};

export const vault = {
  title: 'Passwords stay in the vault, away from your agent',
  lede: 'The agent works with names. komando fetches the value, uses it and keeps it out of what the agent reads.',
  chip: 'Only names are shown',
  points: [
    ['key', 'Sealed with AES-256-GCM, the key in your OS keychain', false],
    ['eye-off', 'No komando command shows an agent a value', false],
    ['triangle-alert', 'Not sealed against other programs that run as your user', true],
  ],
};

export const record = {
  title: 'A record that shows when someone edits it',
  lede: 'Every command lands in the audit log: who ran it, which agent, where, and the result.',
  chip: 'Each record carries the hash of the one before',
  host: 'Audit check',
  lines: [{ type: 'cmd', text: 'komando audit check' }, { type: 'danger', text: 'AUDIT_TAMPERED  exit 1' }, { type: 'out', text: 'the audit log chain is broken at line …' }],
};

export const plans = {
  title: 'Free for you, paid for teams',
  lede: 'Security is never a paid extra.',
  plans: [
    { name: 'Free', price: '$0', per: '', note: 'The command line today, the apps when they ship.', ready: true,
      points: ['Every kind of target', 'Vault, approvals, audit log', 'Agent skill for your AI agent'], action: 'Download', page: 'download/' },
    { name: 'Pro', pop: true, price: '$9', per: 'a month, sample', note: 'For one person on several devices.', ready: false,
      points: ['Everything in Free', 'Sync between your devices', 'Approve from your phone, AI assistant'], action: 'See Pro', page: 'pricing/' },
    { name: 'Team', price: '$15', per: 'a user a month, sample', note: 'For teams that share servers.', ready: false,
      points: ['Everything in Pro', 'Shared vaults with access levels', 'Approval by a second person'], action: 'See Team', page: 'pricing/' },
  ],
  compare: 'Compare every plan',
};

export const faq = {
  title: 'Questions people ask first',
  lede: 'The answers come from komando\'s README and its safety guide.',
  items: [
    ['Can my agent see my passwords?', 'No komando command shows a password to an agent, and a value in a server\'s output is hidden as well as komando can. The vault is not sealed against other programs that run as your user, an agent\'s shell included.'],
    ['Which agents does it work with?', '<code>komando agent skill install</code> teaches Claude Code, Codex, Cursor and Gemini CLI to use komando. For any other agent, set <code>KOMANDO_AGENT=1</code> in the environment it runs commands in.'],
    ['Does komando send anything about me?', 'No. It has no usage statistics and no crash reports. At most once a day it asks GitHub for the newest release tag, and <code>komando config set update_notice off</code> stops that.'],
    ['What does it cost?', 'The command line is free and open source under AGPL-3.0. The apps will be free for one person. Sync, approval from your phone, the AI assistant and teams are the paid plans, coming soon.'],
    ['What if a server\'s host key changes?', 'komando refuses to connect and says so (<code>HOSTKEY_MISMATCH</code>). The first time, it shows you the key\'s fingerprint.'],
  ],
};

export const install = {
  title: 'Install komando on macOS, Linux or Windows',
  copy: 'Copy command',
  // {release} is the tag; the link keeps data-release so set_release.py finds it
  ledeHtml: 'One line installs release <a href="https://github.com/sgnd/komando/releases/tag/{release}" data-release>{release}</a>. Then run <code>komando version</code> to check it. Coming from v0.17? Read <a href="docs/shared/install/#update-to-v0180">Update to v0.18.0</a> first: the move to the new store format starts with a dry run. The source is on <a href="https://github.com/sgnd/komando">GitHub</a>.',
  unix: {
    title: 'macOS, Linux and Windows',
    body: 'Open a terminal and run this line. On Windows, download komando_windows_amd64.zip (or _arm64.zip) from the release and put komando.exe in a folder on your PATH, or run this line inside WSL.',
    checkHtml: '<b>Check it first.</b> Download the script, read it, then run it. Its sha256 is',
    signed: 'The installer checks that the release is signed with the komando project\'s key (the check <code>komando update</code> makes) and installs nothing otherwise.',
  },
  go: {
    title: 'With Go 1.27.5 or newer',
    body: 'With Go installed, this line builds komando from its source.',
  },
};

export const closing = {
  title: 'Start with the free command line',
  primary: 'Download komando',
  secondary: 'Read the docs',
};

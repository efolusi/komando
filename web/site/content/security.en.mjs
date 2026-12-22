// The English copy of the security page (design round 4). Every claim is from sgnd/komando at the release the home
// page names: docs/features/safety.md, security-standards.md, README.md and SECURITY.md (file and line in the README of
// this site, "Where the facts come from"). The Indonesian twin is security.id.mjs.

export const meta = {
  title: 'Security · Komando',
  description: 'How komando lets an AI agent help without holding the keys: a sealed vault, post-quantum SSH, signed releases, a chained audit log, and the limits in plain words.',
};

export const hero = {
  label: 'Security',
  title: 'Built so an agent can help without holding the keys',
  lede: 'Every claim on this page comes from komando\'s own safety guide and source code, which are open for anyone to read.',
};

export const facts = [
  ['key', 'Sealed vault', 'Passwords and keys are sealed with AES-256-GCM, with the key in your OS keychain. Only names are ever shown.'],
  ['shield-check', 'Post-quantum SSH', 'SSH asks first for the hybrid key exchange <code>mlkem768x25519-sha256</code>. If a server\'s host key changes, komando does not connect.'],
  ['badge-check', 'Signed releases', 'Every release signs its <code>checksums.txt</code> with Ed25519, and the installer checks the signature before it installs.'],
  ['eye-off', 'Nothing about you is sent', 'No usage statistics, no crash reports. At most once a day it asks GitHub for the newest release tag, and you can turn that off.'],
  ['file-text', 'A chained audit log', 'Each record carries the hash of the one before. <code>komando audit check</code> finds a record that was edited, added or removed.'],
  ['code', 'Open source', 'The command line is AGPL-3.0. Every safety check can be read, tested and built from source.'],
];

export const checks = {
  title: 'Four checks before anything changes',
  lede: 'They apply to you, your scripts and your agent, each in its own way.',
  items: [
    ['It reads unless you say otherwise', 'Database queries, Redis commands and Kubernetes commands only read until you add `--write`. `--dry-run` shows what would run and changes nothing.'],
    ['Dangerous commands stop', 'Rules stop `rm -rf /var/lib`, `reboot` or `DROP DATABASE` before they run. At your terminal you type the name of what goes; a script adds `--allow-dangerous`.'],
    ['Protected targets ask first', 'A change on a protected server, connection or VPN needs a yes. A script that has none stops with exit 6.'],
    ['A person allows it once', 'An agent\'s `--yes` opens komando\'s window on your screen with the whole command. On a Mac, Allow once counts only after Touch ID, an Apple Watch or your login password.'],
  ],
};

export const limits = {
  title: 'The limits, in plain words',
  lede: 'A security page that lists no limits is not telling you everything.',
  items: [
    'The vault is not sealed against other programs that run as your user, your agent\'s shell included.',
    'Hiding a value in what a server sends back is a best effort: a value sent in another form can slip through.',
    'The guard stops mistakes and prompt injection. It does not stop a program that deliberately hides what it is, and it is not a sandbox.',
    'The dangerous-command rules read a command as text. A line written so that no rule reads it is not stopped.',
  ],
  report: { title: 'Found a flaw?', body: 'Report it privately, as SECURITY.md describes. Please do not open a public issue.', action: 'Read SECURITY.md' },
};

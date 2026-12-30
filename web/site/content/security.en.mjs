// The English copy of the security page, word for word the approved design of round 4 (2026-12-22), except the fourth
// check: the design's "A key press never allows" is false on Windows (docs/features/settings.md:125 at the release), so
// the sentence says what holds everywhere and names Touch ID for the Mac only. The Indonesian twin is security.id.mjs.

export const meta = {
  title: 'Security · Komando',
  description: 'How Komando lets an AI agent help without holding the keys: a sealed vault, post-quantum SSH, signed updates, a chained audit log and its limits.',
};

export const hero = {
  label: 'Security',
  title: 'Built so an agent can help without holding the keys',
  lede: 'Every claim on this page comes from Komando\'s own safety guide and source code, which are open for anyone to read.',
  // the words of the lede that link their source
  sources: [['safety guide', 'docs/shared/safety/'], ['source code', 'https://github.com/sgnd/komando']],
};

export const facts = [
  ['key', 'Sealed vault', 'Passwords, keys and tokens are sealed with AES-256-GCM. The key lives in your OS keychain. Only names are ever shown.'],
  ['shield-check', 'Post-quantum SSH', 'SSH prefers the hybrid key exchange <code>mlkem768x25519-sha256</code>. If a server\'s host key changes, Komando will not connect.'],
  ['badge-check', 'Signed updates', 'Every release signs its <code>checksums.txt</code> with Ed25519, and the installer checks the signature.'],
  ['eye-off', 'Nothing about you is sent', 'No usage statistics, no crash reports. At most once a day it asks GitHub for the newest release tag, and you can turn that off.'],
  ['file-text', 'A chained audit log', 'Each record carries the hash of the one before. <code>komando audit check</code> finds a record that was edited, added or removed.'],
  ['code', 'Open source', 'The command line is AGPL-3.0. Every safety check can be read, tested and built from source.'],
];

export const checks = {
  title: 'Four checks before anything changes',
  lede: 'They apply to you, your scripts and your agent, each in its own way.',
  items: [
    ['It reads unless you say otherwise', 'Database queries and cache commands only read until you add `--write`. `--dry-run` changes nothing.'],
    ['Dangerous commands stop', '`rm -rf /`, `reboot` or `DROP TABLE` wait until a person allows them, and you type the name of what goes.'],
    ['Protected targets ask first', 'Any change on a protected server or connection needs a yes. One protected target stops the whole command before anything runs.'],
    ['A person allows it once', 'An agent\'s `--yes` opens Komando\'s window on your screen. You click Allow once, then on a Mac confirm with Touch ID.'],
  ],
};

export const limits = {
  title: 'The limits, in plain words',
  lede: 'A security page that lists no limits is not telling you everything.',
  items: [
    'The vault is not sealed against other programs that run as your user, your agent\'s shell included.',
    'Hiding a value in what a server sends back is a best effort: a value sent in another form can slip through.',
    'The agent guard checks the commands an agent runs. It is not a sandbox.',
    'A match on text can miss a path built from variables; the approval window still shows the command whole.',
  ],
};

export const report = { title: 'Found a flaw?', body: 'Report it privately, as SECURITY.md describes, never in a public issue.', action: 'Read SECURITY.md' };

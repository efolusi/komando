// The English copy of the compare page, word for word the approved design of round 4 (2026-12-22). Each komando command
// is from the command line's docs at the release the home page names (caches.md, cluster.md, cloud.md, vpn.md,
// safety.md, README.md). The Indonesian twin is compare.id.mjs.

export const meta = {
  title: 'Compare · Komando',
  description: 'Komando next to doing it by hand: the same DevOps jobs, one tool each or one safe gate, with the real commands.',
};

export const hero = {
  label: 'Compare',
  title: 'Komando next to doing it by hand',
  lede: 'Most teams reach their systems with one tool per kind of target and a folder of passwords. Here is the same work, job by job, with the real commands.',
};

export const versus = {
  byHand: { title: 'By hand, one tool each', points: [
    'ssh, psql, mysql, redis-cli, kubectl, a cloud CLI and a VPN client, each with its own login',
    'Passwords in files, shell history and environment variables an agent can read',
    'An agent with a shell can change production without asking',
    'What happened lives in many logs, or in none',
  ] },
  withKomando: { title: 'With Komando, one gate', points: [
    'One file with its own SSH, database and VPN clients; every target by one name',
    'Passwords sealed in a vault; no Komando command shows them to an agent',
    'A protected target waits for your yes in a window on your screen',
    'One audit log, each record chained to the one before',
  ] },
};

export const jobs = {
  title: 'Job by job',
  lede: 'The left column is how the job is often done today. The right column is the Komando command from its documentation.',
  caption: 'The same job by hand and with Komando',
  head: ['Job', 'By hand', 'With Komando'],
  // the one other tool the docs have a page for
  switchFrom: { text: 'Coming from Termius? One docs page brings its hosts, passwords and keys over to Komando:', link: 'Switch from Termius' },
  rows: [
    ['Run a command on a server', '`ssh ubuntu@203.0.113.10 uptime`', '`komando host ssh exec web1 -- uptime`'],
    ['Query a database', '`psql -h … -U … -c "select count(*) from users"` with the password in an environment variable', '`komando database postgres query prod-db "select count(*) from users"`; reads only unless you add `--write`'],
    ['Read a cache key', '`redis-cli -h … -a … GET session:42`', '`komando cache redis raw prod-redis -- GET session:42`'],
    ['List pods', '`kubectl --context prod get pods -A`', '`komando cluster kubernetes raw prod-k8s -- get pods -A`'],
    ['List a bucket', 'A cloud CLI with keys in a credentials file', '`komando storage s3 object list backups`'],
    ['Reach a private network', 'A separate VPN client, started by hand', '`komando vpn wireguard start office`'],
    ['Let an AI agent help', 'Give the agent a shell and hope', '`komando agent skill install`; protected changes ask you first'],
    ['See what was done', 'Shell history on each machine', '`komando audit list --since 2h`'],
  ],
};

export const notFor = {
  title: 'When Komando is not the right tool',
  lede: 'Saying it plainly saves you an afternoon.',
  items: [
    ['globe', 'You need a web console', 'Komando has no web app. It runs on your own computer and phone.'],
    ['users', 'Your team must share access today', 'Shared vaults and team approvals are coming soon. Today each person keeps their own.'],
    ['shield', 'You need a sandbox for the agent', 'Komando\'s guard checks the agent\'s commands. It is not a sandbox for everything the agent runs.'],
  ],
};

// The English copy of the compare page (design round 4). Each komando command is from the command line's docs at the
// release the home page names (caches.md, cluster.md, cloud.md, vpn.md, safety.md, README.md). The Indonesian twin is
// compare.id.mjs.

export const meta = {
  title: 'Compare · Komando',
  description: 'komando next to doing it by hand: the same DevOps jobs, one tool each or one safe gate, with the real commands.',
};

export const hero = {
  label: 'Compare',
  title: 'komando next to doing it by hand',
  lede: 'Many teams reach their systems with one tool per kind of target and a folder of passwords. Here is the same work, job by job, with the real commands.',
};

export const versus = {
  byHand: { title: 'By hand, one tool each', points: [
    'ssh, psql, mysql, redis-cli, kubectl, a cloud CLI and a VPN client, each with its own login',
    'Passwords in files, shell history and environment variables an agent can read',
    'An agent with a shell can change production without asking',
    'What happened lives in many logs, or in none',
  ] },
  withKomando: { title: 'With komando, one gate', points: [
    'One file with its own SSH, database and VPN clients; every target by one name',
    'Passwords sealed in a vault; no komando command shows them to an agent',
    'A change on a protected target waits for your yes, in a window on your screen',
    'One audit log, each record chained to the one before',
  ] },
};

export const jobs = {
  title: 'Job by job',
  lede: 'The middle column is how the job is often done today. The right column is the komando command from its documentation.',
  caption: 'The same job by hand and with komando',
  head: ['Job', 'By hand', 'With komando'],
  rows: [
    ['Run a command on a server', '`ssh ubuntu@203.0.113.10 uptime`', '`komando host ssh exec web1 -- uptime`'],
    ['Query a database', '`psql -h … -U … -c "select count(*) from users"`, with the password in an environment variable', '`komando database postgres query prod-db "select count(*) from users"`, which only reads unless you add `--write`'],
    ['Read a cache key', '`redis-cli -h … -a … GET session:42`', '`komando cache redis raw prod-redis -- GET session:42`'],
    ['List pods', '`kubectl --context prod get pods -A`', '`komando cluster kubernetes raw prod-k8s -- get pods -A`'],
    ['List a bucket', 'A cloud CLI with keys in a credentials file', '`komando storage s3 object list backups`'],
    ['Reach a private network', 'A separate VPN client, started by hand', '`komando vpn wireguard start office`'],
    ['Let an AI agent help', 'Give the agent a shell and hope', '`komando agent skill install`; a change on a protected target asks you first'],
    ['See what was done', 'Shell history on each machine', '`komando audit list --since 2h`'],
  ],
};

export const notFor = {
  title: 'When komando is not the right tool',
  lede: 'Saying it plainly saves you an afternoon.',
  items: [
    ['globe', 'You need a web console', 'komando has no web app. It runs on your own computer, and the apps for Mac, iPhone and iPad are coming soon.'],
    ['users', 'Your team must share access today', 'Shared vaults and approval by a second person are coming soon. Today each person keeps their own vault.'],
    ['shield', 'You need a sandbox for the agent', 'komando\'s guard checks the commands an agent runs. It is not a sandbox for everything the agent does.'],
  ],
};

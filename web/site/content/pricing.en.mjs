// The English copy of the pricing page, word for word the approved design of round 4 (2026-12-22). The amounts are
// sample prices, labelled on the page; the paid plans are coming soon. The Indonesian twin is pricing.id.mjs.

export const meta = {
  title: 'Pricing · Komando',
  description: 'The komando command line is free. Pay for sync, phone approvals, the AI assistant and teams. Sample prices.',
};

export const hero = {
  label: 'Pricing',
  title: 'Free to run. Pay when your team grows.',
  lede: 'The command line, every safety check and every target are free. Plans add sync, approvals from your phone, the AI assistant and teams.',
  noteHtml: '<b class="ink">Sample prices.</b> The amounts on this page show the shape of the plans. The final prices are set before the paid plans open.',
};

export const plans = [
  { name: 'Free', price: '$0', per: 'For one person, forever', ready: true, action: 'Download', href: 'download/',
    points: ['The command line on macOS, Linux and Windows', 'All eight kinds of target', 'Sealed vault, approvals, audit log', 'Agent skill for Claude Code, Codex, Cursor, Gemini CLI', 'Apps for Mac, iPhone and iPad when they ship'] },
  { name: 'Pro', pop: true, price: '$9', per: 'A month. Sample price', ready: false, action: 'Get notified', href: '#notify', icon: 'bell',
    points: ['Everything in Free', 'Sync between your devices, end-to-end encrypted', 'Approve from your phone', 'Built-in AI assistant'] },
  { name: 'Team', price: '$15', per: 'A user a month. Sample price', ready: false, action: 'Get notified', href: '#notify', icon: 'bell',
    points: ['Everything in Pro', 'Shared vaults with access levels', 'Team approvals and a two-person rule', 'Recovery kit, two of several people'] },
  { name: 'Commercial license', price: 'Talk to us', per: 'For a closed-source product', ready: null, action: 'Read the license', href: 'https://github.com/sgnd/komando/blob/main/COMMERCIAL_LICENSE.md',
    points: ['Build komando into a product you do not open', 'For companies that cannot use AGPL software', 'Same code, same safety checks'] },
];

export const table = {
  title: 'Compare the plans',
  lede: 'Safety is in every plan. Plans differ in devices, people and the assistant.',
  caption: 'What each plan holds',
  head: ['Feature', 'Free', 'Pro', 'Team'],
  yes: 'Yes',
  no: 'No',
  groups: [
    ['Reach and run', [
      ['Servers, databases, caches, queues, storage, clusters, registries, VPNs', 'yes', 'yes', 'yes'],
      ['Text for people, JSON for agents', 'yes', 'yes', 'yes'],
      ['Apps for Mac, iPhone and iPad', 'soon', 'soon', 'soon'],
    ]],
    ['Safety', [
      ['Protected targets, dangerous-command stops, dry run', 'yes', 'yes', 'yes'],
      ['Allow once window, with Touch ID on a Mac', 'yes', 'yes', 'yes'],
      ['Sealed vault, audit log with a hash chain', 'yes', 'yes', 'yes'],
    ]],
    ['Devices and people', [
      ['Sync between your devices', 'no', 'soon', 'soon'],
      ['Approve from your phone', 'no', 'soon', 'soon'],
      ['Built-in AI assistant', 'no', 'soon', 'soon'],
      ['Shared vaults, roles, team approvals', 'no', 'no', 'soon'],
    ]],
  ],
};

export const questions = {
  title: 'Pricing questions',
  items: [
    ['Is the command line free for work?', 'Yes, for any purpose, at home or at work, under AGPL-3.0.'],
    ['Are safety features ever paid?', 'No. Every safety check stays in the free command line.'],
    ['Will the apps cost money?', 'The apps are free for one person. Sync, the assistant and teams are the paid parts.'],
    ['How do I hear when Pro opens?', 'Watch the releases of the repository on GitHub. Nothing to sign up for.'],
  ],
};

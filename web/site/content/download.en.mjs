// The English copy of the download page (design round 4). The install line, the Windows zip and the first steps are the
// command line's README at the release the home page names. The Indonesian twin is download.id.mjs.

export const meta = {
  title: 'Download · Komando',
  description: 'Install the komando command line in one line on macOS and Linux, or from the release zip on Windows. The apps for Mac, iPhone and iPad are coming soon.',
};

export const hero = {
  label: 'Download',
  title: 'Install komando in one line',
  lede: 'One file with its own SSH, database and VPN clients. The installer stops unless the release is signed with the project\'s key.',
};

export const unix = {
  title: 'macOS and Linux',
  body: 'Open a terminal and paste:',
  label: 'Install command for macOS and Linux',
  checkHtml: 'Then check it: <code>komando version</code>',
};

export const windows = {
  title: 'Windows',
  bodyHtml: 'Download <code>komando_windows_amd64.zip</code> (or <code>_arm64.zip</code>) from Releases and put <code>komando.exe</code> in a folder on your <code>PATH</code>. Or run the line above inside WSL.',
  action: 'Open Releases',
};

export const releaseLabel = 'Release';

export const steps = {
  title: 'Your first three steps',
  items: [
    ['Add a server', 'Run <code>komando host ssh add</code>. It asks one question per line and shows the command it made.'],
    ['Test it', 'Run <code>komando test web1</code> to see that komando can reach it and log in.'],
    ['Give it to your agent', 'Run <code>komando agent skill install</code>, restart the agent and ask in your own words.'],
  ],
};

export const apps = {
  title: 'The apps',
  lede: 'The same engine and the same safety rules, with windows, tabs and touch.',
  items: [
    ['laptop', 'Mac', 'Terminal tabs, files, a browser over your VPN and your whole inventory.'],
    ['smartphone', 'iPhone and iPad', 'Reach a server on the go and approve your agent\'s request.'],
    ['monitor', 'Windows and Linux', 'Desktop apps for the other two systems the command line runs on.'],
  ],
  watchHtml: 'To hear when an app ships, watch the <a href="https://github.com/sgnd/komando/releases">releases on GitHub</a>.',
};

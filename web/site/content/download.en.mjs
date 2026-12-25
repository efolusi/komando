// The English copy of the download page, word for word the approved design of round 4 (2026-12-22). The install line,
// the Windows zip and the first steps are the command line's README at the release the home page names. The Indonesian
// twin is download.id.mjs.

export const meta = {
  title: 'Download · Komando',
  description: 'Install the komando command line in one line on macOS and Linux, or from the release zip on Windows. The apps are coming soon.',
};

export const hero = {
  label: 'Download',
  title: 'Install komando in one line',
  lede: 'One file with its own SSH, database and VPN clients. The installer stops unless the release is signed with the project\'s key.',
};

export const unix = {
  title: 'macOS and Linux',
  body: 'Open a terminal and paste:',
  checkHtml: 'Then check it: <span class="mono ink">komando version</span>',
};

export const windows = {
  title: 'Windows',
  bodyHtml: 'Download <span class="mono ink">komando_windows_amd64.zip</span> (or <span class="mono ink">komando_windows_arm64.zip</span> on an ARM computer) from Releases and put komando.exe in a folder on your PATH.',
  action: 'Open Releases',
};

export const steps = {
  title: 'Your first three steps',
  items: [
    ['Add a server', 'Run <span class="mono ink">komando host ssh add</span>. It asks one question per line and shows the command it made.'],
    ['Test it', 'Run <span class="mono ink">komando test web1</span> to see that komando can reach it and log in.'],
    ['Give it to your agent', 'Run <span class="mono ink">komando agent skill install</span>, restart the agent and ask in your own words.'],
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
  watchHtml: 'To hear when an app ships, watch the repository\'s releases on GitHub.',
};

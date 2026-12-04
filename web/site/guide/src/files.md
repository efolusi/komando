Copy files between this Mac and a server, or from one server to another, and see each copy finish.

## Open Files

- Click **Files** in the sidebar (⌘4). It shows the two sides you used last.
- On **Hosts**, click a server's ⋯ (or right-click its row) and choose **Files**. In a terminal, click the toolbar's ⋯ and choose **Files**. Or press ⌘K and type the server's name ("Open Files on web-1").
- For a storage connection (SFTP, S3 and the like), choose **Browse Files** in its row's ⋯ on **Connections**.

Files has two sides, with the **Transfers** list below them. Each side shows This Mac, a server or a storage connection. The server or storage you open from a menu goes on the right, with This Mac on the left. Click the name at the top of a side, the one with the two small arrows, to choose what that side shows. The round arrows between the copy buttons swap the sides.

Under its name, each side has **Home**, **Up one folder** (⌘↑), the folders of the path (click one to open it), and an eye that shows hidden files (⇧⌘.). Double-click a folder to open it. Click the empty end of the path to type one, or press ⇧⌘G.

{shot:files/files|Files for web-1: this Mac on the left, the server on the right, and the Transfers list below.}

A server's folders are listed read-only. Komando reads them with `host ssh exec --read-only`.

## Copy files

1. Select one or more files or folders on a side.
2. Click **Copy to web-1** to send them from This Mac to the server, or **Copy to This Mac** to bring them back. The button's name says where the copy goes. The keys are ⌥⌘→ (left to right) and ⌥⌘← (right to left). In a narrow window the buttons keep only their arrows, and their tooltips have the names. You can also drag the selection to the other side. Two sides that both show This Mac cannot copy to each other: use Finder.
3. Each copy gets a row under **Transfers**: the item, where it goes, and a word at the right. **Done** when it finished, **Asks first** while komando waits for your yes, or the reason it failed, in red.

Each row has one button: **Cancel** while the copy runs, **Retry** after it failed or was cancelled, and **Show** after it is done. **Show** opens the folder in Finder, or Files on the server it went to. **Clear Finished** empties the list. The arrow at the head folds the list.

Drag a file from Finder onto a server's or storage's side to upload it, or from one of those sides onto Finder to download it. A folder goes whole.

Tick **Only copy changed files** to send only the new and changed files of a folder. It needs This Mac on one side. In a narrow window it is in the ⋯.

## Change files on This Mac or a storage

Right-click an item, or a selection, for its menu. The menu acts on the item you clicked, or on the whole selection when that item is part of it.

- **Copy to …**: the copy above.
- **Rename…** (one item) and **Move…**: on This Mac and on a storage. On a bucket (S3, Google Cloud Storage, Azure Blob) they are not offered for a folder.
- **Copy to a Group…** (one item on This Mac): sends it to every server of a group. Pick the **Group** and the **Folder on each server**; a folder also has **Only copy changed files**. A protected server asks first, once.
- **Copy Paths**, **Reveal in Finder** (on This Mac) and **Copy Link for 1 Hour** (a file on a storage).
- **New Folder…**: on This Mac and on a storage that has folders. A bucket has no empty folders, so it does not offer it.
- **Delete…**: on This Mac it moves the item to the Trash, asks first, and you can put it back. On a storage it asks first with komando's exact command, says "This can't be undone", and the button is **Delete**.

A server's files cannot be renamed, moved, deleted or given a new folder from Files: the status bar says "Changing a server's files: Not in this version of komando." {coming:held-screens}

## More

The ⋯ at the right of the toolbar also holds **Go to Folder…**, **Show Hidden Files**, **Show Only web-1** (the side in use, alone) and **Reload**.

## If something goes wrong

- A protected server or storage: the status bar says "web-1 is protected: changes ask first". A copy that adds or replaces a file, and a change from the menu, asks first, with komando's exact command and **Run Anyway**. **Cancel** leaves the row "Not uploaded".
- A download onto a file that is already on this Mac asks "Replace app.log on this Mac?" with **Replace**.
- A failed copy says why, in red, in its own row. **Retry** runs the same copy again.

## Copy between two servers

Pick a server on each side and copy across: komando copies the file from one server to the other, through this Mac, and saves nothing here. **Only copy changed files** works when this Mac is one side.

## On the command line

`komando copy` (with `-r` for a folder, and `--sync` to keep a folder in step) does the same, and `komando host ssh exec web-1 --read-only -- ls -la PATH` (or `cat PATH`) lists and reads files on a server.

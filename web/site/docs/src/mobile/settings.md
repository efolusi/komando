## Settings

Settings has the Komando machine's address and version, **Forget This Computer** (**Forget This Mac** when Komando runs on your Mac; **Leave the Demo** in the demo), **Import from a Computer…**, **Remove Imported Inventory** once you have imported something, **Upgrade**, and the agent's Anthropic API key (**Save Key**).

**Forget This Computer** takes you back to Welcome. It also deletes the keys this phone made for that machine. Use it too when that machine was rebuilt and its identity changed.

### Notifications

Turn on **Notify Me** in Settings to hear when a forward stops, while the app is open. A notification names where it happened and what happened. It never shows a command. The notice for a finished background job is coming soon, with the Jobs screen. {coming:held-screens} When the lock screen hides previews (**Show Previews** in the iPhone's Settings › Notifications), it says only "Open Komando to see what changed."

### Bring your inventory over

**Import from a Computer…** brings in what Komando knows on a computer, sealed so only this phone can open it.

1. Tap **Make a New Key**, then **Copy Key** or **Share Key File…**.
2. On the computer, run `komando export --for-phone --to phone.kmdseal`. It asks for the key and prints six words.
3. On the phone, tap **Choose File…** and pick the file. Compare the six words with the ones the computer printed. If they match, tap **Words Match, Import**. If they differ, it is not the file you made: do not import it.

To take it off the phone again, tap **Remove Imported Inventory** in Settings. It asks "Remove the imported inventory?" first. The servers, connections, passwords and keys you imported leave the phone, with the key that sealed them. Komando on the computer keeps its own copy, and you can import again any time.

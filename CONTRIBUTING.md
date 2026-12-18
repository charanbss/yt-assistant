# Contributing to YT Assistant

Contributions are welcome!

## Development Setup
1. **Fork & Clone**:
   ```bash
   git clone https://github.com/charanbss/yt-assistant.git
   cd yt-assistant
   ```
2. **Create a branch**:
   ```bash
   git checkout -b fix/your-change-name
   ```
3. **Edit files** in `src/` (`tracker.js`, `content.js`, `content.css`, `scroll-guard.js`, `popup.html`, `popup.css`, `popup.js`), `icons/`, or `manifest.json`.
   - Keep `music.youtube.com` out of scope — changes should target `https://www.youtube.com/*` and `https://youtube.com/*`.
   - Keep all usage data 100% local-only (no external network requests).

## Testing Locally in Chrome
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select the repo folder (or click **Reload** after edits).
3. Verify on `https://www.youtube.com`:
   - **Home**, **Watch**, **Search**, and **Shorts** pages
   - **Dark** and **Light** themes
   - **Theater** and **Full-Screen** modes (including pill/popover & copy-link button)

## Checks & Pull Requests
Before opening a PR, make sure JavaScript syntax and `manifest.json` validate cleanly:
```bash
node --check src/*.js
```
Then commit, push your branch, and open a Pull Request describing what changed and how you tested it.

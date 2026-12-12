# YT Sidebar

A lightweight Chrome extension (Manifest V3) for `youtube.com` that enhances the watch-page sidebar with a clean 3-mode switcher: **Suggestions**, **Comments**, and **Ask AI**.

## Features

- **Scoped to `youtube.com` only**: Runs exclusively on `https://www.youtube.com/*` and `https://youtube.com/*`.
- **Clean 3-mode sidebar switcher**: Switch between **Suggestions**, **Comments**, and **Ask AI** directly from the top of the sidebar (with a compact comment count badge like `1.7K` when > 0, and **Chat & Comments** when live chat is available).
- **Popup preferences**: Choose your default tab, toggle **Auto-expand description** (enabled by default), and switch the **Popup theme** (`Auto` / `Dark` / `Light`), with an option to reload the active `youtube.com` tab or apply on the next reload.
- **Keyboard shortcuts & accessibility**: Use `Alt+1` (Suggestions), `Alt+2` (Comments), `Alt+3` (Ask AI), `Alt+S` (cycle tabs), or `ArrowLeft` / `ArrowRight` when focused on the switcher.
- **Playlist & Live Chat aware**: Keeps collapsible playlists at the top of **Suggestions** mode, and places Live Chat in a collapsible section at the top of **Comments** mode.
- **Synced with YouTube's Ask AI & Live Chat**: Clicking **Ask** or **Live chat** below the video switches to **Ask AI** or **Comments** respectively, and closing the Ask box with **X** returns to **Suggestions**.
- **Pinned switcher in Comments & Ask AI modes**: The top switcher stays fixed in view while you scroll through comments or Ask AI, and scrolls naturally with the page when **Suggestions** is active.
- **Independent scrolling**: Uses `overscroll-behavior: contain` in **Comments** and **Ask AI** modes so scrolling the sidebar does not scroll the video player out of view.
- **Preserves YouTube functionality**:
  - Handles YouTube SPA navigation (`yt-navigate-finish`, `yt-page-data-updated`).
  - Automatically adapts to Theater mode, Fullscreen mode, and narrow single-column layouts.
  - Preserves playlists, live chat, comment sorting, replies, timestamps, and infinite scroll pagination.
- **Zero data collection**: No analytics, no tracking, and no external network requests. See [PRIVACY.md](PRIVACY.md).

## Installation

### Option 1: Clone or Download from GitHub
1. Click **Code → Download ZIP** (and extract it) or clone the repository:
   ```bash
   git clone https://github.com/charanbss/yt-sidebar.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted/cloned folder.
5. Open any video on `https://www.youtube.com`.

### Option 2: Download Release ZIP
1. Download the latest `yt-sidebar-*.zip` from the **Releases** page and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.

## Contributing

Contributions are welcome! To contribute:

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/charanbss/yt-sidebar.git
   cd yt-sidebar
   ```
2. **Create a branch** for your change:
   ```bash
   git checkout -b fix/your-change-name
   ```
3. **Make your edits** in `src/` (`content.js`, `content.css`, `popup.html`, `popup.css`, `popup.js`) or `manifest.json`.
4. **Test locally in Chrome**:
   - Open `chrome://extensions`, enable **Developer mode**, and load the folder with **Load unpacked** (or click the **Reload** icon after edits).
   - Verify on `https://www.youtube.com/watch` across **Suggestions**, **Comments**, and **Ask AI** tabs, both light and dark themes, and Theater/Fullscreen modes.
5. **Commit & Open a Pull Request**:
   ```bash
   git add .
   git commit -m "Describe your change"
   git push origin fix/your-change-name
   ```
   Open a Pull Request on GitHub describing what changed and how you tested it.


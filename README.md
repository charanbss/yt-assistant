# YT Assistant

A lightweight Chrome extension (Manifest V3) for `youtube.com` that enhances the watch-page sidebar (**Suggestions**, **Comments**, **Ask AI**, collapsible **Fundraiser**) and provides a clean, local-only YouTube, Music & Shorts time-tracking overlay.

## Features

### Sidebar Enhancer
- **Scoped to `youtube.com` only**: Runs exclusively on `https://www.youtube.com/*` and `https://youtube.com/*` (`music.youtube.com` is out of scope).
- **Clean 3-mode sidebar switcher**: Switch between **Suggestions**, **Comments**, and **Ask AI** directly from the top of the sidebar (with a compact comment count badge like `1.7K` when > 0, and **Chat & Comments** when live chat is available).
- **Playlist, Live Chat & Fundraiser aware**: Keeps collapsible playlists at the top of **Suggestions** mode, places Live Chat in a collapsible section at the top of **Comments** mode (auto-collapsing when scrolling down comments and reopening on scroll back up), and displays a collapsible **Fundraiser** bar above the sidebar whenever a video includes a fundraiser shelf.
- **Synced with YouTube's Ask AI & Live Chat**: Clicking **Ask** or **Live chat** below the video switches to **Ask AI** or **Comments** respectively, and closing the Ask box with **X** returns to **Suggestions**.
- **Keyboard shortcuts**: Use `Alt+1` (Suggestions), `Alt+2` (Comments), `Alt+3` (Ask AI), or `Alt+S` (cycle tabs) on watch pages; `Alt+O` to toggle the usage overlay (keeps tracking).
- **Clean Link Copy (Shortcuts & Player Hover)**: Use `Alt+C` (or hover the video player in small, theater, full-screen, or Shorts mode and click the subtle link icon) to copy a clean YouTube URL stripped of tracking parameters; use `Alt+Shift+C` (or **Shift+click** the player icon) to include the current timestamp (`&t=...s`).
- **Hide Shorts (Optional)**: Toggle **Hide Shorts** in the popup to hide Shorts shelves and items on Home, Search, and Suggestions.
- **Hover Watch Later**: Hover any video thumbnail (Home, Search, feeds, or sidebar suggestions) to reveal a compact Watch Later icon in the top-left corner.

### Healthy Usage, Music & Shorts Overlay
- **Hero Pill (`40px` height)**: Matches YouTube's search bar / Create button height and displays **Today's Total Videos + Music + Shorts Count**, **Today's Total Time**, and **Session Time**. Supports **Masthead**, **Floating** (draggable anywhere on screen), **Off** (keeps tracking), and **Full-Screen** glassy mode with hover-to-hide **✕**.
- **Smart Activity & Multi-Tab Arbitration**:
  - Automatically separates **Videos**, **Music** (detected locally via Official Artist badges, microformat metadata, and description signals on `youtube.com`), **Shorts**, and **Browsing**.
  - Paused videos automatically transition to **Browsing** time after **15 seconds** of pause, and idle/inactive tabs stop counting after **30 seconds**.
  - Across multiple open YouTube tabs, only **one** tab counts at a time, with active **video/music playback taking precedence over browsing**.
- **24-Hour & 7-Day Activity Chart & Popover**: Click the pill to view **Current Session**, **Today** (since your configurable day-start hour, default `9:00 AM`), a **Today | 7 Days** stacked bar chart (Videos, Music, and Shorts), **Yesterday**, **7d Avg**, and **Tracking since**.
- **Daily Total & Shorts Budgets**: Optional **Total time**, **Shorts time**, and **Shorts count** daily budgets in the popup with distinct, subtle passive color cues on the hero pill and popup rings (warm orange for Total; deeper coral-amber for Shorts).
- **Break Reminders with Movement Tasks**: Configurable break timer (default `1 hour`) that pauses playing videos, displays a random physical movement task to get you moving around, and automatically resumes your videos when you click **OK**.
- **100% Local-Only, Hourly & Cookie-Safe**: Stored at an hourly granularity (`ytHourlyUsage`) in `chrome.storage.local` with a `localStorage` backup mirror—changing the daily reset hour never loses data, clearing `youtube.com` cookies/site data never erases history, and you can **Export** detailed JSON backups, **Import** backups, or **Reset** (with two-step `RESET` confirmation) anytime. See [PRIVACY.md](PRIVACY.md).

## Installation

### Option 1: Clone or Download from GitHub
1. Click **Code → Download ZIP** (and extract it) or clone the repository:
   ```bash
   git clone https://github.com/charanbss/yt-assistant.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted/cloned folder.
5. Open any video on `https://www.youtube.com`.

### Option 2: Download Release ZIP
1. Download the latest `yt-assistant-*.zip` from the **Releases** page and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.

## Contributing

Contributions are welcome! To contribute:

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/charanbss/yt-assistant.git
   cd yt-assistant
   ```
2. **Create a branch** for your change:
   ```bash
   git checkout -b fix/your-change-name
   ```
3. **Make your edits** in `src/` (`tracker.js`, `content.js`, `content.css`, `scroll-guard.js`, `popup.html`, `popup.css`, `popup.js`) or `manifest.json`.
4. **Test locally in Chrome**:
   - Open `chrome://extensions`, enable **Developer mode**, and load the folder with **Load unpacked** (or click the **Reload** icon after edits).
   - Verify on `https://www.youtube.com` across Home, Watch, and Shorts, both light and dark themes, and Theater/Fullscreen modes.
5. **Commit & Open a Pull Request**:
   ```bash
   git add .
   git commit -m "Describe your change"
   git push origin fix/your-change-name
   ```
   Open a Pull Request on GitHub describing what changed and how you tested it.

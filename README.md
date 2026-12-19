# YT Assistant

**Version:** `2.10.0` · **Manifest V3** · **100% Local-Only**

A lightweight Chrome extension for `youtube.com` that upgrades the watch-page sidebar and tracks your **Videos**, **Music**, **Shorts**, and **Browsing** time with minimal, glassy UI.

---

## Features

### Sidebar & Controls
- **3-Mode Switcher**: Switch between **Suggestions**, **Comments** (with compact count badge & auto-collapsing **Chat & Comments**), and zero-jump **Ask AI**, plus a collapsible **Fundraiser** bar when present.
- **Native Sync**: Clicking YouTube's **Ask** or **Live chat** syncs with the sidebar tabs; closing **Ask** returns to **Suggestions**.
- **Hide Shorts & Hover Watch Later**: Optionally hide Shorts across Home, Search, and Suggestions; hover any thumbnail for a quick Watch Later icon.
- **Clean-Link Copy Button**: Hover-only top-right button on all video players and Shorts that auto-repositions around overlays and YouTube UI. Click for a tracking-free URL; **Shift+click** for a timestamped link.
- **Shortcuts**: `Alt+1/2/3` (tabs), `Alt+S` (cycle), `Alt+O` (overlay on/off), `Alt+C` (copy clean link), `Alt+Shift+C` (copy with timestamp).

### Usage Tracking & Wellbeing
- **Hero Overlay Pill**: Shows **Daily Count** (`Videos + Music + Shorts`), **Today's Time**, and **Session Time**. Supports **Masthead**, draggable **Floating**, **Off** (keeps tracking), and glassy **Full-Screen** modes.
- **Smart Tracking**: Separates **Videos**, **Music** (`youtube.com` only; `music.youtube.com` out of scope), **Shorts**, and **Browsing**. Counts start only once playback begins, pauses become **Browsing** after 15s, idle tabs stop after 30s, sessions reset after a 15m break, and multi-tab arbitration counts only one active tab at a time.
- **Charts & Budgets**: Popover with **Today | 7 Days** stacked chart. Optional **Total time**, **Shorts time**, and **Shorts count** budgets with subtle amber/coral cues and milestone toasts (**50%**, **80%**, **90%**, **100%**).
- **Break Reminders & Tasks**: Configurable timer pauses playback and shows a random movement task from **10 built-in tasks** plus up to **5 custom tasks**, then resumes on **OK**.
- **Smart Playback Speed**: Numerical defaults (`0.25×`–`4×`) separately for **Videos**, **Music**, and **Shorts**, applied automatically per media type.
- **Glassy Popup & Backups**: Modern tabbed popup (**General** | **Limits** | **Tasks**) with **Auto / Dark / Light** themes, live sync, hourly storage (`ytHourlyUsage`), detailed JSON **Export / Import**, and two-step `RESET`.

---

## Installation

1. Download the latest `yt-assistant-*.zip` from [**Releases**](https://github.com/charanbss/yt-assistant/releases/latest) (or clone this repo) and extract it.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the extracted folder.
4. Open `https://www.youtube.com`.

---

## References
- [Contributing Guide](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
- [Privacy Policy](PRIVACY.md)
- [License](LICENSE)

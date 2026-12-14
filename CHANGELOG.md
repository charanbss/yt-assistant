# Changelog

All notable changes to **YT Assistant** are documented in this file.

## [2.1.0] - 2026-12-15

### Improved & Fixed
- **Full-Screen Overlay Readability**: Styled the full-screen usage pill with a glassy dark-gray/light-black translucent background (`rgba(32, 32, 36, 0.72)` with `backdrop-filter: blur(12px)`), white text (`#ffffff`), and higher selector specificity so YouTube dark-mode styles no longer wash it out on light-colored videos.
- **Popup UI Polish**: Redesigned the popup with a cleaner, minimalist layout, circular hero stat rings (`Today`, `Videos`, `Shorts`), custom-styled select inputs, and two-column schedule/reminder controls.
- **Detailed Export & JSON Import**: Expanded **Export** to include lifetime summaries, daily & hourly breakdowns, settings, and metadata (`schemaVersion: 2`), and added **Import** to merge/restore JSON backups cleanly.
- **Usage Data Persistence Across Extension Updates**: Added a `localStorage` backup mirror and automatic restore in `src/tracker.js` (plus `chrome.runtime.lastError` and invalidated-context guards) so updating or reloading the extension from a new folder preserves usage history.
- **15-Minute Session Continuity**: Updated the session inactivity gap from 5 minutes to 15 minutes and added synchronous `pagehide` session flushing so page refreshes do not reset an active session, while any 15+ minute break in activity starts a new session even without refreshing.
- **Hero Pill Metrics**: Updated the overlay pill to display **Today's Total Videos + Shorts** (or **Today's Shorts Count** when watching Shorts), **Today's Total Time**, and **Session Time**.
- **Movable Floating Overlay & Quick Hide**: Made the non-fullscreen **Floating** overlay pill draggable anywhere on screen (persisted via `ytFloatingPos`) and added hover-to-hide (`✕`) on both Masthead and Floating modes while keeping usage tracking active.

## [2.0.0] - 2026-12-14

### Added & Changed
- **Rebranded to YT Assistant**: Expanded from a sidebar enhancer into a healthy YouTube usage & sidebar assistant.
- **Hero Metrics Pill & Full-Screen Mode (`src/tracker.js`)**:
  - `40px` masthead pill matching YouTube's search bar / Create button height, displaying **Session Count**, **Session Time**, and **Overall Time Today** with dedicated icons.
  - Also appears in **Full-Screen Mode** with a hover-to-reveal **✕** button to hide until exiting and re-entering full screen.
- **Hourly Storage, 24-Hour Activity Chart & Popover**:
  - Stores metrics at an hourly granularity (`ytHourlyUsage`) so changing the daily reset hour (`Day starts`, default `9:00 AM`) never loses data.
  - Wider `370px` stats popover with **Current Session**, **Today**, a **24-hour stacked Daily Activity bar chart** (Shorts vs. Videos/Browse), **Yesterday**, **7d Avg**, and **Tracking since** date.
- **Break Reminders**: Configurable reminder timer (default `1 hour`) that pauses playing videos, displays a break dialog, and resumes paused videos when you click **OK**.
- **Two-Step Data Reset & Export**: Added **Reset** in the popup with double confirmation (including typing `RESET`) and **Export** for local JSON backups. All usage data stays strictly in `chrome.storage.local` and survives clearing `youtube.com` cookies.
- **Hover Watch Later Button**: Added a hover-only Watch Later icon (`src/watch-later.js`) on video thumbnails across Home, Search, and sidebar suggestions.

## [1.3.2] - 2026-12-12

### Added & Improved
- **Extension Power Toggle & Redesigned Popup**: Added a circular power icon button at the top right of the popup to enable/disable **YT Sidebar** (applying on reload or next `youtube.com` load) and unified the popup settings into a cleaner, compact layout.
- **Equal-Width Sidebar Tabs & Level Alignment**: Made all three sidebar tabs equal width (`repeat(3, minmax(0, 1fr))`) with hover tooltips for truncated labels, and leveled the sidebar switcher cleanly with the top of the video player.

### Fixed
- **Zero-Jump Ask AI Tab**: Added a lightweight main-world scroll guard (`src/scroll-guard.js`) so clicking **Ask AI** never scrolls the page in the first place.
- **Streamlined Keyboard Shortcuts**: Kept `Alt+1`, `Alt+2`, `Alt+3`, and `Alt+S` watch-page shortcuts while removing ARIA tablist arrow-key navigation.

## [1.3.0] - 2026-12-12

### Added & Improved
- **Live Chat Integration**: Places Live Chat in a collapsible section at the top of **Comments** mode while keeping `iframe#chatframe` mounted across tab switches so chat stays live without reloading. Auto-collapses Live Chat when scrolling down into comments and reopens on scrolling back up (if previously open).
- **Smart Tab Label & Compact Comment Count**: Shows **Chat & Comments** when live chat is present on the video (otherwise **Comments**), with a compressed comment count (e.g., `543`, `1.7K`, `35K`, `1M`) omitted when zero.
- **Consistent Native Button Sync**: Clicking **Live chat** / **Show chat** below the video or in the chat frame switches to **Comments**; clicking **Ask** switches to **Ask AI** and closing with **X** returns to **Suggestions**.
- **Playlist Handling**: Keeps collapsible playlists at the top of **Suggestions** mode and hides them in **Comments** / **Ask AI** modes for full-height scrolling.
- **Auto-Expand Description Toggle**: Added an **Auto-expand description** toggle (enabled by default) in the extension popup.
- **Popup Theme Selector**: Added **Auto** (matches OS/browser theme), **Dark**, and **Light** theme options to the extension popup.
- **Keyboard Shortcuts & ARIA Navigation**: Added `Alt+1`, `Alt+2`, `Alt+3`, and `Alt+S` watch-page shortcuts plus `ArrowLeft` / `ArrowRight` / `Home` / `End` navigation on the sidebar tablist.
- **GitHub Actions CI & Auto-Release**: Added `.github/workflows/release.yml` with manifest/JS validation, `workflow_dispatch` inputs (`tag`, `release_notes`), tag/`CHANGELOG.md` note extraction, and automatic release publishing.

## [1.2.0] - 2026-12-12

### Changed
- **Bidirectional Ask AI Sync**: Clicking YouTube's native **Ask** button below the video automatically switches the sidebar to the **Ask AI** tab; closing the Ask AI panel with **X** automatically returns to the **Suggestions** tab.
- **Default-Only Extension Popup**: Changing the selection in the extension popup now updates only the saved default view (without changing open YouTube tabs live) and offers **Reload YouTube** or **Next reload** actions.
- **Session-Scoped Tab Switching**: Switching tabs in the sidebar switcher changes the view for the current page without overwriting your saved default.

## [1.1.0] - 2026-12-06

### Added
- Renamed extension and repository to **YT Sidebar**.
- Upgraded the sidebar into a 3-mode switcher: **Suggestions**, **Comments**, and **Ask AI** (defaulting to **Suggestions**).
- Added independent, smooth scrolling (`overscroll-behavior: contain`) across all three modes with the switcher pinned at the top.
- Automatically expands the video description on watch pages.

## [1.0.2] - 2026-12-06

### Fixed
- Kept the sidebar toggle fixed at the top while scrolling through comments, while scrolling naturally with the page when disabled.

## [1.0.1] - 2026-12-06

### Added
- Added a persistent toggle switch at the top of the YouTube sidebar.

## [1.0.0] - 2026-12-06

### Added
- Initial release replacing the YouTube suggestions sidebar with an independently scrollable comments section and popup toggle.

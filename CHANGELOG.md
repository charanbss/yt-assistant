# Changelog

All notable changes to **YT Assistant** are documented in this file.

## [2.11.0] - 2026-12-19

### Added & Improved
- **Reorganized 4-Tab Popup**: Split popup controls into clear, purpose-driven tabs — **Layout** (Sidebar, Overlay, Clean feed), **Focus** (Nudge Before Shorts, Auto-close sec, Keep Autoplay off, Default playback speeds), **Limits** (Day starts, Break every, Daily budgets, Quiet Hours), and **Tasks** (Built-in & Custom break tasks).
- **Inline Popover Shortcut Cheat Sheet (`?`)**: Added a compact `?` button beside `✕` in the stats popover header that toggles a 2-column glassy keycap reference for all shortcuts and pill gestures.
- **Smooth Popover Entrance, `Esc`, & `Alt+P`**: Added a subtle `160ms` fade/scale entrance animation, `Esc` to close the cheat sheet/popover, and **`Alt+P`** to toggle the popover from anywhere on YouTube.
- **Keep Autoplay Off Toggle**: New live toggle (`ytKeepAutoplayOff`) inside **Focus → Playback** (included in Export/Import backups) that keeps YouTube's Autoplay toggle off on `/watch`.
- **Zen Mode (`Alt+F`)**: New shortcut that hides `#secondary`, `#below`, `#comments`, and end-screen cards on `/watch` while keeping full player controls intact.

### Maintenance
- **GitHub Actions Deprecation Fix**: Replaced `softprops/action-gh-release@v2` (Node.js 20 warning) with native `gh release create` in `.github/workflows/release.yml`, automatically applying release titles and `--latest`.

## [2.10.0] - 2026-12-19

### Improved & Changed
- **Glassy Aligned Stats Popover**:
  - Removed the micro progress bars that disrupted horizontal row alignment.
  - Redesigned the popover stats into a single, intuitive 3-column comparison table (**Metric | Session | Today**) with perfectly aligned tabular numbers, subtle hairline row dividers, an emphasized **Total** summary row, and frosted glassy light/dark styling matching the popup.

### Fixed
- **Copy-Link Timeout Sync**: Synced `/watch` fade-out timing directly to YouTube's `.ytp-autohide` class (`.html5-video-player:hover:not(.ytp-autohide)`) so the Copy Link button never disappears early, and extended the `#shorts-player` stillness timeout to `3.5s`.

## [2.9.1] - 2026-12-19

### Fixed
- **Copy-Link Button Auto-Hide**: Now requires active hover + mouse movement (`data-yt-copy-active`), fading out after `2.5s` of stillness, on `pointerleave`, or right alongside YouTube's player controls (`.ytp-autohide`).

## [2.9.0] - 2026-12-19

### Added & Improved
- **Drag-to-Masthead Docking & Pull-Out to Float**:
  - Drag the **Floating** hero pill up into the YouTube masthead to dock it back into **Masthead** mode (with a subtle blue ring highlight and dashed `#yt-assist-drop-zone` slot cue inside `ytd-masthead #end`).
  - Reverse gesture: drag the pill out of the masthead (past `12px`) to undock straight into **Floating** mode wherever you release it.
- **Snap-to-Corners / Edge Magnetism**: Releasing the floating pill within `28px` of any screen edge or corner snaps cleanly to a `16px` margin.
- **Default Floating Position & Reset**:
  - Switching to **Floating** from the popup or shortcut always starts at the default bottom-left spot (`left: 16px; bottom: 16px;`) — custom placement is kept only when you pull it out or drag it.
  - Docking back to **Masthead** clears `ytFloatingPos`; double-clicking the floating pill resets it to default (`Floating position reset` toast).
  - Automatically re-clamps inside the viewport on `window.resize` so it never gets pushed off-screen.

## [2.8.0] - 2026-12-19

### Added & Improved
- **Hide Fundraisers Toggle**: Added a live **Hide fundraisers** toggle (`ytHideFundraiser`) in the **General** tab that completely hides the collapsible fundraiser bar and donation shelves on watch pages without requiring a reload.
- **Break Reminder Auto-Resume + Autoplay Off**: Clicking **OK** on a Break Reminder now resumes playback of the current video and turns YouTube's native **Autoplay** toggle off (if enabled) so the next video doesn't automatically start, showing an `Autoplay turned off` toast.
- **Copy-Link Button Alignment & Size**:
  - Updated the hover Clean-Link Copy button to shift **downwards along the right edge** (instead of left) when avoiding YouTube's info button, cards teaser, or top-right overlay (only falling back left if no vertical slot fits).
  - Sized the button to match YouTube's native `.ytp-cards-button` dynamically (`36px` default, `18px` icon).

### Refactored
- **Full Export/Import Settings Parity**: Added `hideFundraiser`, `shortsGateEnabled`, `shortsGateSeconds`, `windDownEnabled`, `windDownStartHour`, `windDownEndHour`, and `windDownGrayscale` to JSON Export/Import backups in `src/popup.js`, and updated the version fallback to `2.8.0`.
- **Cleaner & Lighter Runtime**: Extracted shared `COPY_LINK_SVG` / `COPY_CHECK_SVG` constants and `normalizeGateSeconds()` helper, and skipped redundant DOM writes in `positionPlayerCopyButton()`, `applyHideShorts()`, and `applyGrayscaleThumbs()` when state/coordinates are unchanged.

## [2.7.0] - 2026-12-19

### Added & Improved
- **Editable & Animated Nudge Before Shorts**:
  - Added a numerical **Auto-close (sec)** field (`ytShortsGateSeconds`, `1`–`60` seconds, default `4`) right beneath **Nudge Before Shorts** in the **General** tab.
  - Upgraded the overlay with smooth fade/scale entrance animations, a gentle pulsing breathing orb, a glowing countdown bar, and a live `Auto-closes in Xs` timer (under budget). Over-budget nudges keep the coral-amber alert orb and require clicking **OK** or **Back to Home**.
- **Quiet Hours (Renamed from Wind-down) + Grayscale Thumbnails**:
  - Renamed **Wind-down** to **Quiet Hours** in the **Limits** tab and updated the pill badge to `🌙 Quiet` (existing saved schedule preserved).
  - Added a **Grayscale thumbnails** toggle (`ytWindDownGrayscale`) inside **Quiet Hours** that desaturates Home, Search, and Sidebar suggestion thumbnails during Quiet Hours (softening subtly on hover).

### Changed
- **Break Reminders Keep Playback Paused**: Clicking **OK** on a Break Reminder now keeps paused videos paused until you manually press play (instead of auto-resuming).

## [2.6.2] - 2026-12-19

### Fixed
- **Nudge Before Shorts Triggering**:
  - Matched both `/shorts` and `/shorts/...` paths (catching YouTube's sidebar navigation before redirect).
  - Prevented `lastPathWasShorts` from being set before settings load and moved initial `checkShortsFrictionGate()` after `hourlyUsage` loads so budget status is accurate.
  - Also invokes the check on `yt-page-data-updated` for instant SPA detection.
- **Popover Streak Calculation**: Fixed a `ReferenceError` in `getUnderBudgetStreakDays()` (`getDaySeries` → `getDayHourlySeries`).

## [2.6.1] - 2026-12-19

### Improved & Fixed
- **Popup Header Cleanup**: Removed the `"Active on youtube.com"` subtitle line from the popup header.
- **Nudge Before Shorts**: Renamed **Shorts breather** to **Nudge Before Shorts**, triggers every time you navigate from a non-Shorts URL to a `/shorts/` URL, and continuously pauses the initial Short until the overlay finishes (`4s` auto-close bar when under budget) or you click **OK** / **Back to Home** (no auto-close when over budget).

## [2.6.0] - 2026-12-19

### Added & Improved
- **Shorts Breather (Friction Gate)**:
  - Optional **Shorts breather** toggle in the **General** tab pauses playback once when opening `/shorts/` with a subtle glassy dialog: *"Pause, take a breather — do we really need Shorts right now?"*
  - Stays open until you click **Continue** / **OK** or **Back to Home** (never self-closes), and displays a **Shorts budget reached** badge when over your Shorts time or count budget.
- **Wind-Down Quiet Window**:
  - New collapsible **Wind-down** section in the **Limits** tab lets you set an optional quiet window (e.g., `11:00 PM – 7:00 AM`, overnight-aware).
  - Automatically hides Shorts during the window (without overwriting your saved **Hide Shorts** preference) and shows a subtle **🌙 Sleep** badge in the hero pill.
- **Under-Budget Streak Indicator**:
  - Shows consecutive completed days under your **Total** daily budget (`🔥 Xd`) beside the **YT Assistant** heading in the popup and inside the hero-pill stats popover header.
- **Budget Progress Micro-Bars in Popover**:
  - Adds razor-thin `3px` progress bars under **Today → Total** (amber/orange) and **Today → Shorts** (coral-amber) in the stats popover whenever a budget is configured.
- **Smart Copy-Link Feedback**:
  - Clicking the top-right hover Copy Link button now briefly swaps to a crisp checkmark (`✓`) with a soft emerald pulse alongside the toast for instant cursor-level confirmation.

## [2.5.3] - 2026-12-19

### Improved & Added
- **Live Expand Description**: Toggling **Expand description** now applies live via `chrome.storage.onChanged` with no reload prompt required.
- **Collapsible Tasks Tab Order**: Moved **Built-in tasks (10)** to the top of the **Tasks** tab (collapsible, closed by default) and made **Custom tasks** collapsible as well.
- **Tiered Budget Reminder Toasts**: Added milestone toasts for **Total time**, **Shorts time**, and **Shorts count** at **50%** (halfway), **80%** (20% left), **90%** (10% left), and **100%** (reached) — firing only the highest reached milestone once per day per limit to avoid spam.

## [2.5.2] - 2026-12-19

### Fixed & Changed
- **Fixed Persistent Reload & Reset Banners**: Added global `[hidden] { display: none !important; }` in `src/popup.css` so the **Reload / Later** banner and **Reset / Continue** confirmation box stay completely hidden until triggered (and dismiss cleanly when clicking **Later** or **Cancel**).
- **New Glassy Extension Icon**: Updated `icon16.png`, `icon48.png`, and `icon128.png` to a modern glassy blue-indigo squircle matching the redesigned popup theme.

## [2.5.1] - 2026-12-19

### Improved & Added
- **Glassy Tabbed Popup Redesign**: Replaced the crowded screen with a modern translucent glassy UI, softer slate-blue accent (reserving red strictly for **Reset**), minimal text, **General | Limits | Tasks** tabs, and collapsible accordions for **Daily budgets**, **Playback speed**, and **Built-in tasks (10)**.
- **10% Budget Remaining Toasts**: Shows a subtle glassy toast once per day per budget category (**Total time**, **Shorts time**, **Shorts count**) when only 10% or less remains.

## [2.5.0] - 2026-12-19

### Added & Improved
- **Dedicated `Tasks & Speed` Sub-Page in Popup**:
  - Added a clean icon button in the popup header (beside the power toggle) to switch to a separate **Tasks & Speed** page (`← Back` returns to the main overview), keeping the primary popup minimal and uncluttered.
- **Custom Movement Break Tasks (Up to 5)**:
  - Add and remove up to **5** custom movement tasks (`ytCustomBreakTasks`) while keeping all **10 built-in tasks** intact.
  - Break reminders pick randomly from the combined pool (built-in + custom tasks), with live sync across open YouTube tabs and full Export/Import backup support.
- **Smart Playback Speed per Media Type**:
  - Set default playback speeds via numerical entry (`0.25×` – `4×`, step `0.05`) separately for **Videos** (`ytSpeedVideo`), **Music** (`ytSpeedMusic`), and **Shorts** (`ytSpeedShorts`).
  - Applies automatically when entering a video, music video, or Short (and immediately when changed in the popup) without overriding manual speed changes on the current video. Included in Export/Import backups.

### Fixed
- **Full-Screen Copy Button Overlap**: Fixed `positionPlayerCopyButton()` in `src/tracker.js` to detect the actual `#yt-assist-pill` and visible `#yt-assist-popover` elements (and recalculate on `fullscreenchange` and overlay renders) so the hover Copy Link button never overlaps the full-screen pill or stats popover.

## [2.4.1] - 2026-12-19

### Improved
- **Smart Top-Right Hover Copy Link Button**:
  - Moved the hover-only clean-link copy button to the **top-right** corner across all YouTube video players (normal, theater, fullscreen) and Shorts, visible strictly on player hover.
  - Made the button slightly more prominent (`34px` glassy circular button with `16px` icon, crisp border, and subtle drop shadow).
  - Automatically repositions around existing YT Assistant overlays/popovers and YouTube player UI elements (info button, cards teaser, top-right chrome buttons, and open player popups) so it never overlaps them.

## [2.4.0] - 2026-12-18

### Added & Improved
- **Daily Total & Shorts Budgets**:
  - Added configurable **Total time**, **Shorts time**, and **Shorts count** daily budget selectors in the popup (`chrome.storage.local`), updating live without requiring a page reload and included in Export/Import backups.
  - Added distinct, subtle passive visual indicators on both the hero pill and the popup's circular hero rings when approaching (`>= 80%`) or reaching (`>= 100%`) a budget: warm amber/orange for **Total**, and a distinct slightly more intense coral-amber tint for **Shorts** (never harsh solid red, blending cleanly with the glassy full-screen and masthead UI).
- **Hover Player Clean-Link Copy Button**:
  - Added a small, subtle glassy link-copy button (`top-left` of the video player) that appears only on mouse hover in regular/small, theater, full-screen, and Shorts players.
  - Clicking copies a tracking-free canonical YouTube URL; **Shift+click** (or `Alt+click`) includes the current playback timestamp (`&t=...s`), matching `Alt+C` / `Alt+Shift+C`.

## [2.3.0] - 2026-12-18

### Added & Improved
- **New Keyboard Shortcuts & Subtle Glassy Toast**:
  - `Alt+O`: Toggle the usage overlay pill between visible (`Masthead` / `Floating`) and `Off` without interrupting tracking.
  - `Alt+C`: Copy a clean, canonical YouTube link with tracking parameters (`?si=...`, `&pp=...`) stripped.
  - `Alt+Shift+C`: Copy a clean YouTube link with the current playback timestamp (`&t=...s`).
- **Hide Shorts Toggle**:
  - Added a **Hide Shorts** toggle in the popup that hides Shorts shelves and items across **Home**, **Search**, and **Suggestions** immediately without requiring a page reload.
- **Today / 7-Day Chart Toggle in Popover**:
  - Added a **Today | 7 Days** toggle to the hero-pill stats popover so you can switch between the 24-hour hourly breakdown and a 7-day stacked bar chart (**Videos**, **Music**, **Shorts**).
- **Live Popup Sync**:
  - The popup's circular hero stats (`Today`, `Videos`, `Music`, `Shorts`) and controls now update live while the popup is open via `chrome.storage.onChanged`.

## [2.2.1] - 2026-12-18

### Fixed
- **Early Comment Count Display**: Shows the compact comment count on the **Comments** / **Chat & Comments** tab immediately on watch-page load (from YouTube's watch data & comments entry-point teaser) without waiting to open the Comments tab.

## [2.2.0] - 2026-12-18

### Added & Improved
- **Separate Music Video Tracking (`youtube.com`)**:
  - Automatically identifies music videos locally on `www.youtube.com` via live YouTube player metadata (`playerMicroformatRenderer.category === "Music"`, `videoDetails.musicVideoType`, `" - Topic"` channels), Official Artist Channel badges, and music description cards—with `music.youtube.com` out of scope—and times them separately as **Music** (`musicMs` / `musicCount`), alongside **Videos**, **Shorts**, and **Browsing**.
  - Added a **Music** circular hero ring in the popup, color-coded **Music** rows and an active **Music** badge in the hero-pill stats popover, a 3-color stacked 24-hour activity chart (**Videos**, **Music**, **Shorts**) with legend, and `schemaVersion: 3` Export/Import support (backward-compatible with older backups).
  - Updated the hero pill count metric to always display today's combined **Videos + Music + Shorts** count across all surfaces.
- **Random Movement Tasks on Break Reminders**:
  - Break reminder dialogs now include a randomly selected physical movement task from a preloaded set of 10 quick activities to get you up and moving before clicking **OK** to resume playback.
- **15-Second Paused-to-Browsing Transition**:
  - Pausing a video or music video on `/watch` automatically transitions counting from **Videos** / **Music** into **Browsing** after **15 seconds** (while the 30-second idle stop still halts counting if there is no activity).
- **Collapsible Fundraiser Bar**:
  - When a watch page includes a YouTube fundraiser shelf, it now appears in a clean, collapsible **Fundraiser** bar directly above the sidebar across all modes—and stays completely hidden when no fundraiser is present.
- **Multi-Tab Time Arbitration**:
  - Across multiple open YouTube tabs, only **one** tab assigns usage time per second (`ytAssistTabRegistryV1`), with active **video/music playback taking precedence over browsing**, and non-leader tabs staying live-synced via `chrome.storage.onChanged`.
- **Playback-Start Media Counting**:
  - Video, music, and Shorts counts now increment only once playback actually starts (including after page reloads) rather than on initial page load.

## [2.1.1] - 2026-12-15

### Fixed
- **30-Second Inactivity Stop**: Stops the usage timer after 30 seconds when no video is playing and you are inactive/off the tab, resuming immediately when you return (continuing the same session if under 15 minutes or starting a new session after 15+ minutes).

## [2.1.0] - 2026-12-15

### Highlights & Improvements
- **Updated Hero Pill Metrics**: Displays **Today's Total Videos + Shorts** (automatically switching to **Today's Shorts Count** when watching Shorts), **Today's Total Time**, and **Session Time**.
- **Movable Floating Mode & Quick Hide**: Drag the non-fullscreen **Floating** overlay pill anywhere on screen (position is saved across reloads/tabs, and the stats popover opens above or below automatically). Hovering the pill in **Masthead** or **Floating** mode reveals `✕` to turn the overlay off while keeping tracking active.
- **Live Overlay & Schedule Updates**: Changing **Usage overlay** (`Masthead` / `Floating` / `Off`), **Day starts**, or **Break reminder** in the popup applies immediately on open YouTube tabs with no page reload required.
- **Release Notes Clarity**: Improved release notes structure and automatic installation instructions in GitHub Releases.

## [2.0.1] - 2026-12-14

### Improved & Fixed
- **Full-Screen Glassy Overlay**: Fixed dark-mode CSS specificity so the full-screen usage pill renders with a crisp glassy dark-gray translucent background (`backdrop-filter: blur(12px)`) and high-contrast white text—staying clearly readable even over bright or white video frames.
- **Minimalist Modern Popup UI**: Redesigned the popup with circular hero stat rings (`Today`, `Videos`, `Shorts`), custom-styled select dropdowns, and a cleaner two-card settings layout.
- **Detailed Export & JSON Import**: Expanded **Export** to a `schemaVersion: 2` JSON backup with lifetime summaries, daily & hourly breakdowns, and settings; added **Import** to merge and restore backups.
- **15-Minute Session Continuity & Reload Resilience**:
  - Increased the session inactivity gap to **15 minutes** and added synchronous `pagehide` flushing so page refreshes never reset an active session, while any 15+ minute break starts a new session even without refreshing.
  - Added a `localStorage` backup mirror + automatic catch-up sync so reloading the extension in `chrome://extensions` (or updating from a new unpacked folder) keeps the timer running and preserves usage history.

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

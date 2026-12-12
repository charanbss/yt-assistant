# Changelog

All notable changes to **YT Sidebar** are documented in this file.

## [1.3.0] - 2026-12-12

### Added
- **Compact Comment Count**: Displays the compressed comment count (e.g., `543`, `1.7K`, `35K`, `1M`) on the **Comments** / **Chat & Comments** tab when greater than zero.
- **Auto-Expand Description Toggle**: Added an **Auto-expand description** toggle (enabled by default) in the extension popup.
- **Popup Theme Selector**: Added **Auto** (matches OS/browser theme), **Dark**, and **Light** theme options to the extension popup.
- **Keyboard Shortcuts & ARIA Navigation**: Added `Alt+1`, `Alt+2`, `Alt+3`, and `Alt+S` shortcuts on watch pages, plus `ArrowLeft` / `ArrowRight` / `Home` / `End` navigation on the sidebar tablist.
- **Playlist & Live Chat Handling**: Keeps collapsible playlists at the top of **Suggestions** mode; places Live Chat in a collapsible section at the top of **Comments** mode (keeping `iframe#chatframe` mounted without reloading), auto-collapses Live Chat when scrolling down comments and reopens on scroll back up, renames the tab to **Chat & Comments**, and syncs with YouTube's Live Chat buttons.
- **GitHub Actions CI & Release Prompting**: Added `.github/workflows/release.yml` with `workflow_dispatch` inputs (`tag`, `release_notes`), tag-annotation/`CHANGELOG.md` extraction, and automatic **Draft** creation when a new tag has no release notes yet.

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

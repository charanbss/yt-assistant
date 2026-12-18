# Privacy Policy — YT Assistant

**Last updated:** December 18, 2026

YT Assistant is designed for strict local privacy. It does **not** collect, transmit, share, or sell any personal data, browsing history, analytics, or user activity to any external server or third party.

## How Data Is Stored

- **Usage & Trend Metrics (`chrome.storage.local` + local backup mirror):** All YouTube, Music, and Shorts hourly time tracking, item counts, session timers, break reminder state, daily budget thresholds, floating pill position, and daily trend history (`ytHourlyUsage`, `ytCurrentSession`, `ytTrackingSince`, `ytDayStartHour`, `ytOverlayMode`, `ytFloatingPos`, `ytBreakReminderMinutes`, `ytTotalBudgetMinutes`, `ytShortsBudgetMinutes`, `ytShortsCountBudget`) are stored **exclusively on your local browser** via `chrome.storage.local` (with a local `localStorage` backup mirror and tab-arbitration registry on `youtube.com` so data survives unpacked updates and multiple tabs never double-count). This data is never synced to the cloud or sent outside your device.
- **UI Preferences (`chrome.storage.sync`):** Basic extension preferences (enable/disable state, default sidebar view, auto-expand description, and popup theme) are stored in `chrome.storage.sync`.
- **No External Network Requests:** The extension runs solely on `youtube.com` in your browser and makes zero network calls.
- **Manual Local Export, Import & Reset:** You can export your local hourly trend history at any time as a detailed JSON backup (**Export**), restore/merge a backup (**Import**), or permanently purge local history (**Reset** with two-step confirmation) from the extension popup.

## Clearing Cookies & Browser Data

- Clearing `youtube.com` **cookies, cache, or site data** does **not** delete your YT Assistant usage history or trends, because extension storage (`chrome.storage.local`) is isolated from website storage.
- Uninstalling the extension or explicitly clearing extension data in Chrome will remove local usage records (export a JSON backup beforehand if you wish to keep your historical trends).

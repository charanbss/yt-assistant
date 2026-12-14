# Privacy Policy — YT Assistant

**Last updated:** December 14, 2026

YT Assistant is designed for strict local privacy. It does **not** collect, transmit, share, or sell any personal data, browsing history, analytics, or user activity to any external server or third party.

## How Data Is Stored

- **Usage & Trend Metrics (`chrome.storage.local` only):** All YouTube and Shorts hourly time tracking, video/Shorts counts, session timers, break reminder state, and daily trend history (`ytHourlyUsage`, `ytCurrentSession`, `ytTrackingSince`, `ytDayStartHour`, `ytOverlayMode`, `ytBreakReminderMinutes`) are stored **exclusively on your local browser** via `chrome.storage.local`. This data is never synced to the cloud or sent outside your device.
- **UI Preferences (`chrome.storage.sync`):** Basic extension preferences (enable/disable state, default sidebar view, auto-expand description, and popup theme) are stored in `chrome.storage.sync`.
- **No External Network Requests:** The extension runs solely on `youtube.com` in your browser and makes zero network calls.
- **Manual Local Export & Reset:** You can export your local hourly trend history at any time as a JSON file (**Export**) or permanently purge local history (**Reset** with two-step confirmation) from the extension popup.

## Clearing Cookies & Browser Data

- Clearing `youtube.com` **cookies, cache, or site data** does **not** delete your YT Assistant usage history or trends, because extension storage (`chrome.storage.local`) is isolated from website storage.
- Uninstalling the extension or explicitly clearing extension data in Chrome will remove local usage records (export a JSON backup beforehand if you wish to keep your historical trends).

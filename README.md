# Regex Highlights

Chrome extension that highlights text on the current page when it matches your saved regular expression.

By default, it keeps the original 0189 behavior: dollar amounts whose ones digit, immediately left of the decimal, is `0`, `1`, `8`, or `9`.

Examples:

- `$10.25`
- `$11.25`
- `$18.25`
- `$19.25`
- `$101.25`
- `$1,209.25`

Install locally:

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this `regex-highlights-extension` directory.
5. Open the extension details page and click Extension options to change the regex or highlight style.
6. Reload any already-open pages after installing the extension.

Settings:

- The default regex is `\$[+-]?[0-9,]*([0189])\.\d{1,4}\b`.
- The default highlight uses high-contrast amber with dark text so matches stay readable on both light and dark pages.
- The first capture group can be shown in the trailing badge when badges are enabled. Badges are off by default.
- Changes save to Chrome sync storage and apply to open pages when the content script is active.

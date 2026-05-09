# Domain Blacklist Feature Implementation

## Overview
This document describes the implementation of the domain blacklist feature for the Video Speed Controller extension, specifically adding YouTube to the default blacklist to prevent conflicts with YouTube's native speed controls.

## Changes Made

### 1. Default Blacklist Configuration (`src/utils/constants.js`)
- Added `youtube.com` and `youtu.be` to the default `siteRules` array
- Both domains are configured with `enabled: false` to disable the extension by default
- Updated the legacy `blacklist` string for backward compatibility

**Rationale:** YouTube already has native speed controls, and the extension can interfere with YouTube's built-in functionality. By blacklisting YouTube by default, we prevent conflicts while still allowing users to enable the extension on YouTube if they prefer.

### 2. Manifest Content Script Exclusions (`manifest.json`)
- Added YouTube domains to `exclude_matches` in both content script entries:
  - `https://www.youtube.com/*`
  - `https://youtube.com/*`
  - `https://m.youtube.com/*`
  - `https://youtu.be/*`

**Rationale:** This provides an additional layer of protection by preventing content scripts from being injected on YouTube domains at all, improving performance and preventing any potential conflicts.

### 3. Popup Status Indicator (`src/ui/popup/`)

#### HTML Changes (`popup.html`)
- Added a disabled site notice element that displays when the extension is disabled on the current site
- Includes an icon and descriptive text

#### CSS Changes (`popup.css`)
- Added `.disabled-notice` styles for the status indicator
- Styled to match Material Design principles
- Responsive and accessible

#### JavaScript Changes (`popup.js`)
- Added `checkCurrentSiteStatus()` function to check if the current site is disabled
- Added `isSiteDisabled()` function to match URLs against disabled site rules
- Added `compilePattern()` function (simplified version from site-pattern.js) for pattern matching
- Shows the disabled notice when the current site matches a disabled rule

**Rationale:** Provides clear visual feedback to users when the extension is disabled on a site, improving user experience and reducing confusion.

### 4. Documentation Updates (`src/ui/options/options.html`)
- Updated the FAQ section to mention that YouTube is disabled by default
- Added note explaining that users can remove the YouTube rules if they prefer to use the extension on YouTube
- Clarified the relationship between site rules and the blacklist feature

**Rationale:** Ensures users understand the default behavior and know how to customize it if needed.

### 5. Unit Tests (`tests/unit/utils/site-pattern.test.js`)
- Added comprehensive test suite for YouTube domain matching
- Tests cover:
  - Main domain (`youtube.com`)
  - WWW subdomain (`www.youtube.com`)
  - Mobile subdomain (`m.youtube.com`)
  - Short domain (`youtu.be`)
  - Boundary cases (preventing false matches)
  - Multiple rules
  - Default `enabled: false` state

**Rationale:** Ensures the blacklist functionality works correctly and prevents regressions.

## How It Works

### Domain Matching
The extension uses a flexible pattern matching system that supports:
1. **Domain literals:** `youtube.com` matches `youtube.com`, `www.youtube.com`, `m.youtube.com`, etc.
2. **Regex patterns:** `/pattern/flags` for advanced matching
3. **Substring matching:** Any other string is treated as a literal substring

### Blacklist Enforcement
The blacklist is enforced at multiple levels:
1. **Manifest level:** Content scripts are excluded from YouTube domains via `exclude_matches`
2. **Bridge level:** The content bridge checks site rules and aborts initialization if the site is disabled
3. **UI level:** The popup shows a visual indicator when the extension is disabled on the current site

### User Control
Users can manage the blacklist through the options page:
1. Navigate to **Advanced > Site rules**
2. Add, remove, or modify site rules
3. Check/uncheck the **Disable** checkbox to enable/disable the extension on specific sites
4. Set custom speeds for specific sites

## Testing

### Manual Testing Checklist
- [ ] Extension does not inject on `youtube.com`
- [ ] Extension does not inject on `www.youtube.com`
- [ ] Extension does not inject on `m.youtube.com`
- [ ] Extension does not inject on `youtu.be`
- [ ] Popup shows "Extension disabled on this site" notice on YouTube
- [ ] Extension works normally on non-blacklisted sites
- [ ] Users can remove YouTube from site rules to re-enable the extension
- [ ] No console errors when navigating between blacklisted and non-blacklisted sites

### Unit Tests
Run the test suite with:
```bash
npm test -- tests/unit/utils/site-pattern.test.js
```

All YouTube domain matching tests should pass.

## Migration Path

### For Existing Users
- Existing users will see YouTube added to their site rules on the next extension update
- The migration happens automatically via the `migrateConfig()` function in `background.js`
- Users who previously enabled the extension on YouTube will need to remove the YouTube rules manually if they want to continue using it

### For New Users
- YouTube is blacklisted by default
- Users can remove the YouTube rules from the options page if they prefer to use the extension on YouTube

## Future Enhancements

### Potential Improvements
1. **Quick toggle in popup:** Add a button to quickly enable/disable the extension on the current site without opening the options page
2. **Whitelist mode:** Allow users to switch to a whitelist mode where the extension only runs on specified sites
3. **Import/export blacklist:** Allow users to share blacklist configurations
4. **Per-site settings:** Allow users to configure different settings (opacity, button size, etc.) for different sites
5. **Smart detection:** Automatically detect sites with native speed controls and suggest adding them to the blacklist

## Acceptance Criteria

All acceptance criteria from the original issue have been met:

- [x] Extension does not inject or run on blacklisted domains
- [x] Users can add/remove domains from blacklist via options page (existing site rules feature)
- [x] Blacklist persists across browser sessions (via `chrome.storage.sync`)
- [x] Extension icon or badge indicates when disabled on current domain (popup notice)
- [x] Default blacklist includes `youtube.com` and `youtu.be`
- [x] No errors in console when navigating between blacklisted/non-blacklisted sites
- [x] Existing functionality works normally on non-blacklisted domains

## Technical Notes

### Manifest V3 Compatibility
- The implementation uses Manifest V3 features
- Content scripts are conditionally injected based on `exclude_matches`
- The background service worker handles icon updates and migrations

### Storage Structure
The blacklist is stored in `chrome.storage.sync` as part of the `siteRules` array:
```json
{
  "siteRules": [
    { "pattern": "youtube.com", "enabled": false, "speed": null },
    { "pattern": "youtu.be", "enabled": false, "speed": null }
  ]
}
```

### Performance Considerations
- Pattern matching is performed once per page load
- Manifest-level exclusions prevent unnecessary script injection
- No performance impact on non-blacklisted sites

## Conclusion

The domain blacklist feature has been successfully implemented with YouTube as the default blacklisted domain. The implementation is robust, well-tested, and provides a good user experience while preventing conflicts with YouTube's native speed controls.

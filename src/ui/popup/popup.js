// Message type constants
const MessageTypes = {
  SET_SPEED: 'VSC_SET_SPEED',
  ADJUST_SPEED: 'VSC_ADJUST_SPEED',
  RESET_SPEED: 'VSC_RESET_SPEED',
  TOGGLE_DISPLAY: 'VSC_TOGGLE_DISPLAY',
};

/**
 * Check if the current site is disabled via site rules
 */
function checkCurrentSiteStatus() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs[0]) return;

    const currentUrl = tabs[0].url;
    if (!currentUrl) return;

    chrome.storage.sync.get({ siteRules: [] }, (storage) => {
      const isDisabled = isSiteDisabled(storage.siteRules, currentUrl);
      const notice = document.getElementById('disabled-site-notice');

      if (isDisabled && notice) {
        notice.style.display = 'flex';
      }
    });
  });
}

/**
 * Check if a URL matches any disabled site rule
 * @param {Array} rules - Site rules array
 * @param {string} url - URL to check
 * @returns {boolean} True if site is disabled
 */
function isSiteDisabled(rules, url) {
  if (!rules || !Array.isArray(rules)) return false;

  for (const rule of rules) {
    if (rule.enabled === false && rule.pattern) {
      const regex = compilePattern(rule.pattern);
      if (regex && regex.test(url)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Compile a pattern string into a RegExp (simplified version from site-pattern.js)
 * @param {string} pattern - Pattern string
 * @returns {RegExp|null} Compiled regex or null
 */
function compilePattern(pattern) {
  const trimmed = pattern.trim();
  if (!trimmed) return null;

  // Regex notation: /pattern/flags
  if (trimmed.startsWith('/')) {
    try {
      const parts = trimmed.split('/');
      if (parts.length < 3) return null;

      const regEndsWithFlags = /\/(?!.*(.).*\1)[gimsuy]*$/;
      const hasFlags = regEndsWithFlags.test(trimmed);
      const flags = hasFlags ? parts.pop() : '';
      const regex = parts.slice(1, hasFlags ? undefined : -1).join('/');

      if (!regex) return null;
      return new RegExp(regex, flags);
    } catch {
      return null;
    }
  }

  // Domain literal or substring
  const escaped = pattern.replace(/[|\\{}()[\]^$+*?.]/g, '\\$&');
  const looksLikeDomain = pattern.includes('.') && !pattern.includes('/');

  if (looksLikeDomain) {
    return new RegExp(`(^|\\.|//)${escaped}(\\/|:|$)`);
  }
  return new RegExp(escaped);
}

document.addEventListener('DOMContentLoaded', () => {
  // Check if current site is disabled
  checkCurrentSiteStatus();

  // Load settings and initialize speed controls
  loadSettingsAndInitialize();

  // Settings button event listener
  document.querySelector('#config').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Power button toggle event listener
  document.querySelector('#disable').addEventListener('click', function () {
    // Toggle based on current state
    const isCurrentlyEnabled = !this.classList.contains('disabled');
    toggleEnabled(!isCurrentlyEnabled, settingsSavedReloadMessage);
  });

  // Initialize enabled state
  chrome.storage.sync.get({ enabled: true }, (storage) => {
    toggleEnabledUI(storage.enabled);
  });

  function toggleEnabled(enabled, callback) {
    chrome.storage.sync.set(
      {
        enabled: enabled,
      },
      () => {
        toggleEnabledUI(enabled);
        if (callback) {
          callback(enabled);
        }
      }
    );
  }

  function toggleEnabledUI(enabled) {
    const disableBtn = document.querySelector('#disable');
    disableBtn.classList.toggle('disabled', !enabled);

    // Update tooltip
    disableBtn.title = enabled ? 'Disable Extension' : 'Enable Extension';
  }

  function settingsSavedReloadMessage(enabled) {
    setStatusMessage(`${enabled ? 'Enabled' : 'Disabled'}. Reload page.`);
  }

  function setStatusMessage(str) {
    const status_element = document.querySelector('#status');
    status_element.classList.toggle('hide', false);
    status_element.innerText = str;
  }

  // Load settings and initialize UI
  function loadSettingsAndInitialize() {
    chrome.storage.sync.get(null, (storage) => {
      // Find the step values from keyBindings
      let slowerStep = 0.1;
      let fasterStep = 0.1;
      let resetSpeed = 1.0;

      if (storage.keyBindings && Array.isArray(storage.keyBindings)) {
        const slowerBinding = storage.keyBindings.find((kb) => kb.action === 'slower');
        const fasterBinding = storage.keyBindings.find((kb) => kb.action === 'faster');
        const fastBinding = storage.keyBindings.find((kb) => kb.action === 'fast');

        if (slowerBinding && typeof slowerBinding.value === 'number') {
          slowerStep = slowerBinding.value;
        }
        if (fasterBinding && typeof fasterBinding.value === 'number') {
          fasterStep = fasterBinding.value;
        }
        if (fastBinding && typeof fastBinding.value === 'number') {
          resetSpeed = fastBinding.value;
        }
      }

      // Update the UI with dynamic values
      updateSpeedControlsUI(slowerStep, fasterStep, resetSpeed);

      // Initialize event listeners
      initializeSpeedControls();
    });
  }

  function updateSpeedControlsUI(slowerStep, fasterStep, resetSpeed) {
    // Update decrease button
    const decreaseBtn = document.querySelector('#speed-decrease');
    if (decreaseBtn) {
      decreaseBtn.dataset.delta = -slowerStep;
      decreaseBtn.querySelector('span').textContent = `-${slowerStep}`;
    }

    // Update increase button
    const increaseBtn = document.querySelector('#speed-increase');
    if (increaseBtn) {
      increaseBtn.dataset.delta = fasterStep;
      increaseBtn.querySelector('span').textContent = `+${fasterStep}`;
    }

    // Update reset button
    const resetBtn = document.querySelector('#speed-reset');
    if (resetBtn) {
      resetBtn.textContent = resetSpeed.toString();
    }
  }

  // Speed Control Functions
  function initializeSpeedControls() {
    // Set up speed control button listeners
    document.querySelector('#speed-decrease').addEventListener('click', function () {
      const delta = parseFloat(this.dataset.delta);
      adjustSpeed(delta);
    });

    document.querySelector('#speed-increase').addEventListener('click', function () {
      const delta = parseFloat(this.dataset.delta);
      adjustSpeed(delta);
    });

    document.querySelector('#speed-reset').addEventListener('click', function () {
      // Set directly to preferred speed instead of toggling
      const preferredSpeed = parseFloat(this.textContent);
      setSpeed(preferredSpeed);
    });

    // Set up preset button listeners
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', function () {
        const speed = parseFloat(this.dataset.speed);
        setSpeed(speed);
      });
    });
  }

  function setSpeed(speed) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: MessageTypes.SET_SPEED,
          payload: { speed: speed },
        });
      }
    });
  }

  function adjustSpeed(delta) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: MessageTypes.ADJUST_SPEED,
          payload: { delta: delta },
        });
      }
    });
  }
});

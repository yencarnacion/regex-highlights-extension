(() => {
  "use strict";

  const STORAGE_KEY = "fd0189Settings";
  const DEFAULT_SETTINGS = {
    enabled: true,
    pattern: "\\$[+-]?[0-9,]*([0189])\\.\\d{1,4}\\b",
    flags: "g",
    style: {
      backgroundColor: "#ffcc33",
      backgroundOpacity: 90,
      borderColor: "#ffb000",
      textColor: "#111827",
      badgeBackgroundColor: "#111827",
      badgeTextColor: "#ffcc33",
      fontWeight: "900",
      borderRadius: 5,
      shadowStrength: 34,
      showBadge: false,
    },
  };
  const LEGACY_DEFAULT_STYLE = {
    backgroundColor: "#ffb940",
    backgroundOpacity: 24,
    borderColor: "#ffb940",
    textColor: "#fff2cf",
    badgeBackgroundColor: "#05070b",
    badgeTextColor: "#ffffff",
    fontWeight: "900",
    borderRadius: 5,
    shadowStrength: 28,
  };

  const VALID_FLAGS = new Set(["g", "i", "m", "s", "u", "v"]);
  const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(max, Math.max(min, number));
  }

  function normalizeColor(value, fallback) {
    return HEX_COLOR_RE.test(String(value || "")) ? String(value) : fallback;
  }

  function colorMatches(value, expected) {
    return String(value || "").toLowerCase() === expected;
  }

  function numberMatches(value, expected) {
    return Number(value) === expected;
  }

  function isLegacyDefaultStyle(style) {
    return Boolean(
      style
        && colorMatches(style.backgroundColor, LEGACY_DEFAULT_STYLE.backgroundColor)
        && numberMatches(style.backgroundOpacity, LEGACY_DEFAULT_STYLE.backgroundOpacity)
        && colorMatches(style.borderColor, LEGACY_DEFAULT_STYLE.borderColor)
        && colorMatches(style.textColor, LEGACY_DEFAULT_STYLE.textColor)
        && colorMatches(style.badgeBackgroundColor, LEGACY_DEFAULT_STYLE.badgeBackgroundColor)
        && colorMatches(style.badgeTextColor, LEGACY_DEFAULT_STYLE.badgeTextColor)
        && String(style.fontWeight || "") === LEGACY_DEFAULT_STYLE.fontWeight
        && numberMatches(style.borderRadius, LEGACY_DEFAULT_STYLE.borderRadius)
        && numberMatches(style.shadowStrength, LEGACY_DEFAULT_STYLE.shadowStrength),
    );
  }

  function migrateLegacyDefaultStyle(value) {
    const raw = value && typeof value === "object" ? value : {};
    const rawStyle = raw.style && typeof raw.style === "object" ? raw.style : null;
    if (!isLegacyDefaultStyle(rawStyle)) return value;

    return {
      ...raw,
      style: {
        ...rawStyle,
        ...DEFAULT_SETTINGS.style,
        showBadge: rawStyle.showBadge === true,
      },
    };
  }

  function sanitizeFlags(flags) {
    const seen = new Set();
    for (const flag of String(flags || "")) {
      if (VALID_FLAGS.has(flag)) seen.add(flag);
    }
    if (seen.has("u") && seen.has("v")) {
      seen.delete("v");
    }
    seen.add("g");
    return [...seen].join("");
  }

  function normalizeSettings(value) {
    const raw = value && typeof value === "object" ? value : {};
    const rawStyle = raw.style && typeof raw.style === "object" ? raw.style : {};
    const defaults = DEFAULT_SETTINGS.style;

    return {
      enabled: raw.enabled !== false,
      pattern: String(raw.pattern || DEFAULT_SETTINGS.pattern),
      flags: sanitizeFlags(raw.flags || DEFAULT_SETTINGS.flags),
      style: {
        backgroundColor: normalizeColor(rawStyle.backgroundColor, defaults.backgroundColor),
        backgroundOpacity: clampNumber(
          rawStyle.backgroundOpacity,
          0,
          100,
          defaults.backgroundOpacity,
        ),
        borderColor: normalizeColor(rawStyle.borderColor, defaults.borderColor),
        textColor: normalizeColor(rawStyle.textColor, defaults.textColor),
        badgeBackgroundColor: normalizeColor(
          rawStyle.badgeBackgroundColor,
          defaults.badgeBackgroundColor,
        ),
        badgeTextColor: normalizeColor(rawStyle.badgeTextColor, defaults.badgeTextColor),
        fontWeight: String(rawStyle.fontWeight || defaults.fontWeight),
        borderRadius: clampNumber(rawStyle.borderRadius, 0, 20, defaults.borderRadius),
        shadowStrength: clampNumber(rawStyle.shadowStrength, 0, 100, defaults.shadowStrength),
        showBadge: rawStyle.showBadge === true,
      },
    };
  }

  function loadSettings(callback) {
    chrome.storage.sync.get({ [STORAGE_KEY]: DEFAULT_SETTINGS }, (result) => {
      callback(normalizeSettings(migrateLegacyDefaultStyle(result[STORAGE_KEY])));
    });
  }

  function saveSettings(settings, callback) {
    chrome.storage.sync.set({ [STORAGE_KEY]: normalizeSettings(settings) }, callback);
  }

  function compilePattern(pattern, flags) {
    try {
      return { regex: new RegExp(pattern, sanitizeFlags(flags)), error: "" };
    } catch (error) {
      return { regex: null, error: error.message };
    }
  }

  function hexToRgba(hex, opacityPercent) {
    const normalized = normalizeColor(hex, "#000000");
    const alpha = clampNumber(opacityPercent, 0, 100, 100) / 100;
    const red = parseInt(normalized.slice(1, 3), 16);
    const green = parseInt(normalized.slice(3, 5), 16);
    const blue = parseInt(normalized.slice(5, 7), 16);
    return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
  }

  globalThis.FD0189 = {
    STORAGE_KEY,
    DEFAULT_SETTINGS,
    normalizeSettings,
    loadSettings,
    saveSettings,
    compilePattern,
    hexToRgba,
  };
})();

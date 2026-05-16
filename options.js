(() => {
  "use strict";

  const form = document.querySelector("#settings-form");
  const status = document.querySelector("#status");
  const preview = document.querySelector("#preview");
  const previewText = document.querySelector("#previewText");
  const fields = {
    enabled: document.querySelector("#enabled"),
    pattern: document.querySelector("#pattern"),
    flags: document.querySelector("#flags"),
    backgroundColor: document.querySelector("#backgroundColor"),
    backgroundOpacity: document.querySelector("#backgroundOpacity"),
    borderColor: document.querySelector("#borderColor"),
    textColor: document.querySelector("#textColor"),
    badgeBackgroundColor: document.querySelector("#badgeBackgroundColor"),
    badgeTextColor: document.querySelector("#badgeTextColor"),
    fontWeight: document.querySelector("#fontWeight"),
    borderRadius: document.querySelector("#borderRadius"),
    shadowStrength: document.querySelector("#shadowStrength"),
    showBadge: document.querySelector("#showBadge"),
  };

  let currentSettings = FD0189.normalizeSettings();

  function readForm() {
    return FD0189.normalizeSettings({
      enabled: fields.enabled.checked,
      pattern: fields.pattern.value.trim(),
      flags: fields.flags.value.trim(),
      style: {
        backgroundColor: fields.backgroundColor.value,
        backgroundOpacity: fields.backgroundOpacity.value,
        borderColor: fields.borderColor.value,
        textColor: fields.textColor.value,
        badgeBackgroundColor: fields.badgeBackgroundColor.value,
        badgeTextColor: fields.badgeTextColor.value,
        fontWeight: fields.fontWeight.value,
        borderRadius: fields.borderRadius.value,
        shadowStrength: fields.shadowStrength.value,
        showBadge: fields.showBadge.checked,
      },
    });
  }

  function writeForm(settings) {
    currentSettings = FD0189.normalizeSettings(settings);
    fields.enabled.checked = currentSettings.enabled;
    fields.pattern.value = currentSettings.pattern;
    fields.flags.value = currentSettings.flags;
    fields.backgroundColor.value = currentSettings.style.backgroundColor;
    fields.backgroundOpacity.value = currentSettings.style.backgroundOpacity;
    fields.borderColor.value = currentSettings.style.borderColor;
    fields.textColor.value = currentSettings.style.textColor;
    fields.badgeBackgroundColor.value = currentSettings.style.badgeBackgroundColor;
    fields.badgeTextColor.value = currentSettings.style.badgeTextColor;
    fields.fontWeight.value = currentSettings.style.fontWeight;
    fields.borderRadius.value = currentSettings.style.borderRadius;
    fields.shadowStrength.value = currentSettings.style.shadowStrength;
    fields.showBadge.checked = currentSettings.style.showBadge;
    renderPreview();
  }

  function applyPreviewStyle(mark, settings) {
    const style = settings.style;
    mark.style.setProperty("--fd0189-bg", FD0189.hexToRgba(style.backgroundColor, style.backgroundOpacity));
    mark.style.setProperty("--fd0189-border", style.borderColor);
    mark.style.setProperty("--fd0189-text", style.textColor);
    mark.style.setProperty("--fd0189-shadow", FD0189.hexToRgba(style.borderColor, style.shadowStrength));
    mark.style.setProperty("--fd0189-chip-bg", style.badgeBackgroundColor);
    mark.style.setProperty("--fd0189-chip-text", style.badgeTextColor);
    mark.style.setProperty("--fd0189-radius", `${style.borderRadius}px`);
    mark.style.setProperty("--fd0189-font-weight", style.fontWeight);
  }

  function renderPreview() {
    const settings = readForm();
    const compiled = FD0189.compilePattern(settings.pattern, settings.flags);
    preview.textContent = "";

    if (!compiled.regex) {
      setStatus(`Invalid regex: ${compiled.error}`, true);
      preview.textContent = previewText.value;
      return;
    }

    const text = previewText.value;
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    let match;

    while ((match = compiled.regex.exec(text)) !== null) {
      const matchedText = match[0];
      if (!matchedText) {
        compiled.regex.lastIndex += 1;
        continue;
      }
      if (match.index > cursor) {
        fragment.appendChild(document.createTextNode(text.slice(cursor, match.index)));
      }

      const mark = document.createElement("span");
      const badgeText = match[1] ? String(match[1]).slice(0, 8) : "";
      mark.className = badgeText && settings.style.showBadge
        ? "fd0189-dollar-mark fd0189-has-badge"
        : "fd0189-dollar-mark";
      if (badgeText && settings.style.showBadge) {
        mark.dataset.matchBadge = badgeText;
      }
      mark.textContent = matchedText;
      applyPreviewStyle(mark, settings);
      fragment.appendChild(mark);
      cursor = match.index + matchedText.length;
    }

    if (cursor < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(cursor)));
    }

    preview.appendChild(fragment);
    if (status.classList.contains("error")) setStatus("");
  }

  function setStatus(message, isError = false) {
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  form.addEventListener("input", renderPreview);
  previewText.addEventListener("input", renderPreview);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const nextSettings = readForm();
    const compiled = FD0189.compilePattern(nextSettings.pattern, nextSettings.flags);
    if (!compiled.regex) {
      setStatus(`Invalid regex: ${compiled.error}`, true);
      return;
    }

    FD0189.saveSettings(nextSettings, () => {
      currentSettings = nextSettings;
      setStatus("Saved");
      window.setTimeout(() => {
        if (currentSettings === nextSettings) setStatus("");
      }, 1800);
    });
  });

  document.querySelector("#reset").addEventListener("click", () => {
    writeForm(FD0189.DEFAULT_SETTINGS);
    FD0189.saveSettings(FD0189.DEFAULT_SETTINGS, () => setStatus("Reset"));
  });

  FD0189.loadSettings(writeForm);
})();

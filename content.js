(() => {
  "use strict";

  const MARK_CLASS = "fd0189-dollar-mark";
  const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "CODE",
    "PRE",
    "NOSCRIPT",
  ]);

  let scanQueued = false;
  let applyingHighlights = false;
  let settings = FD0189.normalizeSettings();
  let activeRegex = null;

  function shouldSkipNode(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    if (SKIP_TAGS.has(parent.tagName)) return true;
    return Boolean(parent.closest(`.${MARK_CLASS}, [contenteditable="true"]`));
  }

  function markerFor(text, match) {
    const mark = document.createElement("span");
    const badgeText = match[1] ? String(match[1]).slice(0, 8) : "";
    mark.className = badgeText && settings.style.showBadge ? `${MARK_CLASS} fd0189-has-badge` : MARK_CLASS;
    if (badgeText && settings.style.showBadge) {
      mark.dataset.matchBadge = badgeText;
    }
    mark.textContent = text;
    mark.title = "Highlighted by Regex Highlights";
    mark.setAttribute("aria-label", `${text}, highlighted match`);
    applyMarkerStyle(mark);
    return mark;
  }

  function applyMarkerStyle(mark) {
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

  function highlightTextNode(node) {
    if (!activeRegex || shouldSkipNode(node)) return;

    const text = node.nodeValue;
    activeRegex.lastIndex = 0;

    let match;
    let cursor = 0;
    let changed = false;
    const fragment = document.createDocumentFragment();

    while ((match = activeRegex.exec(text)) !== null) {
      const matchedText = match[0];
      if (!matchedText) {
        activeRegex.lastIndex += 1;
        continue;
      }
      if (match.index < cursor) continue;

      if (match.index > cursor) {
        fragment.appendChild(document.createTextNode(text.slice(cursor, match.index)));
      }
      fragment.appendChild(markerFor(matchedText, match));
      cursor = match.index + matchedText.length;
      changed = true;
    }

    if (!changed) return;

    if (cursor < text.length) {
      fragment.appendChild(document.createTextNode(text.slice(cursor)));
    }
    applyingHighlights = true;
    node.parentNode.replaceChild(fragment, node);
    applyingHighlights = false;
  }

  function scan(root = document.body) {
    if (!root || !settings.enabled || !activeRegex) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (shouldSkipNode(node)) {
          return NodeFilter.FILTER_REJECT;
        }
        activeRegex.lastIndex = 0;
        return activeRegex.test(node.nodeValue)
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_REJECT;
      },
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(highlightTextNode);
  }

  function removeHighlights() {
    const marks = [...document.querySelectorAll(`.${MARK_CLASS}`)];
    if (!marks.length) return;

    applyingHighlights = true;
    const parents = new Set();
    marks.forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      parents.add(parent);
      mark.replaceWith(document.createTextNode(mark.textContent));
    });
    parents.forEach((parent) => parent.normalize());
    applyingHighlights = false;
  }

  function queueScan() {
    if (scanQueued) return;
    scanQueued = true;

    const run = () => {
      scanQueued = false;
      scan();
    };

    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(run, { timeout: 250 });
      return;
    }
    window.setTimeout(run, 80);
  }

  function refreshHighlights() {
    const compiled = FD0189.compilePattern(settings.pattern, settings.flags);
    activeRegex = compiled.regex;
    removeHighlights();
    queueScan();
  }

  FD0189.loadSettings((loadedSettings) => {
    settings = loadedSettings;
    refreshHighlights();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync" || !changes[FD0189.STORAGE_KEY]) return;
    settings = FD0189.normalizeSettings(changes[FD0189.STORAGE_KEY].newValue);
    refreshHighlights();
  });

  const observer = new MutationObserver((mutations) => {
    if (applyingHighlights) return;
    for (const mutation of mutations) {
      if (mutation.type === "characterData" || mutation.addedNodes.length > 0) {
        queueScan();
        return;
      }
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();

(() => {
  "use strict";

  document.documentElement.classList.add("js");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) =>
    Array.from(root.querySelectorAll(selector));
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const platforms = ["termux", "windows", "macos"];
  const platformNames = {
    termux: "Termux",
    windows: "Windows",
    macos: "macOS",
  };
  const progressKey = "oc-guide-progress-v1";

  const storage = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* localStorage can be unavailable in private mode */
      }
    },
  };

  /* -------------------------------------------------------
     Theme
     ------------------------------------------------------- */

  const themeToggle = $("#themeToggle");
  const themeMeta = $('meta[name="theme-color"]');

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    if (themeMeta)
      themeMeta.setAttribute(
        "content",
        theme === "light" ? "#f7f3ec" : "#0a0a0b",
      );
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        theme === "light" ? "Aktifkan tema gelap" : "Aktifkan tema terang",
      );
    }
  }

  applyTheme(document.documentElement.dataset.theme || "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next =
        document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        localStorage.setItem("oc-theme", next);
      } catch {
        /* ignore */
      }
    });
  }

  /* -------------------------------------------------------
     Header, mobile nav, reading progress
     ------------------------------------------------------- */

  const header = $("#siteHeader");
  const menuToggle = $("#menuToggle");
  const readingBar = $("#readingBar");

  function closeNav() {
    if (!header || !menuToggle) return;
    header.classList.remove("nav-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Buka menu");
  }

  function toggleNav() {
    if (!header || !menuToggle) return;
    const isOpen = header.classList.toggle("nav-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Tutup menu" : "Buka menu");
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", toggleNav);
  }

  $$(".nav a").forEach((link) => link.addEventListener("click", closeNav));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNav();
  });

  document.addEventListener("click", (event) => {
    if (
      header &&
      header.classList.contains("nav-open") &&
      !header.contains(event.target)
    ) {
      closeNav();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900) closeNav();
  });

  let scrollTicking = false;

  function updateScrollUI() {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("is-scrolled", y > 8);
    if (readingBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const percent = max > 0 ? Math.min(100, Math.max(0, (y / max) * 100)) : 0;
      readingBar.style.width = `${percent}%`;
    }
    scrollTicking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        window.requestAnimationFrame(updateScrollUI);
        scrollTicking = true;
      }
    },
    { passive: true },
  );

  updateScrollUI();

  /* -------------------------------------------------------
     Platform tabs
     ------------------------------------------------------- */

  const platformTabs = $$(".platform-tab");
  const platformPanels = $$(".platform-panel");

  function isValidPlatform(name) {
    return platforms.includes(name);
  }

  function activatePlatform(name, options = {}) {
    if (!isValidPlatform(name)) return;

    platformTabs.forEach((tab) => {
      const selected = tab.dataset.platform === name;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && options.focusTab) tab.focus();
    });

    platformPanels.forEach((panel) => {
      const selected = panel.dataset.panel === name;
      panel.hidden = !selected;
      panel.classList.toggle("is-active", selected);
    });

    storage.set("oc-platform", name);

    if (options.updateHash !== false) {
      try {
        history.replaceState(null, "", `#${name}`);
      } catch {
        /* ignore */
      }
    }
  }

  platformTabs.forEach((tab) => {
    tab.addEventListener("click", () => activatePlatform(tab.dataset.platform));
  });

  platformTabs.forEach((tab, index) => {
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight")
        nextIndex = (index + 1) % platformTabs.length;
      if (event.key === "ArrowLeft")
        nextIndex = (index - 1 + platformTabs.length) % platformTabs.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = platformTabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      activatePlatform(platformTabs[nextIndex].dataset.platform, {
        focusTab: true,
      });
    });
  });

  $$("[data-platform-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const name = link.dataset.platformLink;
      activatePlatform(name);
      closeNav();
      const guide = $("#panduan");
      if (guide) {
        guide.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
      try {
        history.replaceState(null, "", `#${name}`);
      } catch {
        /* ignore */
      }
    });
  });

  const hashPlatform = window.location.hash.replace("#", "");
  const savedPlatform = storage.get("oc-platform", null);
  const userAgent = navigator.userAgent || "";
  let detectedPlatform = "termux";
  if (/Windows/i.test(userAgent)) detectedPlatform = "windows";
  else if (/Macintosh|Mac OS X/i.test(userAgent)) detectedPlatform = "macos";
  else if (/Android/i.test(userAgent)) detectedPlatform = "termux";

  const initialPlatform = isValidPlatform(hashPlatform)
    ? hashPlatform
    : isValidPlatform(savedPlatform)
      ? savedPlatform
      : detectedPlatform;

  activatePlatform(initialPlatform, { updateHash: false });

  if (hashPlatform && isValidPlatform(hashPlatform)) {
    const guide = $("#panduan");
    if (guide) {
      window.setTimeout(() => {
        guide.scrollIntoView({ behavior: "auto", block: "start" });
      }, 80);
    }
  }

  window.addEventListener("hashchange", () => {
    const name = window.location.hash.replace("#", "");
    if (isValidPlatform(name)) activatePlatform(name, { updateHash: false });
  });

  /* -------------------------------------------------------
     Hero terminal
     ------------------------------------------------------- */

  const terminals = {
    macos: {
      prompt: "$",
      command: "curl -fsSL https://opencode.ai/v2/install | bash",
      output: [
        { mark: "✓", text: "OpenCode v2.4.x terpasang", className: "" },
        { mark: "→", text: "Jalankan: opencode", className: "is-hint" },
      ],
    },
    windows: {
      prompt: "C:\\>",
      command: "npm install -g @opencode/cli",
      output: [
        { mark: "✓", text: "3 paket ditambahkan", className: "" },
        { mark: "→", text: "Jalankan: opencode", className: "is-hint" },
      ],
    },
    termux: {
      prompt: "$",
      command:
        "curl -fsSL https://hope2333.github.io/repo/install.sh | sh -s -- --install opencode",
      output: [
        { mark: "✓", text: "Native build terpasang", className: "" },
        {
          mark: "→",
          text: "Jalankan: opencode --version",
          className: "is-hint",
        },
      ],
    },
  };

  const termTabs = $$(".term-tab");
  const termPrompt = $("#termPrompt");
  const termCommand = $("#termCommand");
  const termOutput = $("#termOutput");
  let typeToken = 0;
  let typeTimer = null;
  let terminalCycle = null;
  let terminalIndex = 0;

  function renderTerminalOutput(data, token) {
    if (!termOutput) return;
    termOutput.innerHTML = "";
    data.output.forEach((line, index) => {
      window.setTimeout(
        () => {
          if (token !== typeToken || !termOutput) return;
          const row = document.createElement("div");
          row.className = `term-out-line ${line.className || ""}`.trim();
          const mark = document.createElement("span");
          mark.className = "out-mark";
          mark.textContent = line.mark;
          const text = document.createElement("span");
          text.textContent = line.text;
          row.append(mark, text);
          termOutput.appendChild(row);
        },
        140 + index * 190,
      );
    });
  }

  function typeTerminal(key, options = {}) {
    if (!terminals[key] || !termCommand || !termPrompt || !termOutput) return;
    const data = terminals[key];
    const token = ++typeToken;
    window.clearTimeout(typeTimer);

    termTabs.forEach((tab) => {
      const selected = tab.dataset.term === key;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });

    termPrompt.textContent = data.prompt;
    termCommand.textContent = "";
    termOutput.innerHTML = "";

    if (reducedMotion || options.instant) {
      termCommand.textContent = data.command;
      renderTerminalOutput(data, token);
      return;
    }

    let index = 0;

    function typeNextCharacter() {
      if (token !== typeToken) return;
      termCommand.textContent += data.command.charAt(index);
      index += 1;
      if (index < data.command.length) {
        typeTimer = window.setTimeout(typeNextCharacter, 17);
      } else {
        renderTerminalOutput(data, token);
      }
    }

    typeNextCharacter();
  }

  function startTerminalCycle() {
    if (reducedMotion) return;
    window.clearInterval(terminalCycle);
    terminalCycle = window.setInterval(() => {
      terminalIndex = (terminalIndex + 1) % platforms.length;
      typeTerminal(platforms[terminalIndex]);
    }, 7200);
  }

  termTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.term;
      terminalIndex = platforms.indexOf(key);
      window.clearInterval(terminalCycle);
      typeTerminal(key);
    });
  });

  if (termCommand) {
    window.setTimeout(() => {
      typeTerminal("macos");
      startTerminalCycle();
    }, 450);
  }

  /* -------------------------------------------------------
     Copy to clipboard
     ------------------------------------------------------- */

  const toast = $("#toast");
  const toastText = $("#toastText");
  let toastTimer = null;

  function showToast(message) {
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2200);
  }

  function getCopyText(button) {
    if (button.dataset.copyText) return button.dataset.copyText;
    const container = button.closest(
      ".code-block, .quick-command, .mini-command, .cheat-table tr, .update-card, .post-card",
    );
    if (!container) return "";
    const code = container.querySelector("pre code, code");
    if (!code) return "";
    const raw = code.textContent;
    if (code.closest("pre")) return raw.replace(/\s+$/, "");
    // Kode inline bisa terformat Prettier di beberapa baris; rapatkan spasi.
    return raw.replace(/\s+/g, " ").trim();
  }

  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      /* fall through to the legacy path */
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.top = "0";
      textarea.style.left = "0";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      return copied;
    } catch {
      return false;
    }
  }

  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-copy]");
    if (!button) return;

    const text = getCopyText(button);
    const copied = await copyText(text);

    if (!copied) {
      showToast("Gagal menyalin. Pilih teks secara manual.");
      return;
    }

    if (!button.dataset.originalLabel) {
      const label = button.querySelector("span");
      button.dataset.originalLabel = label
        ? label.textContent
        : button.getAttribute("aria-label") || "Salin";
    }
    if (!button.dataset.originalAria) {
      button.dataset.originalAria = button.getAttribute("aria-label") || "";
    }

    button.classList.add("is-copied");
    const label = button.querySelector("span");
    if (label) label.textContent = "Tersalin";
    button.setAttribute("aria-label", "Tersalin");

    showToast("Perintah disalin ke clipboard");

    window.setTimeout(() => {
      button.classList.remove("is-copied");
      if (label) label.textContent = button.dataset.originalLabel;
      button.setAttribute(
        "aria-label",
        button.dataset.originalAria || button.dataset.originalLabel || "Salin",
      );
    }, 1700);
  });

  /* -------------------------------------------------------
     Step progress
     ------------------------------------------------------- */

  const progress = storage.get(progressKey, {});
  const savedProgress =
    progress && typeof progress === "object" ? progress : {};

  function getSteps(platform) {
    return $$(`[data-panel="${platform}"] .step`);
  }

  function updateProgress(platform, persist = true) {
    const steps = getSteps(platform);
    if (!steps.length) return;

    const done = steps.filter((step) =>
      step.classList.contains("is-done"),
    ).length;
    const percent = Math.round((done / steps.length) * 100);

    const ring = $(`[data-progress-ring="${platform}"]`);
    if (ring) {
      ring.style.setProperty("--progress", String(percent));
      ring.classList.toggle("is-complete", percent === 100);
    }

    const value = $(`[data-progress-value="${platform}"]`);
    const count = $(`[data-progress-count="${platform}"]`);
    if (value) value.textContent = `${percent}%`;
    if (count) count.textContent = `${done}/${steps.length}`;

    const navLinks = $$(`[data-panel="${platform}"] .rail-nav a`);
    navLinks.forEach((link, index) => {
      link.classList.toggle(
        "is-done",
        Boolean(steps[index] && steps[index].classList.contains("is-done")),
      );
    });

    steps.forEach((step) => {
      const check = step.querySelector(".step-check");
      if (!check) return;
      const isDone = step.classList.contains("is-done");
      const number = step.dataset.step || "";
      check.setAttribute("aria-pressed", String(isDone));
      check.setAttribute(
        "aria-label",
        `${isDone ? "Batalkan tanda langkah" : "Tandai langkah"} ${number}${isDone ? "" : " selesai"}`,
      );
    });

    if (persist) {
      savedProgress[platform] = steps
        .map((step, index) =>
          step.classList.contains("is-done") ? index : null,
        )
        .filter((index) => index !== null);
      storage.set(progressKey, savedProgress);
    }
  }

  platforms.forEach((platform) => {
    const completed = Array.isArray(savedProgress[platform])
      ? savedProgress[platform]
      : [];
    getSteps(platform).forEach((step, index) => {
      step.classList.toggle("is-done", completed.includes(index));
    });
    updateProgress(platform, false);
  });

  document.addEventListener("click", (event) => {
    const check = event.target.closest(".step-check");
    if (!check) return;

    const step = check.closest(".step");
    const panel = step ? step.closest("[data-panel]") : null;
    if (!step || !panel) return;

    step.classList.toggle("is-done");
    updateProgress(panel.dataset.panel);
    showToast(
      step.classList.contains("is-done")
        ? "Langkah ditandai selesai"
        : "Tanda langkah dihapus",
    );
  });

  $$("[data-reset]").forEach((button) => {
    button.addEventListener("click", () => {
      const platform = button.dataset.reset;
      if (!isValidPlatform(platform)) return;
      getSteps(platform).forEach((step) => step.classList.remove("is-done"));
      updateProgress(platform);
      showToast(`Progres ${platformNames[platform]} direset`);
    });
  });

  /* -------------------------------------------------------
     Reveal on scroll
     ------------------------------------------------------- */

  const revealElements = $$(".reveal");

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" },
    );

    revealElements.forEach((element) => observer.observe(element));
  }

  /* -------------------------------------------------------
     Footer year
     ------------------------------------------------------- */

  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* -------------------------------------------------------
     Language: Indonesian / English with smooth transition
     ------------------------------------------------------- */

  const LANG_KEY = "oc-lang";
  const TEXT_NODE = NodeFilter.SHOW_TEXT;
  const ATTR_NAMES = [
    "aria-label",
    "title",
    "alt",
    "placeholder",
    "aria-roledescription",
  ];
  const ATTR_SELECTOR = ATTR_NAMES.map((name) => `[${name}]`).join(",");
  const originals = new WeakMap();
  const originalAttrs = new WeakMap();
  let currentLang = "id";
  let translationsEn = null;
  let translationsLoaded = false;
  const originalTitle = document.title;
  const metaDescription = document.querySelector('meta[name="description"]');
  const originalMetaDescription = metaDescription
    ? metaDescription.getAttribute("content") || ""
    : "";

  function normalizeLang(value) {
    return value === "en" ? "en" : "id";
  }

  function normalizeText(value) {
    return String(value).replace(/\s+/g, " ").trim();
  }

  function splitSpace(value) {
    const match = String(value).match(/^(\s*)([\s\S]*?)(\s*)$/);
    return match
      ? { leading: match[1], body: match[2], trailing: match[3] }
      : { leading: "", body: value, trailing: "" };
  }

  async function loadTranslations() {
    if (translationsLoaded) return;
    translationsLoaded = true;
    try {
      const response = await fetch(
        new URL("translations.en.json", document.baseURI).href,
        { cache: "force-cache" },
      );
      if (!response.ok) throw new Error("translations not found");
      translationsEn = await response.json();
    } catch {
      translationsEn = {};
    }
  }

  function isSkippedTextNode(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    if (
      parent.closest(
        "script, style, noscript, code, pre, kbd, samp, textarea, select, option, svg, [data-no-translate], .notranslate, .brand-text",
      )
    )
      return true;
    return normalizeText(node.nodeValue) === "";
  }

  function getTextNodes() {
    const walker = document.createTreeWalker(document.body, TEXT_NODE, {
      acceptNode(node) {
        return isSkippedTextNode(node)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function rememberOriginalAttrs() {
    document.querySelectorAll(ATTR_SELECTOR).forEach((element) => {
      if (
        element.closest("[data-no-translate], .notranslate, script, style, svg")
      )
        return;
      const store = originalAttrs.get(element) || {};
      ATTR_NAMES.forEach((name) => {
        if (element.hasAttribute(name) && !(name in store))
          store[name] = element.getAttribute(name) || "";
      });
      originalAttrs.set(element, store);
    });
  }

  function translateText(original, lang) {
    if (lang !== "en" || !translationsEn) return original;
    const key = normalizeText(original);
    const translated = translationsEn[key];
    if (!translated) return original;
    const parts = splitSpace(original);
    return parts.leading + translated + parts.trailing;
  }

  function applyLanguage(lang) {
    const next = normalizeLang(lang);
    currentLang = next;
    document.documentElement.lang = next === "en" ? "en" : "id";
    document.documentElement.dataset.lang = next;

    const nodes = getTextNodes();
    nodes.forEach((node) => {
      if (!originals.has(node)) originals.set(node, node.nodeValue);
      const original = originals.get(node);
      node.nodeValue = translateText(original, next);
    });

    rememberOriginalAttrs();
    document.querySelectorAll(ATTR_SELECTOR).forEach((element) => {
      if (
        element.closest("[data-no-translate], .notranslate, script, style, svg")
      )
        return;
      const store = originalAttrs.get(element) || {};
      ATTR_NAMES.forEach((name) => {
        if (!element.hasAttribute(name) && !(name in store)) return;
        const original =
          name in store ? store[name] : element.getAttribute(name) || "";
        const translated =
          next === "en" &&
          translationsEn &&
          translationsEn[normalizeText(original)]
            ? translationsEn[normalizeText(original)]
            : original;
        element.setAttribute(name, translated);
      });
    });

    if (next === "en") {
      document.title =
        translationsEn && translationsEn[normalizeText(originalTitle)]
          ? translationsEn[normalizeText(originalTitle)]
          : "OpenCode V2 Install Guide — Termux, Windows CMD, macOS";
    } else {
      document.title = originalTitle;
    }
    if (metaDescription) {
      const key = normalizeText(originalMetaDescription);
      metaDescription.setAttribute(
        "content",
        next === "en" && translationsEn && translationsEn[key]
          ? translationsEn[key]
          : originalMetaDescription,
      );
    }

    const toggle = $("#langToggle");
    const label = toggle ? toggle.querySelector("[data-lang-label]") : null;
    if (label) label.textContent = next === "en" ? "EN" : "ID";
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(next === "en"));
      toggle.setAttribute(
        "aria-label",
        next === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English",
      );
      toggle.setAttribute(
        "title",
        next === "en" ? "Ganti ke Bahasa Indonesia" : "Switch to English",
      );
    }
  }

  const PRODUCT_KEY = "oc-product";
  const PRODUCT_ATTR_NAMES = [
    "aria-label",
    "title",
    "alt",
    "placeholder",
    "aria-roledescription",
  ];
  const PRODUCT_ATTR_SELECTOR = PRODUCT_ATTR_NAMES.map(
    (name) => `[${name}]`,
  ).join(",");
  const PRODUCT_REPLACEMENTS = [
    [
      "npm install -g @opencode/cli@latest",
      "npm install -g @anthropic-ai/claude-code@latest",
    ],
    [
      "npm install -g @opencode/cli",
      "npm install -g @anthropic-ai/claude-code@latest",
    ],
    ["@opencode/cli@latest", "@anthropic-ai/claude-code@latest"],
    ["@opencode/cli", "@anthropic-ai/claude-code"],
    ["OpenCode V2.4.2", "Claude Code 2.1.332"],
    ["OpenCode v2.4.x", "Claude Code"],
    ["V2 Guide", "Claude Code Guide"],
    ["Panduan V2", "Panduan Claude Code"],
    ["OpenCode V2", "Claude Code"],
    ["OpenCode v2", "Claude Code"],
    ["OpenCode CLI", "Claude Code CLI"],
    ["OpenCode", "Claude Code"],
    [
      "https://opencode.ai/update/api/latest/cli/opencode/opencode-windows-x64.zip",
      "https://claude.ai/install.cmd",
    ],
    [
      "https://opencode.ai/update/api/latest/cli/opencode/opencode-windows-arm64.zip",
      "https://claude.ai/install.cmd",
    ],
    [
      "https://opencode.ai/update/api/latest/cli/opencode/opencode-darwin-arm64.zip",
      "https://claude.ai/install.sh",
    ],
    [
      "https://opencode.ai/update/api/latest/cli/opencode/opencode-darwin-x64.zip",
      "https://claude.ai/install.sh",
    ],
    ["https://opencode.ai/v2/install", "https://claude.ai/install.sh"],
    [
      "https://opencode.ai/v2/cli.json",
      "https://json.schemastore.org/claude-code-settings.json",
    ],
    [
      "https://opencode.ai/docs/",
      "https://docs.claude.com/en/docs/claude-code",
    ],
    ["https://opencode.ai", "https://claude.ai"],
    ["opencode.ai/v2/install", "claude.ai/install.sh"],
    ["opencode.ai", "claude.ai"],
    [
      "brew install anomalyco/tap/opencode-v2",
      "brew install --cask claude-code",
    ],
    ["anomalyco/tap/opencode-v2", "claude-code"],
    ["anomalyco/opencode/issues/47612", "anthropics/claude-code/issues/50270"],
    ["anomalyco/opencode/releases", "anthropics/claude-code/releases"],
    ["anomalyco/opencode", "anthropics/claude-code"],
    ["Hope2333/opencode-termux", "anthropics/claude-code"],
    [
      "https://hope2333.github.io/repo/install.sh | sh -s -- --install opencode",
      "https://claude.ai/install.sh | bash",
    ],
    [
      "curl -fsSL https://hope2333.github.io/repo/install.sh | sh -s -- --install opencode",
      "proot-distro install ubuntu\nproot-distro login ubuntu\ncurl -fsSL https://claude.ai/install.sh | bash",
    ],
    ["pkg install -y proot-distro", "pkg install -y proot-distro"],
    ["pkg upgrade opencode", "claude update"],
    ["opencode upgrade@latest", "claude update"],
    ["opencode upgrade", "claude update"],
    ["opencode update", "claude update"],
    [
      "opencode uninstall --dry-run",
      "npm uninstall -g @anthropic-ai/claude-code --dry-run",
    ],
    ["opencode uninstall", "npm uninstall -g @anthropic-ai/claude-code"],
    ["opencode service status", "claude doctor"],
    ["opencode service restart", "claude doctor"],
    ["opencode api get /api/info", "claude --version"],
    ["opencode --version", "claude --version"],
    ["opencode --help", "claude --help"],
    ["opencode web", "claude"],
    ["opencode serve", "claude"],
    ["opencode run", "claude"],
    ["opencode providers", "claude"],
    ["opencode auth", "claude"],
    ["opencode stats", "claude doctor"],
    ["opencode session", "claude"],
    ["opencode.json", ".claude/settings.json"],
    ["cli.json", "settings.json"],
    ["~/.config/opencode", "~/.claude"],
    ["~/.opencode/bin", "~/.local/bin"],
    ["~/.opencode", "~/.claude"],
    ["OPENCODE_", "CLAUDE_"],
    ["opencode.guide", "claudecode.guide"],
    ["opencode-tutorial", "claudecode-tutorial"],
    ["opencode", "claude"],
    ["Native Bionic", "proot-distro Ubuntu"],
    ["native Bionic", "proot-distro Ubuntu"],
    [
      "Build komunitas tanpa proot. Ringan dan langsung berjalan di Termux.",
      "Claude Code resmi butuh glibc; di Termux pakai proot-distro Ubuntu. Android belum didukung resmi.",
    ],
    [
      "Claude Code native di saku.",
      "Claude Code di Termux via proot-distro Ubuntu.",
    ],
    [
      "Jalankan coding agent langsung dari HP tanpa proot.",
      "Jalankan coding agent dari HP di dalam Ubuntu proot.",
    ],
    [
      "Build native hanya tersedia untuk aarch64 (ARM64).",
      "Jalur Claude Code Termux memakai Ubuntu proot; gunakan aarch64 atau x86_64 sesuai Android dan Ubuntu.",
    ],
    [
      "tidak membutuhkan glibc",
      "membutuhkan glibc yang tersedia di Ubuntu proot",
    ],
    ["tanpa proot", "dengan proot-distro Ubuntu"],
    [
      "Build komunitas ini memakai Bionic, jadi",
      "Claude Code di dalam Ubuntu proot memakai glibc, jadi",
    ],
    ["Bionic", "glibc Ubuntu proot"],
    [
      "Panduan utama di bawah memakai build native komunitas; alternatif proot memakai installer resmi di dalam Ubuntu.",
      "Panduan utama di bawah memakai proot-distro Ubuntu dengan installer resmi Claude Code; Android belum didukung resmi.",
    ],
  ];
  let currentProduct = "opencode";

  function normalizeProduct(value) {
    return value === "claudecode" ? "claudecode" : "opencode";
  }

  const productOriginals = new WeakMap();
  const productAttrOriginals = new WeakMap();
  const productHrefOriginals = new WeakMap();

  function collectProductNodes() {
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          if (
            parent.closest(
              "script, style, noscript, [data-no-translate], .notranslate, .product-toggle, .lang-toggle",
            )
          )
            return NodeFilter.FILTER_REJECT;
          return normalizeText(node.nodeValue) === ""
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT;
        },
      },
    );
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function applyProduct(product) {
    const next = normalizeProduct(product);
    currentProduct = next;
    document.documentElement.dataset.product = next;
    const nodes = collectProductNodes();

    if (next !== "claudecode") {
      nodes.forEach((node) => {
        const parent = node.parentElement;
        if (parent && parent.closest("code, pre") && productOriginals.has(node))
          node.nodeValue = productOriginals.get(node);
      });
      document.querySelectorAll("a[href]").forEach((element) => {
        if (productHrefOriginals.has(element))
          element.setAttribute("href", productHrefOriginals.get(element));
      });
      const readmeImage = document.querySelector("#readme-opencode img");
      if (readmeImage)
        readmeImage.setAttribute("src", "assets/opencode-readme.svg");
      updateProductToggle();
      return;
    }

    nodes.forEach((node) => {
      const parent = node.parentElement;
      const inCode = Boolean(parent && parent.closest("code, pre"));
      if (inCode && !productOriginals.has(node))
        productOriginals.set(node, node.nodeValue);
      const source = inCode
        ? productOriginals.get(node) || node.nodeValue
        : node.nodeValue;
      node.nodeValue = replaceProduct(source);
    });

    document.querySelectorAll(PRODUCT_ATTR_SELECTOR).forEach((element) => {
      if (
        element.closest(
          "[data-no-translate], .notranslate, script, style, svg, .product-toggle, .lang-toggle",
        )
      )
        return;
      const store = productAttrOriginals.get(element) || {};
      PRODUCT_ATTR_NAMES.forEach((name) => {
        if (!element.hasAttribute(name)) return;
        if (!(name in store)) store[name] = element.getAttribute(name) || "";
        element.setAttribute(name, replaceProduct(store[name]));
      });
      productAttrOriginals.set(element, store);
    });

    document.querySelectorAll("a[href]").forEach((element) => {
      const href = element.getAttribute("href") || "";
      if (!href.startsWith("http")) return;
      if (!productHrefOriginals.has(element))
        productHrefOriginals.set(element, href);
      element.setAttribute(
        "href",
        replaceProduct(productHrefOriginals.get(element)),
      );
    });

    document.title = replaceProduct(document.title);
    const meta = document.querySelector('meta[name="description"]');
    if (meta)
      meta.setAttribute(
        "content",
        replaceProduct(meta.getAttribute("content") || ""),
      );
    const readmeImage = document.querySelector("#readme-opencode img");
    if (readmeImage)
      readmeImage.setAttribute(
        "src",
        next === "claudecode"
          ? "assets/claudecode-readme.svg"
          : "assets/opencode-readme.svg",
      );
    updateProductToggle();
  }

  function replaceProduct(text) {
    let output = String(text);
    PRODUCT_REPLACEMENTS.forEach(([from, to]) => {
      output = output.split(from).join(to);
    });
    return output;
  }

  function updateProductToggle() {
    const toggle = $("#productToggle");
    const label = toggle ? toggle.querySelector("[data-product-label]") : null;
    const claude = currentProduct === "claudecode";
    if (label) label.textContent = claude ? "Claude Code" : "OpenCode";
    if (toggle) toggle.setAttribute("aria-pressed", String(claude));
  }

  async function setProduct(product) {
    const next = normalizeProduct(product);
    if (next === currentProduct) return;
    await loadTranslations();
    document.body.classList.add("is-lang-switching");
    await new Promise((resolve) => window.setTimeout(resolve, 110));
    applyLanguage(currentLang);
    applyProduct(next);
    try {
      localStorage.setItem(PRODUCT_KEY, next);
    } catch {
      /* ignore */
    }
    document.body.classList.remove("is-lang-switching");
    document.body.classList.remove("i18n-fade");
    void document.body.offsetWidth;
    document.body.classList.add("i18n-fade");
    window.setTimeout(() => document.body.classList.remove("i18n-fade"), 320);
  }

  const productToggle = $("#productToggle");
  if (productToggle) {
    productToggle.addEventListener("click", () =>
      setProduct(currentProduct === "claudecode" ? "opencode" : "claudecode"),
    );
  }
  let savedProduct = null;
  try {
    savedProduct = localStorage.getItem(PRODUCT_KEY);
  } catch {
    savedProduct = null;
  }
  currentProduct = normalizeProduct(savedProduct || "opencode");

  async function setLanguage(lang) {
    const next = normalizeLang(lang);
    if (next === currentLang) return;
    await loadTranslations();
    document.body.classList.add("is-lang-switching");
    await new Promise((resolve) => window.setTimeout(resolve, 110));
    applyLanguage(next);
    applyProduct(currentProduct);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
    document.body.classList.remove("is-lang-switching");
    document.body.classList.remove("i18n-fade");
    void document.body.offsetWidth;
    document.body.classList.add("i18n-fade");
    window.setTimeout(() => document.body.classList.remove("i18n-fade"), 320);
  }

  async function initLanguage() {
    let saved = null;
    try {
      saved = localStorage.getItem(LANG_KEY);
    } catch {
      saved = null;
    }
    currentLang = normalizeLang(saved || "id");
    await loadTranslations();
    applyLanguage(currentLang);
    applyProduct(currentProduct);
  }

  const langToggle = $("#langToggle");
  if (langToggle) {
    langToggle.addEventListener("click", () =>
      setLanguage(currentLang === "en" ? "id" : "en"),
    );
  }
  initLanguage();

  window.__ocReady = true;
})();

/* ==========================================================================
   MIDNIGHT DRIVE — SHARED STORE + PAGE CHROME
   --------------------------------------------------------------------------
   One small module used by every page:
   • safe localStorage read/write with versioned keys
   • booking draft, saved customer, saved contacts, local history, recently viewed
   • money, date, reference-ID and WhatsApp helpers
   • theme toggle, mobile drawer, focus trap, toasts, reveal-on-scroll
   • fills owner details from CONFIG into [data-*] slots
   Exposes `window.Store`.
   ========================================================================== */

(function () {
  "use strict";

  var C = window.CONFIG || {};
  var KEYS = C.storageKeys || {};
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var numberFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var overlayStack = [];

  /* ---- Tiny utilities --------------------------------------------------- */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(value) {
    var n = Number(value);
    if (!isFinite(n)) return "";
    return (C.currency || "৳") + numberFormat.format(Math.round(n));
  }

  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function reduceMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (err) {}
  }

  /* ---- Dates ------------------------------------------------------------ */
  function isoDate(date) {
    var d = date || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function todayISO() {
    return isoDate(new Date());
  }

  function addDaysISO(days) {
    var d = new Date();
    d.setDate(d.getDate() + Number(days || 0));
    return isoDate(d);
  }

  function parseISO(iso) {
    if (!iso) return null;
    var parts = String(iso).split("-");
    if (parts.length !== 3) return null;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(d.getTime()) ? null : d;
  }

  function fmtDate(iso) {
    var d = parseISO(iso);
    if (!d) return "";
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function fmtTime(value) {
    var parts = String(value || "09:00").split(":");
    var h = Number(parts[0]);
    var m = Number(parts[1] || 0);
    if (!isFinite(h)) h = 9;
    if (!isFinite(m)) m = 0;
    var suffix = h >= 12 ? "PM" : "AM";
    var hour = h % 12 || 12;
    return hour + ":" + pad(m) + " " + suffix;
  }

  function nowStamp() {
    var d = new Date();
    return fmtDate(isoDate(d)) + ", " + fmtTime(pad(d.getHours()) + ":" + pad(d.getMinutes()));
  }

  function makeRef() {
    var d = new Date();
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    var suffix = "";
    for (var i = 0; i < 4; i++) suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    return (C.refPrefix || "MD") + "-" + String(d.getFullYear()).slice(-2) + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + suffix;
  }

  /* ---- WhatsApp --------------------------------------------------------- */
  function waLink(message) {
    var number = String(C.whatsappNumber || "").replace(/\D/g, "");
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(message || C.whatsappGreeting || "Hi");
  }

  /* ---- Theme ------------------------------------------------------------ */
  function currentTheme() {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }

  function savedTheme() {
    try {
      var value = localStorage.getItem(KEYS.theme);
      return value === "dark" || value === "light" ? value : null;
    } catch (err) {
      return null;
    }
  }

  function applyTheme(theme, persist) {
    var dark = theme === "dark";
    var root = document.documentElement;
    root.classList.toggle("dark", dark);
    root.setAttribute("data-theme", dark ? "dark" : "light");
    if (persist) {
      try {
        localStorage.setItem(KEYS.theme, dark ? "dark" : "light");
      } catch (err) {}
    }
    var meta = document.getElementById("theme-color");
    if (meta) meta.setAttribute("content", dark ? "#0D0F12" : "#F4F1EA");
    document.querySelectorAll("[data-theme-toggle]").forEach(function (button) {
      button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
      button.setAttribute("title", dark ? "Switch to light theme" : "Switch to dark theme");
    });
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme: dark ? "dark" : "light" } }));
  }

  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    var root = document.documentElement;
    root.classList.add("theme-changing");
    applyTheme(next, true);
    window.setTimeout(function () {
      root.classList.remove("theme-changing");
    }, 340);
  }

  /* ---- Toast ------------------------------------------------------------ */
  function toast(message, type) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    var icon = type === "error" ? "alert-triangle" : type === "success" ? "check-circle-2" : "info";
    el.innerHTML = '<i data-lucide="' + icon + '" aria-hidden="true"></i><span></span>';
    el.querySelector("span").textContent = message;
    el.classList.toggle("is-error", type === "error");
    el.classList.toggle("is-success", type === "success");
    el.classList.add("show");
    window.clearTimeout(el._toastTimer);
    el._toastTimer = window.setTimeout(function () {
      el.classList.remove("show");
    }, 3400);
    if (window.lucide) window.lucide.createIcons();
  }

  /* ---- Overlays: drawer, viewer, dialogs -------------------------------- */
  function focusableIn(el) {
    var nodes = el.querySelectorAll(
      'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return Array.prototype.filter.call(nodes, function (node) {
      return node.offsetWidth > 0 || node.offsetHeight > 0 || node === document.activeElement;
    });
  }

  function openOverlay(el, trigger) {
    if (!el) return;
    el._trigger = trigger || document.activeElement;
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
    if (overlayStack.indexOf(el) === -1) overlayStack.push(el);
    document.body.classList.add("has-overlay");
    document.body.style.overflow = "hidden";
    var target = el.querySelector("[data-autofocus]") || focusableIn(el)[0];
    if (target) {
      window.setTimeout(function () {
        target.focus({ preventScroll: true });
      }, 40);
    }
  }

  function closeOverlay(el, returnFocus) {
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("aria-hidden", "true");
    overlayStack = overlayStack.filter(function (item) {
      return item !== el;
    });
    if (!overlayStack.length) {
      document.body.classList.remove("has-overlay");
      document.body.style.overflow = "";
    }
    if (returnFocus !== false && el._trigger && typeof el._trigger.focus === "function") {
      el._trigger.focus({ preventScroll: true });
    }
  }

  function topOverlay() {
    return overlayStack[overlayStack.length - 1] || null;
  }

  /* ---- Draft ------------------------------------------------------------ */
  function getDraft() {
    var draft = read(KEYS.draft, null);
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) return null;
    if (draft.carId && window.Fare && !window.Fare.carById(draft.carId)) return null;
    if (draft.tripTypeId && window.Fare && !window.Fare.tripById(draft.tripTypeId)) draft.tripTypeId = "full-day";
    if (draft.routeId && window.Fare && !window.Fare.routeById(draft.routeId)) draft.routeId = null;
    return draft;
  }

  function setDraft(patch) {
    var next = Object.assign({}, getDraft() || {}, patch || {});
    next.updatedAt = new Date().toISOString();
    write(KEYS.draft, next);
    return next;
  }

  function clearDraft() {
    remove(KEYS.draft);
  }

  /* ---- Customer --------------------------------------------------------- */
  function getCustomer() {
    var customer = read(KEYS.customer, null);
    if (!customer || typeof customer !== "object" || Array.isArray(customer)) return {};
    return {
      name: text(customer.name),
      phone: text(customer.phone),
      pickup: text(customer.pickup),
      district: text(customer.district)
    };
  }

  function saveCustomer(data) {
    var clean = {
      name: text(data.name),
      phone: text(data.phone),
      pickup: text(data.pickup),
      district: text(data.district)
    };
    write(KEYS.customer, clean);
    return clean;
  }

  function clearCustomer() {
    remove(KEYS.customer);
  }

  /* ---- Saved pickup contacts (max 6, de-duplicated) --------------------- */
  function getContacts() {
    var list = read(KEYS.contacts, []);
    if (!Array.isArray(list)) return [];
    return list
      .filter(function (item) {
        return item && typeof item === "object" && (text(item.name) || text(item.phone));
      })
      .slice(0, 6);
  }

  function saveContact(contact) {
    if (!contact) return getContacts();
    var list = getContacts();
    var key = (text(contact.phone) + "|" + text(contact.pickup)).toLowerCase();
    list = list.filter(function (item) {
      return (text(item.phone) + "|" + text(item.pickup)).toLowerCase() !== key;
    });
    list.unshift({
      name: text(contact.name),
      phone: text(contact.phone),
      pickup: text(contact.pickup),
      district: text(contact.district),
      drop: text(contact.drop),
      dropDistrict: text(contact.dropDistrict)
    });
    list = list.slice(0, 6);
    write(KEYS.contacts, list);
    return list;
  }

  function removeContact(index) {
    var list = getContacts().filter(function (_, i) {
      return i !== Number(index);
    });
    write(KEYS.contacts, list);
    return list;
  }

  /* ---- Local booking history (last 20) ---------------------------------- */
  function getHistory() {
    var list = read(KEYS.history, []);
    return Array.isArray(list) ? list.slice(0, 20) : [];
  }

  function addHistory(entry) {
    var list = getHistory();
    list.unshift(entry);
    list = list.slice(0, 20);
    write(KEYS.history, list);
    return entry;
  }

  /* ---- Recently viewed cars --------------------------------------------- */
  function addRecent(carId) {
    if (!carId) return;
    var list = read(KEYS.recent, []);
    if (!Array.isArray(list)) list = [];
    list = list.filter(function (id) {
      return id !== carId;
    });
    list.unshift(carId);
    write(KEYS.recent, list.slice(0, 6));
  }

  function getRecentCars() {
    var list = read(KEYS.recent, []);
    if (!Array.isArray(list) || !window.Fare) return [];
    return list
      .map(function (id) {
        return window.Fare.carById(id);
      })
      .filter(Boolean);
  }

  /* ---- Reveal + image fade ---------------------------------------------- */
  var revealObserver = null;

  function reveal(scope) {
    var nodes = (scope || document).querySelectorAll("[data-reveal]:not(.is-in)");
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window) || reduceMotion()) {
      nodes.forEach(function (node) {
        node.classList.add("is-in");
      });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-in");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
      );
    }
    nodes.forEach(function (node) {
      revealObserver.observe(node);
    });
  }

  function fadeImages(scope) {
    var nodes = (scope || document).querySelectorAll("img[data-fade]:not(.is-loaded)");
    nodes.forEach(function (img) {
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("is-loaded");
        return;
      }
      img.addEventListener(
        "load",
        function () {
          img.classList.add("is-loaded");
        },
        { once: true }
      );
      img.addEventListener(
        "error",
        function () {
          img.classList.add("is-loaded");
        },
        { once: true }
      );
    });
  }

  function hydrateConfig() {
    document.querySelectorAll("[data-brand]").forEach(function (el) {
      el.textContent = C.brandName || el.textContent;
    });
    document.querySelectorAll("[data-tagline]").forEach(function (el) {
      el.textContent = C.tagline || el.textContent;
    });
    document.querySelectorAll("[data-phone-text]").forEach(function (el) {
      el.textContent = C.phoneDisplay || el.textContent;
    });
    document.querySelectorAll("[data-email-text]").forEach(function (el) {
      el.textContent = C.email || el.textContent;
    });
    document.querySelectorAll("[data-tel]").forEach(function (el) {
      if (el.tagName === "A") el.setAttribute("href", "tel:" + String(C.phoneDisplay || "").replace(/[^+\d]/g, ""));
    });
    document.querySelectorAll("[data-mail]").forEach(function (el) {
      if (el.tagName === "A") el.setAttribute("href", "mailto:" + (C.email || ""));
    });
    document.querySelectorAll("[data-addr]").forEach(function (el) {
      el.textContent = C.address || el.textContent;
    });
    document.querySelectorAll("[data-hours]").forEach(function (el) {
      el.textContent = C.hours || el.textContent;
    });
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
    document.querySelectorAll("[data-wa]").forEach(function (el) {
      var message = el.getAttribute("data-wa-msg") || C.whatsappGreeting || "Hi";
      el.setAttribute("href", waLink(message));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    });
  }

  /* ---- Chrome ----------------------------------------------------------- */
  function initChrome() {
    document.documentElement.classList.add("js");
    hydrateConfig();
    applyTheme(currentTheme(), false);
    fadeImages();

    /* Desk status — the business runs on Dhaka time, 7am to 1am. */
    (function deskStatus() {
      var hour;
      try {
        hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", hour12: false }).format(new Date()));
      } catch (err) {
        hour = new Date().getHours();
      }
      var open = hour >= 7 || hour < 1;
      document.querySelectorAll("[data-desk-status]").forEach(function (el) {
        el.textContent = open ? "Desk open now" : "Desk opens at 7 AM";
      });
      document.querySelectorAll("[data-desk-dot]").forEach(function (el) {
        el.classList.toggle("is-closed", !open);
      });
    })();

    var systemQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    if (systemQuery) {
      var handleSystem = function (event) {
        if (!savedTheme()) applyTheme(event.matches ? "dark" : "light", false);
      };
      if (systemQuery.addEventListener) systemQuery.addEventListener("change", handleSystem);
      else if (systemQuery.addListener) systemQuery.addListener(handleSystem);
    }

    /* Header shadow */
    var header = document.querySelector(".site-header");
    if (header) {
      var ticking = false;
      var onScroll = function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(function () {
          header.classList.toggle("is-stuck", window.scrollY > 8);
          ticking = false;
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    /* Accordions (single open per group) */
    document.addEventListener("click", function (event) {
      var button = event.target.closest("[data-acc-btn]");
      if (!button) return;
      var item = button.closest("[data-acc]");
      var group = item ? item.parentElement : null;
      var isOpen = item.classList.contains("is-open");
      if (group) {
        group.querySelectorAll("[data-acc].is-open").forEach(function (other) {
          if (other !== item) {
            other.classList.remove("is-open");
            var otherBtn = other.querySelector("[data-acc-btn]");
            var otherPanel = other.querySelector(".acc-panel");
            if (otherBtn) otherBtn.setAttribute("aria-expanded", "false");
            if (otherPanel) otherPanel.setAttribute("aria-hidden", "true");
          }
        });
      }
      item.classList.toggle("is-open", !isOpen);
      button.setAttribute("aria-expanded", isOpen ? "false" : "true");
      var panel = document.getElementById(button.getAttribute("aria-controls"));
      if (panel) panel.setAttribute("aria-hidden", isOpen ? "true" : "false");
    });

    /* Overlay close buttons + drawer links */
    document.addEventListener("click", function (event) {
      var closer = event.target.closest("[data-overlay-close]");
      if (closer) {
        var overlay = closer.closest(".drawer, [data-overlay]");
        if (overlay) closeOverlay(overlay);
        return;
      }
      var link = event.target.closest("#nav-drawer a[href]");
      if (link) closeOverlay(document.getElementById("nav-drawer"), false);
    });

    document.addEventListener("keydown", function (event) {
      var overlay = topOverlay();
      if (!overlay) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlay(overlay);
        return;
      }
      if (event.key !== "Tab") return;
      var nodes = focusableIn(overlay);
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    /* Back to top */
    document.querySelectorAll("[data-to-top]").forEach(function (button) {
      button.addEventListener("click", function (event) {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion() ? "auto" : "smooth" });
      });
    });

    /* Image fallback safety net */
    document.addEventListener(
      "error",
      function (event) {
        var img = event.target;
        if (!img || img.tagName !== "IMG" || img.dataset.fallbackDone) return;
        img.dataset.fallbackDone = "1";
        img.src = "/assets/img/fallback-car.svg";
      },
      true
    );

    /* First-visit tooltip on the WhatsApp bubble */
    var bubble = document.querySelector(".wa-bubble");
    if (bubble) {
      var seen = false;
      try {
        seen = localStorage.getItem(KEYS.tip) === "1";
      } catch (err) {}
      if (!seen && !reduceMotion()) {
        window.setTimeout(function () {
          bubble.classList.add("show-tip");
          try {
            localStorage.setItem(KEYS.tip, "1");
          } catch (err) {}
          window.setTimeout(function () {
            bubble.classList.remove("show-tip");
          }, 6000);
        }, 4000);
      }
    }

    reveal();
  }

  /* ---- Global click wiring ---------------------------------------------- */
  document.addEventListener("click", function (event) {
    var themeButton = event.target.closest("[data-theme-toggle]");
    if (themeButton) {
      event.preventDefault();
      toggleTheme();
      return;
    }
    var navOpen = event.target.closest("[data-open-nav]");
    if (navOpen) {
      event.preventDefault();
      openOverlay(document.getElementById("nav-drawer"), navOpen);
    }
  });

  window.Store = {
    config: C,
    esc: esc,
    money: money,
    text: text,
    pad: pad,
    read: read,
    write: write,
    remove: remove,
    todayISO: todayISO,
    addDaysISO: addDaysISO,
    isoDate: isoDate,
    fmtDate: fmtDate,
    fmtTime: fmtTime,
    nowStamp: nowStamp,
    makeRef: makeRef,
    waLink: waLink,
    theme: {
      current: currentTheme,
      saved: savedTheme,
      apply: applyTheme,
      toggle: toggleTheme
    },
    toast: toast,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    getDraft: getDraft,
    setDraft: setDraft,
    clearDraft: clearDraft,
    getCustomer: getCustomer,
    saveCustomer: saveCustomer,
    clearCustomer: clearCustomer,
    getContacts: getContacts,
    saveContact: saveContact,
    removeContact: removeContact,
    getHistory: getHistory,
    addHistory: addHistory,
    addRecent: addRecent,
    getRecentCars: getRecentCars,
    hydrateConfig: hydrateConfig,
    reveal: reveal,
    fadeImages: fadeImages
  };

  document.addEventListener("DOMContentLoaded", initChrome);
})();

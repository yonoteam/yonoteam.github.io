// Folding sections, the About language switch, and the Research tabs/views.
(function () {
  "use strict";

  // Folded sections: the body stays `hidden` (not searchable) until unfolded.
  document.querySelectorAll(".fold-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var body = document.getElementById(btn.getAttribute("aria-controls"));
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!open));
      body.hidden = open;
    });
  });

  // A link to an anchor inside folded content (e.g. /teaching/#itv-2026) unfolds it.
  function unfoldTo(el) {
    for (var n = el; n; n = n.parentElement) {
      if (n.hidden && n.id) {
        n.hidden = false;
        var b = document.querySelector('[aria-controls="' + n.id + '"]');
        if (b) b.setAttribute("aria-expanded", "true");
      }
    }
    var inner = el.querySelector(".fold-toggle[aria-expanded=false]");
    if (inner && el.tagName === "TR") inner.click();
  }
  function scrollToHash() {
    if (!location.hash) return;
    var target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    unfoldTo(target);
    target.scrollIntoView();
  }

  // About: English / Español.
  var langButtons = document.querySelectorAll(".lang-switch button");
  langButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var lang = btn.dataset.lang;
      langButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      document.querySelectorAll("[data-lang-panel]").forEach(function (p) {
        p.hidden = p.dataset.langPanel !== lang;
      });
    });
  });

  // Research: tabs (Publications / Events) and views (By topic / Chronological).
  var research = document.querySelector(".research");
  if (!research) { scrollToHash(); return; }
  var tabs = research.querySelectorAll('[role="tab"]');
  var viewButtons = research.querySelectorAll(".view-switch button");

  function showTab(name) {
    tabs.forEach(function (t) {
      var on = t.id === "tab-" + name;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
  }
  function showView(name) {
    viewButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === name)); });
    research.querySelectorAll("[data-view-panel]").forEach(function (p) {
      p.hidden = p.dataset.viewPanel !== name;
    });
  }
  function current(attr, sel) {
    var el = research.querySelector(sel);
    return el ? el.getAttribute(attr) : null;
  }
  function saveState() {
    var tab = (current("id", '[role="tab"][aria-selected="true"]') || "tab-publications").slice(4);
    var view = current("data-view", '.view-switch [aria-pressed="true"]') || "topic";
    var q = new URLSearchParams();
    if (tab !== "publications") q.set("tab", tab);
    if (view !== "topic") q.set("view", view);
    var qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { showTab(t.id.slice(4)); saveState(); });
    t.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); next.click();
    });
  });
  viewButtons.forEach(function (b) {
    b.addEventListener("click", function () { showView(b.dataset.view); saveState(); });
  });

  // Initial state from the URL: ?tab=events&view=chrono, or a #topic-… / #events-… anchor.
  var params = new URLSearchParams(location.search);
  var tabNames = Array.prototype.map.call(tabs, function (t) { return t.id.slice(4); });
  var tab = tabNames.indexOf(params.get("tab")) >= 0 ? params.get("tab") : "publications";
  var view = params.get("view") === "chrono" ? "chrono" : "topic";
  if (location.hash.indexOf("#events-") === 0) { tab = "events"; view = "topic"; }
  if (location.hash.indexOf("#artefacts-") === 0) { tab = "artefacts"; view = "topic"; }
  if (location.hash.indexOf("#topic-") === 0) { tab = "publications"; view = "topic"; }
  showTab(tab);
  showView(view);
  scrollToHash();
})();

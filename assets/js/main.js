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

// Research carousel: rotates every 5 s and loops endlessly in both directions. The slides
// are copied once before and once after the real set; when a scroll ends inside a copy, the
// track jumps (without animation) by one set to the identical position in the real set.
// Pauses on hover/focus, when the tab is hidden, or when the visitor presses pause;
// no auto-rotation with "reduce motion".
(function () {
  "use strict";
  var c = document.querySelector(".carousel");
  if (!c) return;
  var track = c.querySelector(".carousel-track");
  var pauseBtn = c.querySelector(".carousel-pause");
  var real = Array.prototype.slice.call(track.querySelectorAll(".carousel-slide"));
  if (!real.length) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var userPaused = reduce, hovering = false;

  function makeCopy(slide) {
    var copy = slide.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("inert", "");
    copy.classList.add("carousel-copy");
    return copy;
  }
  real.forEach(function (s) { track.appendChild(makeCopy(s)); });
  for (var i = real.length - 1; i >= 0; i--) track.insertBefore(makeCopy(real[i]), track.firstChild);

  function setWidth() { return track.children[2 * real.length].offsetLeft - track.children[real.length].offsetLeft; }
  function step() { return track.children[1].offsetLeft - track.children[0].offsetLeft; }
  function jump(left) {           // instant move, no smooth animation
    track.style.scrollBehavior = "auto";
    track.scrollLeft = left;
    track.style.scrollBehavior = "";
  }
  function recentre() {
    var w = setWidth(), x = track.scrollLeft, startReal = track.children[real.length].offsetLeft - track.children[0].offsetLeft;
    if (x >= startReal + w - 2) jump(x - w);
    else if (x < startReal - 2) jump(x + w);
  }
  var settle = null;
  track.addEventListener("scroll", function () {   // fallback for browsers without "scrollend"
    clearTimeout(settle); settle = setTimeout(recentre, 150);
  }, { passive: true });
  track.addEventListener("scrollend", recentre);

  function go(dir) { track.scrollBy({ left: dir * step() }); }
  function tick() { if (!userPaused && !hovering && !document.hidden) go(1); }
  function setPaused(p) {
    userPaused = p;
    pauseBtn.setAttribute("aria-pressed", String(p));
    pauseBtn.setAttribute("aria-label", p ? "Play the carousel" : "Pause the carousel");
    pauseBtn.textContent = p ? "▶" : "❚❚";
  }
  c.querySelector(".carousel-next").addEventListener("click", function () { go(1); });
  c.querySelector(".carousel-prev").addEventListener("click", function () { go(-1); });
  pauseBtn.addEventListener("click", function () { setPaused(!userPaused); });
  c.addEventListener("mouseenter", function () { hovering = true; });
  c.addEventListener("mouseleave", function () { hovering = false; });
  c.addEventListener("focusin", function () { hovering = true; });
  c.addEventListener("focusout", function () { hovering = false; });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
  });
  function start() { jump(track.children[real.length].offsetLeft - track.children[0].offsetLeft); }
  if (document.readyState === "complete") start(); else window.addEventListener("load", start);
  setPaused(userPaused);
  setInterval(tick, 5000);
})();

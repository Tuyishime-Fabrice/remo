/* REMO — shared site script (vanilla, no dependencies)
   Everything here is progressive enhancement: the pages remain
   readable and navigable without it. */
(function () {
  "use strict";

  var root = document.documentElement;
  window.__remoReady = true; /* tells the inline <head> guard that reveals are handled */
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = motionQuery.matches;
  var hasIO = "IntersectionObserver" in window;
  var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* ---------------------------------------------------------
     Image fallbacks: hide broken remote images and give their
     frame a quiet brand surface instead of a broken-image icon.
     --------------------------------------------------------- */
  function markFailed(img) {
    if (img.classList.contains("img-failed")) return;
    img.classList.add("img-failed");
    var logoItem = img.closest(".logo-wall li");
    if (logoItem) { logoItem.classList.add("logo-fail"); return; }
    /* Small brand marks (header, footer tile, captions) are simply hidden */
    if (img.closest(".brand, figcaption")) return;
    var tile = img.closest(".logo-tile");
    if (tile) { tile.classList.add("media-failed"); return; }
    var frame = img.closest("figure, .hero-media, .project-feature");
    if (frame) frame.classList.add("media-failed");
  }
  forEach(document.images, function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) markFailed(img);
    img.addEventListener("error", function () { markFailed(img); });
  });

  /* ---------------------------------------------------------
     Header: hairline + shadow once the page has scrolled.
     A sentinel + IntersectionObserver avoids scroll listeners.
     --------------------------------------------------------- */
  var header = document.querySelector(".site-header");
  if (header) {
    if (hasIO) {
      var sentinel = document.createElement("div");
      sentinel.setAttribute("aria-hidden", "true");
      sentinel.style.cssText = "position:absolute;top:0;left:0;width:1px;height:24px;pointer-events:none";
      document.body.prepend(sentinel);
      new IntersectionObserver(function (entries) {
        header.classList.toggle("is-scrolled", !entries[0].isIntersecting);
      }).observe(sentinel);
    } else {
      header.classList.add("is-scrolled");
    }
  }

  /* ---------------------------------------------------------
     Mobile menu
     --------------------------------------------------------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("primary-nav");
  var mobileQuery = window.matchMedia("(max-width: 1100px)");
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    root.classList.toggle("menu-open", open && mobileQuery.matches);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    var onBreakpoint = function () { if (!mobileQuery.matches) setMenu(false); };
    if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", onBreakpoint);
    else if (mobileQuery.addListener) mobileQuery.addListener(onBreakpoint);
  }

  /* ---------------------------------------------------------
     Dropdown menus (click / keyboard; hover handled in CSS)
     --------------------------------------------------------- */
  var menus = Array.prototype.slice.call(document.querySelectorAll(".nav-item.has-menu"));
  function closeMenus(except) {
    menus.forEach(function (m) {
      if (m !== except) {
        m.classList.remove("is-open");
        m.querySelector("button").setAttribute("aria-expanded", "false");
      }
    });
  }
  menus.forEach(function (m) {
    var btn = m.querySelector("button");
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !m.classList.contains("is-open");
      closeMenus(m);
      m.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
    });
    /* Close a desktop dropdown when keyboard focus leaves it */
    m.addEventListener("focusout", function (e) {
      if (!mobileQuery.matches && e.relatedTarget && !m.contains(e.relatedTarget)) {
        m.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      }
    });
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-menu")) closeMenus();
    if (nav && nav.classList.contains("is-open") && !e.target.closest("#primary-nav") && !e.target.closest(".menu-toggle")) setMenu(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openItem = document.querySelector(".nav-item.is-open");
    if (openItem) { closeMenus(); openItem.querySelector("button").focus(); }
    else if (nav && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  if (nav) {
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a && (a.getAttribute("href") || "").indexOf("#") !== -1) { setMenu(false); closeMenus(); }
    });
  }

  /* ---------------------------------------------------------
     Scroll reveals (IntersectionObserver, once per element)
     --------------------------------------------------------- */
  var revealEls = document.querySelectorAll("[data-reveal]");
  /* Gentle stagger for siblings inside a [data-reveal-group] */
  forEach(document.querySelectorAll("[data-reveal-group]"), function (group) {
    var step = parseFloat(group.getAttribute("data-reveal-group")) || 0.08;
    forEach(group.querySelectorAll("[data-reveal]"), function (el, i) {
      el.style.setProperty("--reveal-delay", Math.min(i * step, 0.48) + "s");
    });
  });
  function showAll() { forEach(revealEls, function (el) { el.classList.add("is-in"); }); }
  if (reduceMotion || !hasIO) {
    showAll();
  } else if (revealEls.length) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); revealIO.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    forEach(revealEls, function (el) { revealIO.observe(el); });
    /* Anything already above the fold when arriving via an anchor */
    window.addEventListener("load", function () {
      forEach(revealEls, function (el) { if (el.getBoundingClientRect().bottom < 0) el.classList.add("is-in"); });
    });
  }

  /* ---------------------------------------------------------
     Hero slideshow (home)
     - one timer at most, cleared before every restart
     - pauses when the tab is hidden or the hero is off-screen
     - visible pause/play control (WCAG 2.2.2)
     - no auto-advance with reduced motion
     --------------------------------------------------------- */
  var slideWrap = document.querySelector("[data-hero-slides]");
  var slides = slideWrap ? slideWrap.querySelectorAll("img") : [];
  var control = document.querySelector("[data-slide-control]");
  if (slides.length > 1 && control && !reduceMotion) {
    var DURATION = 7000;
    var index = 0, timer = null, userPaused = false, inView = true;
    var bars = control.querySelectorAll(".slide-progress span");
    var toggleBtn = control.querySelector("button");
    control.hidden = false;
    control.style.setProperty("--slide-ms", DURATION + "ms");

    var paint = function () {
      forEach(slides, function (s, i) { s.classList.toggle("is-active", i === index); });
      forEach(bars, function (b, i) {
        b.classList.remove("is-active");
        b.classList.toggle("is-done", i < index);
      });
      var active = bars[index];
      if (active) { void active.offsetWidth; active.classList.add("is-active"); }
    };
    var stop = function () { if (timer) { clearTimeout(timer); timer = null; } };
    var schedule = function () {
      stop();
      if (userPaused || document.hidden || !inView) { control.classList.add("is-paused"); return; }
      control.classList.remove("is-paused");
      timer = setTimeout(function () {
        index = (index + 1) % slides.length;
        /* Load the next image before it is needed */
        var upcoming = slides[(index + 1) % slides.length];
        if (upcoming && upcoming.loading === "lazy") upcoming.loading = "eager";
        paint();
        schedule();
      }, DURATION);
    };
    toggleBtn.addEventListener("click", function () {
      userPaused = !userPaused;
      toggleBtn.setAttribute("aria-pressed", String(userPaused));
      toggleBtn.setAttribute("aria-label", userPaused ? "Play background slideshow" : "Pause background slideshow");
      toggleBtn.querySelector("use").setAttribute("href", userPaused ? "#i-play" : "#i-pause");
      if (userPaused) { stop(); control.classList.add("is-paused"); }
      else { paint(); schedule(); }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { stop(); control.classList.add("is-paused"); }
      else if (!userPaused && inView) { paint(); schedule(); }
    });
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        var visible = entries[0].isIntersecting;
        if (visible === inView) return;
        inView = visible;
        if (!inView) { stop(); control.classList.add("is-paused"); }
        else if (!userPaused && !document.hidden) { paint(); schedule(); }
      }, { threshold: 0.2 }).observe(slideWrap);
    }
    paint();
    schedule();
  }

  /* ---------------------------------------------------------
     In-page "jump" navigation: highlight the section in view
     --------------------------------------------------------- */
  forEach(document.querySelectorAll("[data-spy]"), function (spyNav) {
    var links = spyNav.querySelectorAll('a[href^="#"]');
    if (!links.length || !hasIO) return;
    var byId = {};
    forEach(links, function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var setActive = function (id) {
      forEach(links, function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      var a = byId[id];
      if (!a && spyNav.scrollLeft > 0) spyNav.scrollTo({ left: 0 });
      if (a) {
        a.classList.add("is-active");
        a.setAttribute("aria-current", "true");
        /* keep the active tab visible in a horizontally scrolling bar */
        var bar = spyNav;
        if (bar.scrollWidth > bar.clientWidth) {
          var left = a.offsetLeft - 24;
          if (left < bar.scrollLeft || a.offsetLeft + a.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: left, behavior: reduceMotion ? "auto" : "smooth" });
        }
      }
    };
    var sections = Object.keys(byId).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    /* On every boundary crossing, pick the last section whose top has
       passed 40% of the viewport (none when above the first one). */
    var update = function () {
      var line = window.innerHeight * 0.4, current = null;
      sections.forEach(function (sec) { if (sec.getBoundingClientRect().top <= line) current = sec.id; });
      setActive(current);
    };
    var spyIO = new IntersectionObserver(update, { rootMargin: "-40% 0px -59% 0px" });
    sections.forEach(function (sec) { spyIO.observe(sec); });
    update();
  });

  /* ---------------------------------------------------------
     Article table of contents: highlight the section in view
     --------------------------------------------------------- */
  var tocLinks = document.querySelectorAll(".toc a");
  if (tocLinks.length && hasIO) {
    var map = {};
    forEach(tocLinks, function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var heads = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    var updateToc = function () {
      var line = window.innerHeight * 0.3, current = heads.length ? heads[0].id : null;
      heads.forEach(function (h) { if (h.getBoundingClientRect().top <= line) current = h.id; });
      forEach(tocLinks, function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
      var a = map[current];
      if (a) { a.classList.add("is-active"); a.setAttribute("aria-current", "location"); }
    };
    var tocIO = new IntersectionObserver(updateToc, { rootMargin: "-30% 0px -69% 0px" });
    heads.forEach(function (h) { tocIO.observe(h); });
    updateToc();
  }

  /* ---------------------------------------------------------
     Clipboard helper with an honest result
     --------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* Copy-link button (article) */
  forEach(document.querySelectorAll("[data-copy-link]"), function (btn) {
    var status = document.getElementById(btn.getAttribute("aria-describedby") || "");
    btn.addEventListener("click", function () {
      var url = btn.getAttribute("data-copy-link");
      copyText(url).then(function (ok) {
        btn.textContent = ok ? "Link copied" : "Copy link";
        if (status) status.textContent = ok ? "Link copied to your clipboard." : "Copying was blocked by your browser. The link is: " + url;
        if (ok) setTimeout(function () { btn.textContent = "Copy link"; if (status) status.textContent = ""; }, 2500);
      });
    });
  });

  /* ---------------------------------------------------------
     Consultation form
     With JavaScript, the form posts to the URL in data-endpoint.
     The thank-you message appears only after the endpoint confirms
     receipt. If there is no endpoint, or sending fails, the visitor
     is given the email address and phone number instead. Without
     JavaScript, the form's mailto action is the fallback.
     --------------------------------------------------------- */
  forEach(document.querySelectorAll("[data-consult]"), function (wrap) {
    var form = wrap.querySelector("form");
    var ok = wrap.querySelector(".form-result--ok");
    var fail = wrap.querySelector(".form-result--fail");
    var status = wrap.querySelector(".form-status");
    var submit = form.querySelector("[type=submit]");
    var copyStatus = wrap.querySelector(".copy-status");
    var endpoint = (form.getAttribute("data-endpoint") || "").trim();
    var MAX_BYTES = 5 * 1024 * 1024;
    form.noValidate = true;

    /* Preselect the service from ?service=... */
    var wanted = new URLSearchParams(window.location.search).get("service");
    var select = form.elements.service;
    if (wanted && select && select.querySelector('option[value="' + wanted.replace(/[^a-z-]/g, "") + '"]')) select.value = wanted;

    var today = function () { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
    var rules = {
      name: function (el) { return el.value.trim().length >= 2 ? "" : "Enter your full name."; },
      email: function (el) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()) ? "" : "Enter a valid email address, for example name@organisation.org."; },
      service: function (el) { return el.value ? "" : "Choose a service, or select Not sure yet."; },
      message: function (el) { return el.value.trim().length >= 10 ? "" : "Describe the assignment in at least 10 characters."; },
      deadline: function (el) { return !el.value || el.value >= today() ? "" : "The deadline is in the past. Check the date or leave it empty."; },
      tor: function (el) {
        var f = el.files && el.files[0];
        if (!f) return "";
        if (!/\.(pdf|docx)$/i.test(f.name)) return "Attach a PDF or Word (.docx) file.";
        return f.size <= MAX_BYTES ? "" : "The file is larger than 5 MB. Email it to us instead.";
      }
    };
    function check(name) {
      var el = form.elements[name];
      if (!el) return true;
      var msg = rules[name](el);
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      var err = document.getElementById(el.id + "-error");
      if (err) err.textContent = msg;
      return !msg;
    }
    Object.keys(rules).forEach(function (name) {
      var el = form.elements[name];
      if (!el) return;
      el.addEventListener("blur", function () { if (el.value) check(name); });
      el.addEventListener("change", function () { if (el.value || el.getAttribute("aria-invalid") === "true") check(name); });
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") check(name); });
    });

    function answers() {
      var v = function (n) { return form.elements[n] ? form.elements[n].value.trim() : ""; };
      var f = form.elements.tor && form.elements.tor.files[0];
      return [
        "Name: " + v("name"),
        "Email: " + v("email"),
        "Organisation: " + (v("organisation") || "Not given"),
        "Service: " + (select ? select.options[select.selectedIndex].text : ""),
        "Deadline: " + (v("deadline") || "Not given"),
        "Terms of reference: " + (f ? f.name + " (attach it to your email)" : "Not attached"),
        "",
        v("message")
      ].join("\n");
    }
    function showFail() {
      fail.hidden = false;
      fail.focus();
    }
    function setBusy(busy) {
      form.setAttribute("aria-busy", busy ? "true" : "false");
      submit.disabled = busy;
      submit.firstChild.nodeValue = busy ? "Sending\u2026 " : "Send request ";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      fail.hidden = true;
      var bad = Object.keys(rules).filter(function (name) { return !check(name); });
      if (bad.length) {
        status.textContent = bad.length === 1 ? "1 field needs your attention." : bad.length + " fields need your attention.";
        form.elements[bad[0]].focus();
        return;
      }
      status.textContent = "";
      if (!endpoint || !window.fetch) { showFail(); return; }
      setBusy(true);
      var ctrl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 20000);
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, signal: ctrl ? ctrl.signal : undefined })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          form.hidden = true;
          ok.hidden = false;
          ok.focus();
        })
        .catch(showFail)
        .then(function () { clearTimeout(timer); setBusy(false); });
    });

    var copyBtn = wrap.querySelector("[data-copy-message]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      copyText(answers()).then(function (done) {
        copyStatus.textContent = done ? "Copied. Paste your answers into an email to us." : "Copying was blocked by your browser. Please write to us directly.";
      });
    });
    var again = wrap.querySelector("[data-reset]");
    if (again) again.addEventListener("click", function () {
      form.reset();
      forEach(form.querySelectorAll("[aria-invalid]"), function (el) { el.removeAttribute("aria-invalid"); });
      forEach(form.querySelectorAll(".field-error"), function (el) { el.textContent = ""; });
      ok.hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  });

  /* Footer year */
  forEach(document.querySelectorAll("[data-year]"), function (y) { y.textContent = new Date().getFullYear(); });
})();

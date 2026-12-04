/* REMO — shared site script (no dependencies) */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header shadow on scroll */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 20); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("primary-nav");
  function setMenu(open) {
    if (!toggle) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
  }

  /* Dropdown menus */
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
  });
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".has-menu")) closeMenus();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openItem = document.querySelector(".nav-item.is-open");
    closeMenus();
    if (openItem) openItem.querySelector("button").focus();
    else if (nav && nav.classList.contains("is-open")) { setMenu(false); toggle.focus(); }
  });
  if (nav) {
    nav.addEventListener("click", function (e) {
      var a = e.target.closest("a");
      if (a && a.getAttribute("href").indexOf("#") !== -1) { setMenu(false); closeMenus(); }
    });
  }

  /* Hero slideshow (home) */
  var slides = document.querySelectorAll("[data-hero-slides] img");
  if (slides.length > 1 && !reduceMotion) {
    var i = 0, timer;
    var next = function () {
      slides[i].classList.remove("is-active");
      i = (i + 1) % slides.length;
      slides[i].classList.add("is-active");
    };
    var start = function () { timer = setInterval(next, 7000); };
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearInterval(timer); else start();
    });
    start();
  }

  /* Partner logos: show the organisation name if a logo file cannot load */
  document.querySelectorAll(".logo-wall img").forEach(function (img) {
    var fail = function () { img.closest("li").classList.add("logo-fail"); };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fail();
    img.addEventListener("error", fail);
  });

  /* Consultation forms (front-end demonstration) */
  document.querySelectorAll("[data-consult]").forEach(function (wrap) {
    var form = wrap.querySelector("form");
    var success = wrap.querySelector(".form-success");
    var successText = wrap.querySelector("[data-success-text]");
    var rules = {
      name:    { test: function (v) { return v.trim().length >= 2; }, msg: "Enter your full name." },
      email:   { test: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, msg: "Enter a valid email address, for example name@organisation.org." },
      service: { test: function (v) { return v !== ""; }, msg: "Choose the service you are interested in." },
      message: { test: function (v) { return v.trim().length >= 10; }, msg: "Describe your assignment in at least 10 characters." }
    };
    function check(name) {
      var input = form.elements[name];
      if (!input) return true;
      var ok = rules[name].test(input.value);
      input.setAttribute("aria-invalid", ok ? "false" : "true");
      var err = document.getElementById(input.getAttribute("aria-describedby"));
      if (err) err.textContent = ok ? "" : rules[name].msg;
      return ok;
    }
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      if (!input) return;
      input.addEventListener("blur", function () { if (input.value) check(name); });
      input.addEventListener("input", function () { if (input.getAttribute("aria-invalid") === "true") check(name); });
      input.addEventListener("change", function () { if (input.getAttribute("aria-invalid") === "true") check(name); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (name) { if (!check(name) && !firstBad) firstBad = name; });
      if (firstBad) { form.elements[firstBad].focus(); return; }
      var first = form.elements.name.value.trim().split(" ")[0];
      successText.textContent = "Thank you, " + first + ". Our team will be in touch shortly to discuss your assignment.";
      form.hidden = true;
      success.classList.add("is-visible");
      success.focus();
    });
    wrap.querySelector("[data-reset]").addEventListener("click", function () {
      form.reset();
      Object.keys(rules).forEach(function (name) {
        if (form.elements[name]) form.elements[name].removeAttribute("aria-invalid");
      });
      success.classList.remove("is-visible");
      form.hidden = false;
      form.elements.name.focus();
    });
  });

  /* Article table of contents: highlight the section in view */
  var tocLinks = document.querySelectorAll(".toc a");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var map = {};
    tocLinks.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.remove("is-active"); a.removeAttribute("aria-current"); });
          var a = map[en.target.id];
          if (a) { a.classList.add("is-active"); a.setAttribute("aria-current", "location"); }
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* Copy link button (article) */
  document.querySelectorAll("[data-copy-link]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var url = btn.getAttribute("data-copy-link");
      var done = function () { btn.textContent = "Link copied"; setTimeout(function () { btn.textContent = "Copy link"; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, done); else done();
    });
  });

  /* Footer year */
  document.querySelectorAll("[data-year]").forEach(function (y) { y.textContent = new Date().getFullYear(); });
})();

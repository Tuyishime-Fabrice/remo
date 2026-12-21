/* Research Moguls (REMO) site script, with no dependencies.
   Everything here is progressive enhancement: without it every page is
   readable and every tile is a working link. Without it the contact form
   asks visitors to email instead. All motion is in the last section, "Motion". */

/* ---------------------------------------------------------
   FORM_ENDPOINT: where the contact form sends requests.
   Paste the URL from your form service here, for example
   "https://formspree.io/f/abcdwxyz". The form posts its fields and
   the attached terms of reference as multipart/form-data and asks for
   JSON back. While this is empty, sending shows the email address and
   phone number instead, and the visitor's answers stay in the form.
   --------------------------------------------------------- */
var FORM_ENDPOINT = "";

(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canMorph = !!document.startViewTransition;
  var forEach = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  if (!canMorph) root.classList.add("no-vt");

  /* Run a DOM change inside a View Transition when the browser has them
     and the visitor has not asked for reduced motion; otherwise at once. */
  function transition(update) {
    if (reduceMotion || !canMorph) { update(); return Promise.resolve(); }
    return document.startViewTransition(update).finished.catch(function () {});
  }
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };

  /* ---------------------------------------------------------
     Image fallbacks: a logo that fails shows the organisation's
     name; a photo that fails leaves a plain panel, no broken icon.
     --------------------------------------------------------- */
  function markFailed(img) {
    if (img.classList.contains("img-failed")) return;
    img.classList.add("img-failed");
    var logo = img.closest(".logo-box, .dlg-logo");
    if (logo) { logo.classList.add("logo-fail"); return; }
    if (img.closest(".brand")) return;
    var frame = img.closest("figure, .portrait, .pf-portrait");
    if (frame) frame.classList.add("media-failed");
  }
  forEach(document.images, function (img) {
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) markFailed(img);
    img.addEventListener("error", function () { markFailed(img); });
  });

  /* ---------------------------------------------------------
     Mobile menu: a full-screen dialog (its motion is in styles.css)
     --------------------------------------------------------- */
  var menu = document.getElementById("site-menu");
  var menuBtn = $(".menu-btn");
  if (menu && menuBtn && menu.showModal) {
    var closeMenu = function () {
      if (!menu.open) return;
      if (reduceMotion) { menu.close(); return; }
      menu.classList.add("is-closing");
      setTimeout(function () { menu.classList.remove("is-closing"); menu.close(); }, 200);
    };
    menuBtn.addEventListener("click", function () { menu.showModal(); });
    menu.addEventListener("cancel", function (e) { e.preventDefault(); closeMenu(); });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) closeMenu();
      var a = e.target.closest("a[href]");
      if (a && a.getAttribute("href").indexOf("#") > -1 && a.pathname === location.pathname) closeMenu();
    });
    menu.addEventListener("close", function () { menuBtn.focus(); });
    window.matchMedia("(min-width: 1081px)").addEventListener("change", function (m) { if (m.matches && menu.open) menu.close(); });
  }

  /* ---------------------------------------------------------
     Old service anchors (/services#market-research) now have
     their own pages (/services/market-research)
     --------------------------------------------------------- */
  if (/^\/services(\.html)?$/.test(location.pathname)) {
    var practice = location.hash.slice(1);
    if (/^(monitoring-evaluation|market-research|project-planning-management|consultancy-advisory)$/.test(practice)) {
      location.replace("/services/" + practice);
    } else if (practice === "baselines") {
      location.replace("/services/monitoring-evaluation#baselines");
    }
  }

  /* ---------------------------------------------------------
     Filters (Projects, Clients and partners): buttons that
     filter the list in place. On Projects, phones get one
     Filter button that opens the same buttons in a bottom sheet.
     --------------------------------------------------------- */
  /* Long lists show the first few rows and a button for the rest.
     Without JavaScript every row stays visible. */
  var moreSync = {};
  forEach(document.querySelectorAll("[data-more-for]"), function (wrap) {
    var sel = wrap.getAttribute("data-more-for");
    var list = $(sel);
    var btn = $("button", wrap);
    if (!list || !btn) return;
    var open = false, filtered = false;
    var sync = function () {
      list.classList.toggle("reg-collapsed", !open && !filtered);
      wrap.hidden = filtered;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = btn.getAttribute(open ? "data-label-less" : "data-label-more");
    };
    btn.addEventListener("click", function () {
      open = !open;
      sync();
      if (!open) btn.scrollIntoView({ block: "nearest" });
    });
    moreSync[sel] = function (isFiltered) { filtered = isFiltered; sync(); };
    sync();
  });

  forEach(document.querySelectorAll("[data-filters]"), function (box) {
    var list = $(box.getAttribute("data-filters"));
    if (!list) return;
    var reg = list.querySelector(".register[id]");
    var more = reg ? moreSync["#" + reg.id] : null;
    var items = Array.prototype.slice.call(list.querySelectorAll(".reg-row, .partner-cat, .case-cell"));
    var status = $(".filter-status", box);
    var countBadge = $(".filter-count", box);
    var state = {};
    var matches = function (it) {
      return Object.keys(state).every(function (k) { return !state[k] || it.getAttribute("data-" + k) === state[k]; });
    };
    var apply = function () {
      var shown = 0, total = 0;
      items.forEach(function (it) {
        var ok = matches(it);
        it.classList.toggle("is-filtered", !ok);
        var n = it.classList.contains("partner-cat") ? it.querySelectorAll(".logo-grid > li").length : 1;
        total += n;
        if (ok) shown += n;
      });
      var noun = list.querySelector(".partner-cat") ? "organisations" : "assignments";
      if (more) more(shown !== total);
      if (status) status.textContent = shown === total ? "" : "Showing " + shown + " of " + total + " " + noun + ".";
      if (countBadge) {
        var active = Object.keys(state).filter(function (k) { return state[k]; }).length;
        countBadge.textContent = active;
        countBadge.hidden = !active;
        var toggle = countBadge.parentNode;
        toggle.setAttribute("aria-label", active ? "Filter, " + active + " active" : "Filter");
      }
    };
    box.hidden = false;
    var choose = function (btn) {
      var group = btn.closest("[data-filter]");
      forEach(group.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      state[group.getAttribute("data-filter")] = btn.getAttribute("data-value");
    };
    // A link such as /projects?service=market-research opens the list already filtered.
    var params = new URLSearchParams(location.search), preset = false;
    forEach(box.querySelectorAll("[data-filter]"), function (group) {
      var v = params.get(group.getAttribute("data-filter"));
      var btn = v && group.querySelector('button[data-value="' + v.replace(/[^a-z0-9-]/g, "") + '"]');
      if (btn) { choose(btn); preset = true; }
    });
    if (preset) apply();
    box.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-value]");
      if (!btn || btn.getAttribute("aria-pressed") === "true") return;
      choose(btn);
      if (preset) { history.replaceState(null, "", location.pathname + location.hash); preset = false; }
      motion.filter(items, matches, apply);
    });

    /* The bottom sheet on phones. On wider screens the same dialog is
       open without being modal and sits in the page as a plain block. */
    var sheet = $(".filter-sheet", box);
    var toggleBtn = $(".filter-toggle", box);
    if (sheet && toggleBtn && sheet.showModal) {
      var phone = window.matchMedia("(max-width: 720px)");
      var isModal = function () { try { return sheet.matches(":modal"); } catch (err) { return false; } };
      var place = function () {
        if (phone.matches) { if (sheet.open && !isModal()) sheet.close(); }
        else { if (isModal()) sheet.close(); if (!sheet.open) sheet.show(); }
      };
      var closeSheet = function () { motion.closeDialog(sheet, function () { toggleBtn.focus(); }); };
      toggleBtn.addEventListener("click", function () {
        if (sheet.open) sheet.close();
        sheet.showModal();
      });
      sheet.addEventListener("click", function (e) {
        if (!isModal()) return;
        if (e.target.closest("[data-close], [data-apply]") || e.target === sheet) closeSheet();
      });
      sheet.addEventListener("cancel", function (e) { if (isModal()) { e.preventDefault(); closeSheet(); } });
      phone.addEventListener("change", place);
      place();
    }
  });

  /* ---------------------------------------------------------
     Data for the two dialogs, fetched once when first needed
     --------------------------------------------------------- */
  var cache = {};
  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch("/assets/data/" + name + ".json", { headers: { Accept: "application/json" } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    }
    return cache[name];
  }
  var initials = function (n) { var w = n.trim().split(/\s+/); return (w[0][0] + w[w.length - 1][0]).toUpperCase(); };
  var has = function (v) { return Array.isArray(v) ? v.length > 0 : !!v; };
  var clearHash = function () { history.replaceState(null, "", location.pathname + location.search); };

  /* Tiles follow the data, so publishing needs no change to the HTML:
     a partner with confirmed: true and at least one assignment becomes a
     link that opens the popup, and a person who has consented to publish
     and has a portrait gets it in place of the monogram. */
  var upgraded = Promise.resolve();
  var plainTiles = document.querySelectorAll("[data-partner-id]");
  if (plainTiles.length && document.getElementById("partner-dialog") && window.fetch) {
    upgraded = load("partners").then(function (d) {
      var live = {}, any = false;
      d.partners.forEach(function (p) { if (p.confirmed && p.assignments && p.assignments.length) live[p.id] = p; });
      forEach(plainTiles, function (span) {
        var p = live[span.getAttribute("data-partner-id")];
        if (!p) return;
        var a = document.createElement("a");
        a.className = "logo-tile is-live";
        a.href = "/partners#partner=" + p.id;
        a.setAttribute("data-partner", p.id);
        a.setAttribute("aria-haspopup", "dialog");
        var n = p.assignments.length, count = n + (n === 1 ? " assignment" : " assignments");
        a.setAttribute("aria-label", p.name + ": " + count + ", see the work together");
        a.innerHTML = span.innerHTML + '<span class="logo-count" aria-hidden="true">' + count + "</span>";
        span.parentNode.replaceChild(a, span);
        any = true;
      });
      if (any) forEach(document.querySelectorAll("[data-live-note]"), function (n) { n.hidden = false; });
    }).catch(function () {});
  }
  var monos = document.querySelectorAll("[data-person] .portrait .mono");
  if (monos.length && window.fetch) {
    load("team").then(function (d) {
      var by = {};
      d.team.forEach(function (p) { if (p.consentToPublish && p.portrait) by[p.id] = p; });
      forEach(monos, function (m) {
        var p = by[m.closest("[data-person]").getAttribute("data-person")];
        if (p) m.outerHTML = '<img src="' + esc(p.portrait) + '" width="400" height="500" alt="" loading="lazy" decoding="async">';
      });
    }).catch(function () {});
  }

  /* A dialog closes the same way from Escape, the close button and the
     backdrop. A click that ends on the backdrop after selecting text
     inside the dialog does not count. */
  function wireClose(dlg, close) {
    var downInside = false;
    dlg.addEventListener("pointerdown", function (e) { downInside = e.target !== dlg; });
    dlg.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) { close(); return; }
      if (e.target === dlg && !downInside) close();
    });
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  }

  /* ---------------------------------------------------------
     Partner popup: "work we did together"
     Only partners with confirmed: true and at least one
     assignment open it; their tiles carry data-partner.
     --------------------------------------------------------- */
  var pd = document.getElementById("partner-dialog");
  if (pd) {
    var pdLogo = $("#pd-logo", pd);
    var pdList = [], pdIndex = 0, pdTile = null, pdData = {};
    var visibleTiles = function () {
      return Array.prototype.filter.call(document.querySelectorAll("[data-partner]"), function (t) { return !t.closest(".is-filtered"); });
    };
    var fillPartner = function (i) {
      pdIndex = i;
      var tile = pdList[i];
      var p = pdData[tile.getAttribute("data-partner")];
      var img = tile.querySelector(".logo-box");
      pdLogo.innerHTML = img ? img.innerHTML : "";
      pdLogo.classList.toggle("logo-fail", !!(img && img.classList.contains("logo-fail")));
      forEach(pdLogo.querySelectorAll("img"), function (im) {
        im.classList.remove("img-failed");
        im.loading = "eager";
        im.addEventListener("error", function () { markFailed(im); });
        if (im.complete && im.naturalWidth === 0) markFailed(im);
      });
      $("#pd-kicker", pd).textContent = p.category || "";
      $("#pd-title", pd).textContent = p.name;
      var facts = [];
      if (p.relationship) facts.push(["Relationship", p.relationship]);
      if (p.years) facts.push(["Years", p.years]);
      if (p.assignments.length) facts.push(["Assignments", String(p.assignments.length)]);
      var html = facts.length ? '<dl class="facts">' + facts.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("") + "</dl>" : "";
      var FIRST = 5, extra = p.assignments.length - FIRST;
      html += '<h3>Work together</h3><ul class="work-list' + (extra > 0 ? ' is-collapsed" id="pd-work' : "") + '">' + p.assignments.map(function (a, n) {
        var meta = [a.service, a.country, a.year].filter(Boolean).map(esc).join(", ");
        return "<li" + (n >= FIRST ? " data-more" : "") + "><div><strong>" + esc(a.title) + "</strong>" + (meta ? '<div class="meta">' + meta + "</div>" : "") + "</div>" +
          (a.caseUrl ? '<a class="link" href="' + esc(a.caseUrl) + '">Case page</a>' : "") + "</li>";
      }).join("") + "</ul>";
      if (extra > 0) {
        html += '<p class="more-wrap more-wrap--left"><button type="button" class="btn btn--line" aria-controls="pd-work" aria-expanded="false">Show all ' + p.assignments.length + " assignments</button></p>";
      }
      if (p.quote && p.quote.text) {
        html += '<blockquote class="dlg-quote"><p>' + esc(p.quote.text) + "</p><footer>" + [p.quote.name, p.quote.title].filter(Boolean).map(esc).join(", ") + "</footer></blockquote>";
      }
      $("#pd-body", pd).innerHTML = html;
      var moreBtn = $("#pd-body .more-wrap button", pd);
      if (moreBtn) moreBtn.addEventListener("click", function () {
        var list = $("#pd-work", pd);
        var open = list.classList.toggle("is-collapsed") === false;
        moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
        moreBtn.textContent = open ? "Show fewer" : "Show all " + p.assignments.length + " assignments";
      });
      $("#pd-body", pd).scrollTop = 0;
      $("#pd-count", pd).textContent = (i + 1) + " of " + pdList.length;
      $(".pager", pd).hidden = pdList.length < 2;
      history.replaceState(null, "", "#partner=" + p.id);
    };
    var openPartner = function (tile) {
      load("partners").then(function (d) {
        d.partners.forEach(function (p) { pdData[p.id] = p; });
        pdList = visibleTiles();
        var i = pdList.indexOf(tile);
        if (i < 0) { pdList = Array.prototype.slice.call(document.querySelectorAll("[data-partner]")); i = pdList.indexOf(tile); }
        pdTile = tile;
        fillPartner(i);
        pd.showModal();
        $("#pd-title", pd).setAttribute("tabindex", "-1");
        $("#pd-title", pd).focus();
      }).catch(function () { location.href = tile.href; });
    };
    var closePartner = function () {
      motion.closeDialog(pd);
      clearHash();
    };
    var step = function (n) {
      if (pdList.length < 2) return;
      transition(function () { fillPartner((pdIndex + n + pdList.length) % pdList.length); });
    };
    document.addEventListener("click", function (e) {
      var tile = e.target.closest("[data-partner]");
      if (!tile || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      openPartner(tile);
    });
    pd.addEventListener("click", function (e) {
      var b = e.target.closest("[data-step]");
      if (b) step(+b.getAttribute("data-step"));
    });
    pd.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    pd.addEventListener("close", function () {
      var t = pdList[pdIndex] || pdTile;
      if (t) t.focus();
    });
    wireClose(pd, closePartner);
  }

  /* ---------------------------------------------------------
     Profile drawer: a short portfolio. Without consent
     (consentToPublish) only the name and role are shown.
     --------------------------------------------------------- */
  var pf = document.getElementById("profile-dialog");
  if (pf) {
    var pfPortrait = $("#pf-portrait", pf);
    var pfTile = null;
    var fillProfile = function (p) {
      var ok = p.consentToPublish;
      pfPortrait.innerHTML = ok && p.portrait ? '<img src="' + esc(p.portrait) + '" width="400" height="500" alt="">' : '<span class="mono" aria-hidden="true">' + initials(p.name) + "</span>";
      var parts = ['<h2 class="pf-name" id="pf-name">' + esc(p.name) + "</h2>",
        '<p class="pf-role">' + esc(p.role) + (ok && p.location ? ", " + esc(p.location) : "") + "</p>"];
      if (ok) {
        if (has(p.bio)) parts.push('<div class="pf-section"><p>' + esc(p.bio) + "</p></div>");
        var tags = [].concat(p.expertise || [], p.methods || [], p.sectors || []).slice(0, 8);
        if (tags.length) parts.push('<div class="pf-section"><h3>Expertise</h3><ul class="tags">' + tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div>");
        var work = (p.selectedAssignments || []).slice(0, 5);
        if (work.length) parts.push('<div class="pf-section"><h3>Selected assignments</h3><ul class="work-list">' + work.map(function (a) {
          var meta = [a.role, a.year].filter(Boolean).map(esc).join(", ");
          return "<li><div><strong>" + esc(a.title) + "</strong>" + (meta ? '<div class="meta">' + meta + "</div>" : "") + "</div>" +
            (a.caseUrl ? '<a class="link" href="' + esc(a.caseUrl) + '">Case page</a>' : "") + "</li>";
        }).join("") + "</ul></div>");
        var edu = [].concat(p.education || []);
        var langs = [].concat(p.languages || []);
        if (edu.length || langs.length) {
          parts.push('<div class="pf-section"><h3>' + (edu.length && langs.length ? "Education and languages" : edu.length ? "Education" : "Languages") + "</h3>" +
            (edu.length ? "<p>" + edu.map(esc).join("<br>") + "</p>" : "") + (langs.length ? "<p>" + langs.map(esc).join(", ") + "</p>" : "") + "</div>");
        }
      }
      var actions = ['<a class="btn btn--forest" href="/team/' + esc(p.id) + '">Full profile</a>'];
      if (ok && p.linkedin) actions.push('<a class="btn btn--line" href="' + esc(p.linkedin) + '" rel="noopener">LinkedIn</a>');
      if (ok && p.cv) actions.push('<a class="btn btn--line" href="' + esc(p.cv) + '">Download CV</a>');
      parts.push('<div class="pf-actions">' + actions.join("") + "</div>");
      $("#pf-body", pf).innerHTML = parts.join("");
      pf.querySelector(".inner").scrollTop = 0;
      history.replaceState(null, "", "#team=" + p.id);
    };
    var openProfile = function (tile) {
      var id = tile.getAttribute("data-person");
      load("team").then(function (d) {
        var p = d.team.filter(function (x) { return x.id === id; })[0];
        if (!p) { location.href = tile.href; return; }
        pfTile = tile;
        var from = tile.querySelector(".portrait");
        from.style.viewTransitionName = "profile-portrait";
        transition(function () {
          from.style.viewTransitionName = "";
          fillProfile(p);
          pfPortrait.style.viewTransitionName = "profile-portrait";
          pf.showModal();
        });
      }).catch(function () { location.href = tile.href; });
    };
    var closeProfile = function () {
      var back = pfTile && pfTile.querySelector(".portrait");
      transition(function () {
        pfPortrait.style.viewTransitionName = "";
        pf.close();
        if (back) back.style.viewTransitionName = "profile-portrait";
      }).then(function () { if (back) back.style.viewTransitionName = ""; });
      clearHash();
    };
    document.addEventListener("click", function (e) {
      var tile = e.target.closest("[data-person]");
      if (!tile || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      openProfile(tile);
    });
    pf.addEventListener("close", function () { if (pfTile) pfTile.focus(); });
    wireClose(pf, closeProfile);
  }

  /* Deep links: /partners#partner=unicef and /team#team=<id> open the dialog.
     Older /about#team=<id> links move to /team when the person is not on the page. */
  var deep = location.hash.match(/^#(partner|team)=([a-z0-9-]+)$/);
  if (deep) {
    upgraded.then(function () {
      var sel = deep[1] === "partner" ? '[data-partner="' + deep[2] + '"]' : '[data-person="' + deep[2] + '"]';
      var target = $(sel);
      if (target) {
        if ("scrollRestoration" in history) history.scrollRestoration = "manual";
        target.scrollIntoView({ block: "center" });
        target.click();
      } else if (deep[1] === "team" && !/^\/team(\.html)?$/.test(location.pathname)) {
        location.replace("/team" + location.hash);
      }
    });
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

  /* ---------------------------------------------------------
     Consultation form
     The form posts to FORM_ENDPOINT (top of this file) with fetch.
     The thank-you panel replaces the form only after the endpoint
     confirms receipt. If there is no endpoint, or sending fails, an
     error under the form gives the email address and phone number,
     and the answers stay in the form. Without JavaScript the form
     is hidden and a note gives the email address.
     --------------------------------------------------------- */
  forEach(document.querySelectorAll("[data-consult]"), function (wrap) {
    var form = wrap.querySelector("form");
    var ok = wrap.querySelector(".form-result--ok");
    var fail = wrap.querySelector(".form-result--fail");
    var status = wrap.querySelector(".form-status");
    var submit = form.querySelector("[type=submit]");
    var copyStatus = wrap.querySelector(".copy-status");
    var endpoint = String(FORM_ENDPOINT || "").trim();
    var chosen = document.getElementById("f-tor-chosen");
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
    /* The chosen file's name and size, under the file field */
    var tor = form.elements.tor;
    var showChosen = function () {
      var f = tor && tor.files && tor.files[0];
      if (!chosen) return;
      chosen.hidden = !f;
      if (!f) { chosen.textContent = ""; return; }
      var kb = f.size / 1024;
      chosen.textContent = "Attached: " + f.name + " (" + (kb < 1000 ? Math.max(1, Math.round(kb)) + " KB" : (kb / 1024).toFixed(1) + " MB") + ")";
    };
    if (tor) tor.addEventListener("change", showChosen);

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
      submit.classList.toggle("is-busy", busy);
      submit.firstChild.nodeValue = busy ? "Sending\u2026 " : "Send request ";
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      fail.hidden = true;
      var bad = Object.keys(rules).filter(function (name) { return !check(name); });
      if (bad.length) {
        status.textContent = bad.length === 1 ? "1 field needs your attention." : bad.length + " fields need your attention.";
        bad.forEach(function (name) { motion.shake(form.elements[name]); });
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
      showChosen();
      forEach(form.querySelectorAll("[aria-invalid]"), function (el) { el.removeAttribute("aria-invalid"); });
      forEach(form.querySelectorAll(".field-error"), function (el) { el.textContent = ""; });
      ok.hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  });

  /* Footer year */
  forEach(document.querySelectorAll("[data-this-year]"), function (y) { y.textContent = new Date().getFullYear(); });

  /* =========================================================
     Motion
     Everything on this site that moves is started here, and the
     matching styles are in the "Motion" section of styles.css.
     Only transform and opacity are animated. With reduced motion
     asked for, nothing here hides content or plays a sequence:
     content is shown as it is, and closing a dialog is immediate.
     ========================================================= */
  var motion = (function () {
    var canObserve = "IntersectionObserver" in window;
    var canAnimate = !!Element.prototype.animate;
    var onceVisible = function (els, threshold, fn) {
      if (!els.length) return;
      if (!canObserve) { forEach(els, fn); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { io.unobserve(en.target); fn(en.target, en); } });
      }, { threshold: threshold });
      forEach(els, function (el) { io.observe(el); });
    };

    /* 1. Header: past 16px of scroll it shrinks a little and gains a soft shadow */
    var header = $(".site-header");
    if (header) {
      var scrolled = null;
      var onScroll = function () {
        var now = window.scrollY > 16;
        if (now !== scrolled) { scrolled = now; header.classList.toggle("is-scrolled", now); }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    /* One underline that slides to the link under the pointer or focus,
       and back to the current page's link when the pointer leaves. */
    var nav = $(".nav");
    if (nav) {
      var ink = document.createElement("span");
      ink.className = "nav-ink";
      ink.setAttribute("aria-hidden", "true");
      nav.appendChild(ink);
      nav.classList.add("has-ink");
      var current = $("a[aria-current]", nav);
      var moveTo = function (a, instant) {
        if (!a || !a.offsetWidth) { ink.style.opacity = "0"; return; }
        if (instant) ink.classList.add("is-instant");
        ink.style.transform = "translate(" + a.offsetLeft + "px," + (a.offsetTop + a.offsetHeight - 4) + "px) scaleX(" + a.offsetWidth + ")";
        ink.style.opacity = "1";
        if (instant) requestAnimationFrame(function () { ink.classList.remove("is-instant"); });
      };
      var rest = function () { moveTo(current, false); };
      nav.addEventListener("mouseover", function (e) { var a = e.target.closest("a"); if (a) moveTo(a, false); });
      nav.addEventListener("focusin", function (e) { var a = e.target.closest("a"); if (a) moveTo(a, false); });
      nav.addEventListener("mouseleave", rest);
      nav.addEventListener("focusout", function (e) { if (!nav.contains(e.relatedTarget)) rest(); });
      var place = function () { moveTo(current, true); };
      window.addEventListener("resize", place, { passive: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
      place();
    }

    /* 2. Home hero: number the headline's lines so they rise one after another,
       then start the sequence (styles.css holds the timings). */
    var hero = $(".hero");
    if (hero) {
      var top = null, line = -1;
      forEach(hero.querySelectorAll("h1 .w"), function (w) {
        var y = w.offsetTop;
        if (y !== top) { line++; top = y; }
        w.style.setProperty("--line", line);
      });
      hero.style.setProperty("--lines", line + 1);
    }
    root.classList.add("hero-go");

    /* 3. Scroll reveal: headings, cards, rows and people fade and rise once,
       at 15% visible. Items arriving together are staggered 60ms apart,
       up to six; the rest come in with the sixth. */
    var reveal = document.querySelectorAll(
      "main .sec-head, main .split-head, .svc-cards > li, .mosaic .case, .case-row > .case, " +
      ".register > .reg-row, .case-grid > .case-cell, .people > li, .steps, .contact-band h2, .logo-grid--home, .partner-cat, .form-card");
    if (!reduceMotion && canObserve) {
      forEach(reveal, function (el) { el.classList.add("reveal"); });
      var revealIo = new IntersectionObserver(function (entries) {
        var batch = new Map();
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var parent = en.target.parentNode;
          var k = batch.get(parent) || 0;
          batch.set(parent, k + 1);
          en.target.style.setProperty("--d", Math.min(k, 6) * 60 + "ms");
          en.target.classList.add("is-in");
          revealIo.unobserve(en.target);
        });
      }, { threshold: 0.15 });
      forEach(reveal, function (el) { revealIo.observe(el); });
    }
    var showAll = function (els) { forEach(els, function (el) { el.style.removeProperty("--d"); el.classList.add("is-in"); }); };

    /* 4. Counts under the hero run up from 0 over 800ms when they come into view */
    var counts = document.querySelectorAll("[data-count]");
    if (!reduceMotion) {
      forEach(counts, function (el) { el.textContent = "0"; });
      onceVisible(counts, 0.5, function (el) {
        var end = +el.getAttribute("data-count"), t0 = null;
        var tick = function (t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / 800);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }

    /* 6. How an assignment runs: draw the line and fill the circles once in view */
    onceVisible(document.querySelectorAll(".steps"), 0.35, function (el) { el.classList.add("is-drawn"); });

    /* 7. Maps: the About map lights its countries in turn; the Contact map's
       Kigali ring pulses only while it is on screen. */
    onceVisible(document.querySelectorAll(".where-map"), 0.3, function (el) { el.classList.add("is-lit"); });
    var pulses = document.querySelectorAll(".map-pulse");
    if (pulses.length && canObserve && !reduceMotion) {
      var pulseIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { en.target.classList.toggle("is-running", en.isIntersecting); });
      });
      forEach(pulses, function (el) { pulseIo.observe(el); });
    }

    /* 8. Filters: rows that leave fade out, then the rows that stay slide to
       their new places from where they were (FLIP) and new rows fade in. */
    var running = null;
    function filter(items, matches, apply) {
      if (running) running();
      if (reduceMotion || !canAnimate) { apply(); return; }
      var first = new Map();
      items.forEach(function (el) { if (el.offsetParent !== null) first.set(el, el.getBoundingClientRect()); });
      showAll(items);
      var leaving = items.filter(function (el) { return first.has(el) && !matches(el); });
      var anims = [], done = false;
      var play = function () {
        if (done) return;
        done = true;
        anims.forEach(function (a) { a.cancel(); });
        anims = [];
        apply();
        var vh = window.innerHeight;
        items.forEach(function (el) {
          if (el.offsetParent === null) return;
          var a = first.get(el), b = el.getBoundingClientRect();
          if (b.top > vh || b.bottom < 0) return;
          if (a) {
            var dx = a.left - b.left, dy = a.top - b.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
            anims.push(el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }],
              { duration: 280, easing: "cubic-bezier(.2,.7,.2,1)" }));
          } else {
            anims.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: 60, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" }));
          }
        });
        running = null;
      };
      running = play;
      if (!leaving.length) { play(); return; }
      anims = leaving.map(function (el) { return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" }); });
      anims[0].onfinish = play;
    }

    /* 9 and 11. Dialogs close with their exit animation, then really close */
    function closeDialog(dlg, done) {
      var end = function () { dlg.classList.remove("is-closing"); if (dlg.open) dlg.close(); if (done) done(); };
      if (!dlg.open) return;
      if (reduceMotion) { end(); return; }
      dlg.classList.add("is-closing");
      setTimeout(end, 220);
    }

    /* 11. An invalid field shakes once */
    function shake(el) {
      if (!el || reduceMotion) return;
      el.classList.remove("shake");
      void el.offsetWidth;
      el.classList.add("shake");
      el.addEventListener("animationend", function off() { el.classList.remove("shake"); el.removeEventListener("animationend", off); });
    }

    return { filter: filter, closeDialog: closeDialog, shake: shake };
  })();
})();

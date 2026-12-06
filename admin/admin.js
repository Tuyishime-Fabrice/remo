/* REMO website admin.
   Loads the content from /api/content, keeps every change on this computer until "Publish",
   then sends it to /api/publish, which saves it to the website's repository. Vercel rebuilds the
   site, and this page shows when the change is live (it watches /assets/data/build.json). */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var slugify = function (s) {
    return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  };
  var rand = function () { return Math.random().toString(36).slice(2, 7); };
  var initials = function (n) {
    var w = String(n || "").split(/\s+/).filter(function (x) { return /^[A-Za-z\u00C0-\u024F]/.test(x); });
    if (!w.length) return "?";
    return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
  };
  var words = function (s) { return (String(s || "").trim().match(/\S+/g) || []).length; };
  var plural = function (n, one, many) { return n + " " + (n === 1 ? one : many); };

  var DRAFT_KEY = "remo-admin-draft";
  var FILES = ["team", "partners", "projects", "site"];
  var GROUPS = ["Leadership", "Associate consultants"];
  var SERVICES = [
    ["monitoring-evaluation", "Monitoring and evaluation"],
    ["market-research", "Market research"],
    ["project-planning-management", "Programme design and management"],
    ["consultancy-advisory", "Consultancy and advisory"]
  ];
  var CATEGORIES = ["United Nations agencies", "Donors and development agencies", "Government and public bodies in Rwanda",
    "Regional and international programmes", "International NGOs and foundations", "Other Rwandan organisations", "Private sector",
    "Research and consulting firms"];

  var S = {
    original: null, versions: null, work: null,
    uploads: {},          // "assets/img/team/x.jpg" -> { base64, url, size }
    previews: {},         // object URLs kept after publishing, until the files are live
    tab: "team",
    editing: null,        // { kind, index (null for new), draft }
    filter: { partners: { q: "", cat: "" }, team: { q: "" }, projects: { q: "" } },
    watch: null
  };

  /* ---------------------------------------------------------------- API */
  function api(path, payload) {
    var init = { credentials: "same-origin", headers: { Accept: "application/json" } };
    if (payload !== undefined) {
      init.method = "POST";
      init.headers["Content-Type"] = "application/json";
      init.headers["X-Remo-Admin"] = "1";
      init.body = JSON.stringify(payload);
    }
    return fetch("/api/" + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; });
    }, function () {
      return { ok: false, status: 0, data: { error: "There is no connection to the internet, or the website did not answer. Check the connection and try again." } };
    });
  }

  /* ---------------------------------------------------------------- views */
  function show(view) {
    ["loading", "login", "setup", "app"].forEach(function (v) { $("#view-" + v).hidden = v !== view; });
    $("#bar-user").hidden = view !== "app";
    if (view !== "app") $("#publish-bar").hidden = true;
  }

  function boot() {
    api("session").then(function (r) {
      if (r.status === 503) return showSetup(r.data.setup || []);
      if (!r.ok) return showLogin();
      $("#bar-email").textContent = r.data.email;
      loadContent();
    });
  }

  function showSetup(list) {
    $("#setup-list").innerHTML = list.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("");
    show("setup");
  }

  function showLogin(message) {
    show("login");
    var err = $("#login-error");
    err.hidden = !message;
    err.textContent = message || "";
    $("#login-email").focus();
  }

  $("#login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#login-email").value.trim();
    var password = $("#login-password").value;
    var err = $("#login-error");
    if (!email || !password) {
      err.hidden = false;
      err.textContent = "Enter your email and your password.";
      return;
    }
    var btn = $("#login-form button[type=submit]");
    btn.disabled = true;
    btn.textContent = "Signing in…";
    api("login", { email: email, password: password }).then(function (r) {
      btn.disabled = false;
      btn.textContent = "Sign in";
      if (r.status === 503) return showSetup(r.data.setup || []);
      if (!r.ok) {
        err.hidden = false;
        err.textContent = r.data.error || "Sign-in failed. Try again.";
        return;
      }
      $("#login-password").value = "";
      $("#bar-email").textContent = r.data.email;
      if (S.work) { show("app"); render(); } else loadContent();
    });
  });

  $("#sign-out").addEventListener("click", function () {
    var go = function () { api("logout", {}).then(function () { location.reload(); }); };
    if (Object.keys(S.uploads).length && changeList().length) {
      confirmDialog("Sign out?", "<p>Your changes stay on this computer, but photos, logos and CVs you added are not kept. Publish first to keep them.</p>", "Sign out", go);
    } else go();
  });

  function loadContent() {
    show("loading");
    api("content").then(function (r) {
      if (r.status === 401) return showLogin();
      if (!r.ok) {
        $("#view-loading").innerHTML = '<div class="card"><h1>The content could not be loaded</h1><p>' + esc(r.data.error || "Try again in a minute.") +
          '</p><button class="btn btn--primary" type="button" id="retry">Try again</button></div>';
        $("#retry").addEventListener("click", function () { location.reload(); });
        return;
      }
      S.original = {};
      S.versions = {};
      FILES.forEach(function (n) { S.original[n] = r.data.files[n].data; S.versions[n] = r.data.files[n].sha; });
      S.work = clone(S.original);
      restoreDraft();
      show("app");
      render();
    });
  }

  /* ---------------------------------------------------------------- drafts on this computer */
  function saveDraft() {
    try {
      if (!changeList().length) localStorage.removeItem(DRAFT_KEY);
      else localStorage.setItem(DRAFT_KEY, JSON.stringify({ versions: S.versions, work: S.work }));
    } catch (e) { /* storage full or blocked: changes stay in this tab */ }
  }

  function restoreDraft() {
    var d;
    try { d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch (e) { d = null; }
    if (!d || !d.work) return;
    if (!same(d.versions, S.versions)) {
      localStorage.removeItem(DRAFT_KEY);
      S.notice = "You had unpublished changes from an earlier visit, but the website has been updated since, so they could not be kept.";
      return;
    }
    S.work = d.work;
    dropMissingUploads();
    if (changeList().length) S.notice = "Your unpublished changes from your last visit are back. Publish them, or discard them with the button at the bottom.";
  }

  // Photos, logos and CVs are not kept in drafts: point any field that used one back at what is published.
  function dropMissingUploads() {
    var known = function (v) { return !v || !uploadKey(v) || S.uploads[uploadKey(v)] || referencedIn(S.original, v); };
    S.work.team.team.forEach(function (p) {
      var o = byId(S.original.team.team, "id", p.id);
      if (!known(p.portrait)) p.portrait = o ? o.portrait : null;
      if (!known(p.cv)) p.cv = o ? o.cv : null;
    });
    S.work.partners.partners = S.work.partners.partners.filter(function (p) {
      if (known(p.logo)) return true;
      var o = byId(S.original.partners.partners, "id", p.id);
      if (!o) return false;
      p.logo = o.logo; p.logoWidth = o.logoWidth; p.logoHeight = o.logoHeight;
      return true;
    });
  }
  function referencedIn(data, v) { return JSON.stringify(data).indexOf(JSON.stringify(v)) >= 0; }
  function uploadKey(v) { return typeof v === "string" && v.charAt(0) === "/" ? v.slice(1) : null; }
  function byId(list, key, id) { for (var i = 0; i < list.length; i++) if (list[i][key] === id) return list[i]; return null; }

  /* ---------------------------------------------------------------- what has changed */
  var KINDS = {
    team: { file: "team", list: function (w) { return w.team.team; }, key: "id", name: function (x) { return x.name; }, one: "person", label: "Team" },
    projects: { file: "projects", list: function (w) { return w.projects.projects; }, key: "slug", name: function (x) { return x.title; }, one: "project", label: "Projects" },
    partners: { file: "partners", list: function (w) { return w.partners.partners; }, key: "id", name: function (x) { return x.name; }, one: "organisation", label: "Clients and partners" }
  };

  function changeList() {
    if (!S.work) return [];
    var out = [];
    Object.keys(KINDS).forEach(function (k) {
      var K = KINDS[k], a = K.list(S.original), b = K.list(S.work);
      var ids = function (l) { return l.map(function (x) { return x[K.key]; }); };
      var ia = ids(a), ib = ids(b);
      b.forEach(function (x) {
        var o = byId(a, K.key, x[K.key]);
        if (!o) out.push({ kind: k, text: K.label + ": added " + K.name(x) });
        else if (!same(o, x)) out.push({ kind: k, text: K.label + ": changed " + K.name(x) });
      });
      a.forEach(function (x) { if (ib.indexOf(x[K.key]) < 0) out.push({ kind: k, text: K.label + ": removed " + K.name(x) }); });
      var common = ia.filter(function (id) { return ib.indexOf(id) >= 0; });
      var commonB = ib.filter(function (id) { return ia.indexOf(id) >= 0; });
      if (!same(common, commonB)) out.push({ kind: k, text: K.label + ": changed the order" });
    });
    if (!same(S.original.site, S.work.site)) out.push({ kind: "site", text: "Contact details: changed" });
    return out;
  }

  function status(kind, item) {
    var K = KINDS[kind];
    var o = byId(K.list(S.original), K.key, item[K.key]);
    if (!o) return '<span class="tag tag--new">New, not published</span>';
    if (!same(o, item)) return '<span class="tag tag--new">Changed, not published</span>';
    return "";
  }

  function changed() {
    saveDraft();
    updateBar();
  }

  function updateBar() {
    var list = changeList();
    var bar = $("#publish-bar");
    bar.hidden = !list.length;
    $("#publish-count").textContent = list.length ? plural(list.length, "unpublished change", "unpublished changes") : "";
    $$(".tab").forEach(function (t) {
      var k = t.getAttribute("data-tab");
      var has = list.some(function (c) { return c.kind === k; });
      var dot = $(".dot", t);
      if (has && !dot) t.insertAdjacentHTML("beforeend", '<span class="dot" aria-hidden="true"></span><span class="vh"> (unpublished changes)</span>');
      if (!has && dot) { dot.nextSibling.remove(); dot.remove(); }
    });
  }

  /* ---------------------------------------------------------------- tabs */
  $$(".tab").forEach(function (t) {
    t.addEventListener("click", function () { leaveEdit(function () { S.tab = t.getAttribute("data-tab"); S.editing = null; render(); $("#panel").focus(); }); });
  });

  function leaveEdit(then) {
    var ed = S.editing;
    if (!ed) return then();
    var orig = ed.index === null ? null : KINDS[ed.kind].list(S.work)[ed.index];
    if (orig && same(orig, ed.draft)) return then();
    confirmDialog("Keep your changes?", "<p>You have not finished editing <strong>" + esc(KINDS[ed.kind].name(ed.draft) || "this " + KINDS[ed.kind].one) + "</strong>.</p>",
      "Keep editing", function () {}, "Discard these changes", then);
  }

  function render() {
    $$(".tab").forEach(function (t) {
      if (t.getAttribute("data-tab") === S.tab) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current");
    });
    var p = $("#panel");
    var notice = S.notice ? '<p class="notice" role="status">' + esc(S.notice) + "</p>" : "";
    S.notice = null;
    if (S.tab === "help") p.innerHTML = helpHtml();
    else if (S.tab === "site") { p.innerHTML = notice + siteHtml(); bindForm(p, S.work.site, FIELDS.site, function () { changed(); }); }
    else if (S.editing) renderEdit(p, notice);
    else renderList(p, notice);
    updateBar();
  }

  /* ---------------------------------------------------------------- lists */
  function renderList(p, notice) {
    var kind = S.tab, K = KINDS[kind], items = K.list(S.work);
    var head = {
      team: ["Team", "The people on the Team and About pages. Leadership also appears on the home page.", "Add a person"],
      projects: ["Projects", "Assignments on the Projects page, each with its own case page.", "Add a project"],
      partners: ["Clients and partners", "The organisations on the Clients and partners page. Tick “Show on the home page” for the logos on the home page.", "Add an organisation"]
    }[kind];
    var f = S.filter[kind];
    var tools = '<div class="toolbar"><label class="vh" for="q">Search</label><input id="q" type="search" placeholder="Search by name" value="' + esc(f.q) + '">';
    if (kind === "partners") {
      tools += '<label class="vh" for="cat">Category</label><select id="cat"><option value="">All categories</option>' +
        CATEGORIES.map(function (c) { return '<option' + (f.cat === c ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>";
    }
    tools += "</div>";
    var extra = "";
    if (kind === "projects") {
      var nf = items.filter(function (x) { return x.featured; }).length;
      if (nf !== 3) extra = '<p class="notice">' + (nf > 3 ? "More than three projects are ticked for the home page. Only the first three in this list are shown." : "Fewer than three projects are ticked for the home page, so the next ones in this list fill the gaps.") + "</p>";
    }
    if (kind === "partners") {
      var nh = items.filter(function (x) { return x.showOnHome; }).length;
      extra = '<p class="notice">' + plural(nh, "logo is", "logos are") + " on the home page." + (nh !== 12 ? " Twelve fit best." : "") + "</p>";
    }
    var groupOf = kind === "team" ? function (x) { return x.group; } : kind === "partners" ? function (x) { return x.category; } : null;
    var q = f.q.trim().toLowerCase();
    var rows = [], lastGroup = null, shown = 0;
    items.forEach(function (x, i) {
      if (q && K.name(x).toLowerCase().indexOf(q) < 0) return;
      if (kind === "partners" && f.cat && x.category !== f.cat) return;
      shown++;
      if (groupOf && groupOf(x) !== lastGroup) {
        if (lastGroup !== null) rows.push("</ul>");
        lastGroup = groupOf(x);
        rows.push('<h2 class="group-title">' + esc(lastGroup) + '</h2><ul class="items">');
      }
      rows.push(rowHtml(kind, x, i));
    });
    var listHtml = groupOf ? rows.join("") + (lastGroup !== null ? "</ul>" : "") : '<ul class="items">' + rows.join("") + "</ul>";
    if (!shown) listHtml = '<p class="empty">Nothing matches.</p>';
    p.innerHTML = notice + '<div class="list-head"><div><h1>' + head[0] + "</h1><p>" + head[1] + '</p></div><button class="btn btn--primary" type="button" id="add">' + head[2] + "</button></div>" +
      extra + tools + listHtml;
    $("#add", p).addEventListener("click", function () { startEdit(kind, null); });
    $("#q", p).addEventListener("input", function (e) { f.q = e.target.value; var pos = e.target.selectionStart; render(); var n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); });
    if ($("#cat", p)) $("#cat", p).addEventListener("change", function (e) { f.cat = e.target.value; render(); $("#cat").focus(); });
    $$("[data-edit]", p).forEach(function (b) { b.addEventListener("click", function () { startEdit(kind, +b.getAttribute("data-edit")); }); });
    $$("[data-move]", p).forEach(function (b) {
      b.addEventListener("click", function () {
        var i = +b.getAttribute("data-i"), dir = +b.getAttribute("data-move");
        var j = neighbour(kind, i, dir);
        if (j === null) return;
        var l = KINDS[kind].list(S.work), t = l[i];
        l[i] = l[j]; l[j] = t;
        changed();
        render();
        var again = $('[data-i="' + j + '"][data-move="' + dir + '"]') || $('[data-i="' + j + '"][data-move="' + -dir + '"]');
        if (again) again.focus();
      });
    });
  }

  function neighbour(kind, i, dir) {
    var l = KINDS[kind].list(S.work);
    var g = kind === "team" ? "group" : kind === "partners" ? "category" : null;
    for (var j = i + dir; j >= 0 && j < l.length; j += dir) {
      if (!g || l[j][g] === l[i][g]) return j;
    }
    return null;
  }

  function imgSrc(path) {
    if (!path) return "";
    var k = uploadKey(path);
    if (k && S.uploads[k]) return S.uploads[k].url;
    if (k && S.previews[k]) return S.previews[k];
    return path;
  }

  function rowHtml(kind, x, i) {
    var K = KINDS[kind], name = K.name(x), pic, sub, tags = [];
    if (kind === "team") {
      pic = x.portrait ? '<span class="item-pic"><img src="' + esc(imgSrc(x.portrait)) + '" alt="" data-fallback="' + esc(initials(x.name)) + '"></span>' : '<span class="item-pic" aria-hidden="true">' + esc(initials(x.name)) + "</span>";
      sub = x.role;
      tags.push(x.consentToPublish ? '<span class="tag tag--ok">Full profile shown</span>' : '<span class="tag">Name and role only</span>');
    } else if (kind === "projects") {
      pic = "";
      var svc = SERVICES.filter(function (s) { return s[0] === x.service; })[0];
      sub = [x.type, x.country, x.year].filter(Boolean).join(", ") + (svc ? " · " + svc[1] : "");
      if (x.featured) tags.push('<span class="tag tag--ok">On the home page</span>');
    } else {
      pic = '<span class="item-pic item-pic--logo"><img src="' + esc(imgSrc(x.logo)) + '" alt="" data-fallback="' + esc(initials(x.name)) + '"></span>';
      sub = x.website || "";
      if (x.showOnHome) tags.push('<span class="tag tag--ok">On the home page</span>');
      if (x.confirmed && x.assignments.length) tags.push('<span class="tag tag--ok">Work together shown</span>');
    }
    var st = status(kind, x);
    if (st) tags.push(st);
    var up = neighbour(kind, i, -1) !== null, down = neighbour(kind, i, 1) !== null;
    return '<li class="item">' + pic + '<div class="item-main"><p class="item-title">' + esc(name) + '</p><p class="item-sub">' + esc(sub) + "</p>" +
      (tags.length ? '<div class="item-tags">' + tags.join("") + "</div>" : "") + "</div>" +
      '<div class="item-actions">' +
      '<button class="icon-btn" type="button" data-move="-1" data-i="' + i + '"' + (up ? "" : " disabled") + ' aria-label="Move ' + esc(name) + ' up">↑</button>' +
      '<button class="icon-btn" type="button" data-move="1" data-i="' + i + '"' + (down ? "" : " disabled") + ' aria-label="Move ' + esc(name) + ' down">↓</button>' +
      '<button class="btn btn--line btn--small" type="button" data-edit="' + i + '">Edit<span class="vh"> ' + esc(name) + "</span></button></div></li>";
  }

  /* ---------------------------------------------------------------- forms: what each one asks for */
  var projectOptions = function () {
    return [["", "No case page"]].concat(S.work.projects.projects.map(function (p) { return ["/projects/" + p.slug, p.title]; }));
  };
  var FIELDS = {
    team: [
      { legend: "Basics" },
      { key: "name", label: "Full name", type: "text", required: true, max: 80 },
      { key: "role", label: "Job title", type: "text", required: true, max: 80, hint: "For example: Associate Consultant" },
      { key: "group", label: "Group", type: "select", required: true, options: GROUPS.map(function (g) { return [g, g]; }), hint: "Leadership is also shown on the home page and the About page." },
      { key: "consentToPublish", label: "Show the full profile on the website", type: "checkbox",
        hint: "Tick this only after the person has agreed. Until then, the website shows only their name and job title." },
      { legend: "Profile", note: "Shown only when “Show the full profile” is ticked. Leave anything you do not have empty: empty fields are not shown." },
      { key: "portrait", label: "Photo", type: "portrait", hint: "A head-and-shoulders photo. It is cropped to an upright rectangle." },
      { row: [
        { key: "location", label: "Based in", type: "text", max: 80, hint: "For example: Kigali, Rwanda" },
        { key: "yearsExperience", label: "Years of experience", type: "number" }
      ] },
      { key: "bio", label: "Short biography", type: "textarea", max: 1200, words: [80, 120], hint: "80 to 120 words, written in the third person: “Jane leads…”" },
      { key: "expertise", label: "Areas of expertise", type: "lines", hint: "One per line. Up to eight are shown, together with methods and sectors." },
      { key: "methods", label: "Methods", type: "lines", hint: "One per line, for example: Household surveys" },
      { key: "sectors", label: "Sectors", type: "lines", hint: "One per line, for example: Health" },
      { key: "education", label: "Education", type: "lines", hint: "One per line, for example: MSc Development Economics, University of Nairobi" },
      { key: "languages", label: "Languages", type: "lines", hint: "One per line" },
      { key: "selectedAssignments", label: "Selected assignments", type: "repeat", max: 5, one: "assignment", hint: "Up to five.",
        fields: [
          { key: "title", label: "Assignment", type: "text", required: true, max: 200 },
          { row: [{ key: "year", label: "Year", type: "text", max: 20 }, { key: "role", label: "Their role", type: "text", max: 80 }] },
          { key: "caseUrl", label: "Case page", type: "select", options: projectOptions }
        ] },
      { legend: "Links" },
      { key: "linkedin", label: "LinkedIn address", type: "url", hint: "The full address, starting with https://" },
      { key: "cv", label: "CV", what: "CV", type: "pdf", hint: "A PDF of up to 2.5 MB." }
    ],
    projects: [
      { legend: "Basics" },
      { key: "title", label: "Title", type: "text", required: true, max: 160 },
      { key: "shortTitle", label: "Short title", type: "text", max: 70, hint: "Used where space is tight, such as the page trail. Leave empty to use the title." },
      { row: [
        { key: "type", label: "Type of work", type: "text", required: true, max: 60, list: "types", hint: "For example: Baseline study" },
        { key: "service", label: "Service", type: "select", required: true, options: SERVICES }
      ] },
      { key: "featured", label: "Show on the home page", type: "checkbox", hint: "The first three ticked projects in the list appear on the home page and at the top of Projects." },
      { legend: "Facts", note: "Each is shown on the case page when filled in." },
      { row: [
        { key: "client", label: "Client", type: "text", max: 120 },
        { key: "funder", label: "Funder", type: "text", max: 120 }
      ] },
      { row: [
        { key: "country", label: "Country", type: "text", max: 60, list: "countries", hint: "Rwanda and Somalia also show a map." },
        { key: "year", label: "Year", type: "text", max: 20, hint: "2024, or 2023 to 2025. Used by the filters on Projects." }
      ] },
      { row: [
        { key: "period", label: "Period", type: "text", max: 60, hint: "For example: March to June 2024" },
        { key: "role", label: "REMO’s role", type: "text", max: 120, hint: "For example: Lead firm" }
      ] },
      { key: "method", label: "Method", type: "text", max: 200 },
      { legend: "The story", note: "Leave a blank line between paragraphs." },
      { key: "context", label: "Context", type: "textarea", max: 3000, tall: true },
      { key: "approach", label: "Our approach", type: "textarea", max: 3000, tall: true },
      { key: "findings", label: "What we found", type: "textarea", max: 3000, tall: true },
      { key: "use", label: "How it was used", type: "textarea", max: 3000, tall: true },
      { legend: "Search engines (optional)", note: "How the page appears in Google. Leave empty and the website writes them for you." },
      { key: "seoTitle", label: "Search title", type: "text", max: 70, chars: [30, 60] },
      { key: "seoDescription", label: "Search description", type: "textarea", max: 170, chars: [120, 160] }
    ],
    partners: [
      { legend: "Basics" },
      { key: "name", label: "Name of the organisation", type: "text", required: true, max: 120 },
      { key: "category", label: "Category", type: "select", required: true, options: CATEGORIES.map(function (c) { return [c, c]; }) },
      { key: "logo", label: "Logo", type: "logo", required: true, hint: "A PNG, JPG, SVG or WebP file. A wide logo on a white or clear background works best." },
      { key: "website", label: "Website", type: "url", hint: "The full address, starting with https://" },
      { key: "showOnHome", label: "Show on the home page", type: "checkbox", hint: "Twelve logos fit best on the home page." },
      { legend: "Work together", note: "When this is confirmed and there is at least one assignment, visitors can select the logo to see the work done together." },
      { key: "confirmed", label: "REMO has confirmed this work and may show it", type: "checkbox", hint: "Tick only once the organisation has agreed that its logo and the work can be shown." },
      { row: [
        { key: "relationship", label: "Relationship", type: "text", max: 120, hint: "For example: Client, or Consortium partner" },
        { key: "years", label: "Years", type: "text", max: 40, hint: "For example: 2019 to 2024" }
      ] },
      { key: "assignments", label: "Assignments", type: "repeat", max: 20, one: "assignment",
        fields: [
          { key: "title", label: "Assignment", type: "text", required: true, max: 200 },
          { row: [{ key: "year", label: "Year", type: "text", max: 20 }, { key: "country", label: "Country", type: "text", max: 60 }] },
          { row: [{ key: "service", label: "Service", type: "text", max: 80 }, { key: "role", label: "REMO’s role", type: "text", max: 80 }] },
          { key: "caseUrl", label: "Case page", type: "select", options: projectOptions }
        ] },
      { key: "quote.text", label: "Quote from the client (optional)", type: "textarea", max: 600 },
      { row: [
        { key: "quote.name", label: "Who said it", type: "text", max: 80 },
        { key: "quote.title", label: "Their job title", type: "text", max: 120 }
      ] }
    ],
    site: [
      { legend: "How visitors reach REMO", note: "Shown in the footer of every page, at the foot of most pages and on the Contact page." },
      { key: "email", label: "Email", type: "email", required: true, max: 120 },
      { key: "phone", label: "Phone", type: "text", required: true, max: 30, hint: "With the country code, for example: +250 781 199 611" },
      { key: "addressLines", label: "Office address", type: "lines", required: true, hint: "One line per row, for example the street on the first line and the city and country on the second." },
      { key: "mapsLink", label: "Map link", type: "url", hint: "The Google Maps address behind “Get directions” on the Contact page." }
    ]
  };

  /* ---------------------------------------------------------------- forms: drawing and reading */
  function get(obj, key) {
    return key.split(".").reduce(function (o, k) { return o === null || o === undefined ? undefined : o[k]; }, obj);
  }
  function set(obj, key, val) {
    var ks = key.split("."), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] === null || o[ks[i]] === undefined || typeof o[ks[i]] !== "object") o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = val;
  }

  function fieldsHtml(fields, obj, prefix) {
    var out = "", open = false;
    fields.forEach(function (f) {
      if (f.legend) {
        if (open) out += "</fieldset>";
        out += "<fieldset><legend>" + esc(f.legend) + "</legend>" + (f.note ? '<p class="fs-note">' + esc(f.note) + "</p>" : "");
        open = true;
        return;
      }
      if (f.row) { out += '<div class="grid2">' + f.row.map(function (g) { return fieldHtml(g, obj, prefix); }).join("") + "</div>"; return; }
      out += fieldHtml(f, obj, prefix);
    });
    return out + (open ? "</fieldset>" : "");
  }

  function fieldHtml(f, obj, prefix) {
    var key = prefix + f.key, id = "f-" + key.replace(/\./g, "-"), v = get(obj, f.key);
    var label = esc(f.label) + (f.required ? ' <span class="req" aria-hidden="true">*</span><span class="vh"> (required)</span>' : "");
    var hint = f.hint ? '<span class="hint" id="' + id + '-hint">' + esc(f.hint) + "</span>" : "";
    var desc = ' aria-describedby="' + id + "-err" + (f.hint ? " " + id + "-hint" : "") + '"';
    var err = '<p class="field-error" id="' + id + '-err" hidden></p>';
    var dk = ' data-key="' + esc(key) + '" data-type="' + f.type + '"';
    if (f.type === "checkbox") {
      return '<div class="check"><input type="checkbox" id="' + id + '"' + dk + (v ? " checked" : "") + desc + '><div><label for="' + id + '">' + label + "</label>" + hint + "</div>" + err + "</div>";
    }
    var input;
    if (f.type === "select") {
      var opts = typeof f.options === "function" ? f.options() : f.options;
      var has = opts.some(function (o) { return o[0] === (v || ""); });
      input = '<select id="' + id + '"' + dk + desc + ">" + (f.required && !v ? '<option value="">Choose…</option>' : "") +
        (!has && v ? '<option value="' + esc(v) + '" selected>' + esc(v) + "</option>" : "") +
        opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === (v || "") ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    } else if (f.type === "textarea") {
      input = '<textarea id="' + id + '"' + dk + desc + (f.tall ? ' class="tall"' : "") + ">" + esc(v || "") + "</textarea>" +
        (f.words || f.chars ? '<p class="count" id="' + id + '-count" aria-live="polite"></p>' : "");
    } else if (f.type === "lines") {
      input = '<textarea id="' + id + '"' + dk + desc + ' rows="4">' + esc((v || []).join("\n")) + "</textarea>";
    } else if (f.type === "portrait" || f.type === "logo" || f.type === "pdf") {
      return '<div class="field" data-field="' + esc(key) + '"><span class="label" id="' + id + '-label">' + label + "</span>" + hint + uploadHtml(f, v, id, key) + err + "</div>";
    } else if (f.type === "repeat") {
      var items = v || [];
      var inner = items.map(function (it, i) {
        return '<div class="repeat-item"><div class="repeat-head"><h4>' + esc(f.one.charAt(0).toUpperCase() + f.one.slice(1)) + " " + (i + 1) + "</h4>" +
          '<button class="btn btn--danger btn--small" type="button" data-remove-row="' + esc(key) + '" data-row="' + i + '">Remove<span class="vh"> ' + esc(f.one) + " " + (i + 1) + "</span></button></div>" +
          fieldsHtml(f.fields, it, key + "." + i + ".") + "</div>";
      }).join("");
      return '<div class="field"><span class="label">' + label + "</span>" + hint + '<div class="repeat">' + inner + "</div>" +
        (items.length < f.max ? '<button class="btn btn--line btn--small" type="button" data-add-row="' + esc(key) + '">Add ' + esc(items.length ? "another " + f.one : "an " + f.one) + "</button>" : "") + "</div>";
    } else {
      var t = f.type === "number" ? "number" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text";
      input = '<input type="' + t + '" id="' + id + '"' + dk + desc + ' value="' + esc(v === null || v === undefined ? "" : v) + '"' +
        (f.type === "number" ? ' min="0" max="70" step="1" inputmode="numeric"' : "") + (f.list ? ' list="dl-' + f.list + '"' : "") + (f.type === "text" ? ' autocomplete="off"' : "") + ">" +
        (f.chars ? '<p class="count" id="' + id + '-count" aria-live="polite"></p>' : "");
    }
    return '<div class="field" data-field="' + esc(key) + '"><label for="' + id + '">' + label + "</label>" + hint + input + err + "</div>";
  }

  function uploadHtml(f, v, id, key) {
    var accept = f.type === "pdf" ? "application/pdf" : f.type === "logo" ? "image/png,image/jpeg,image/svg+xml,image/webp" : "image/jpeg,image/png,image/webp";
    var prev;
    if (f.type === "pdf") prev = v ? '<span class="upload-preview upload-preview--file">' + esc(v.split("/").pop()) + "</span>" : '<span class="upload-preview upload-preview--file">No CV</span>';
    else prev = '<span class="upload-preview' + (f.type === "logo" ? " upload-preview--logo" : "") + '">' + (v ? '<img src="' + esc(imgSrc(v)) + '" alt="Current ' + esc(f.label.toLowerCase()) + '">' : "No " + esc(f.label.toLowerCase()) + " yet") + "</span>";
    var what = f.what || f.label.toLowerCase();
    return '<div class="upload">' + prev + '<div class="upload-buttons">' +
      '<input class="file-input" type="file" id="' + id + '" accept="' + accept + '" data-upload="' + esc(key) + '" data-kind="' + f.type + '" aria-labelledby="' + id + '-label">' +
      '<label class="btn btn--line btn--small" for="' + id + '">' + (v ? "Replace " + esc(what) : "Upload " + esc(what)) + "</label>" +
      (v && !f.required ? '<button class="btn btn--danger btn--small" type="button" data-clear="' + esc(key) + '">Remove ' + esc(what) + "</button>" : "") +
      '</div><p class="count" id="' + id + '-status" aria-live="polite"></p></div>';
  }

  // Wires a drawn form to obj: every change is written straight into obj. redraw() rebuilds the form.
  function bindForm(root, obj, fields, onChange, redraw) {
    $$("[data-key]", root).forEach(function (el) {
      var key = el.getAttribute("data-key"), type = el.getAttribute("data-type");
      var f = findField(fields, key);
      var update = function () {
        var v;
        if (type === "checkbox") v = el.checked;
        else if (type === "lines") v = el.value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
        else if (type === "number") v = el.value === "" ? null : Number(el.value);
        else v = el.value;
        if ((type === "text" || type === "url" || type === "textarea" || type === "select") && key.indexOf("quote.") !== 0 && v === "" && f && f.nullable !== false && isNullable(obj, key)) v = null;
        set(obj, key, v);
        counter(el, f);
        clearError(el);
        onChange();
      };
      el.addEventListener(type === "checkbox" || type === "select" ? "change" : "input", update);
      counter(el, f);
    });
    $$("[data-add-row]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-add-row"), list = get(obj, key) || [];
        list.push({ title: "" });
        set(obj, key, list);
        onChange();
        if (redraw) redraw("[data-key=\"" + key + "." + (list.length - 1) + ".title\"]");
      });
    });
    $$("[data-remove-row]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        var key = b.getAttribute("data-remove-row"), list = get(obj, key) || [];
        list.splice(+b.getAttribute("data-row"), 1);
        onChange();
        if (redraw) redraw("[data-add-row=\"" + key + "\"]");
      });
    });
    $$("[data-upload]", root).forEach(function (input) {
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var key = input.getAttribute("data-upload"), kind = input.getAttribute("data-kind");
        var st = document.getElementById(input.id + "-status");
        st.textContent = "Preparing the file…";
        prepareUpload(file, kind, obj).then(function (r) {
          set(obj, key, r.path);
          if (kind === "logo") { obj.logoWidth = r.width; obj.logoHeight = r.height; }
          onChange();
          if (redraw) redraw("#" + input.id);
          var st2 = document.getElementById(input.id + "-status");
          if (st2) st2.textContent = r.note || "Ready. It goes live when you publish.";
        }, function (err) {
          st.textContent = err.message;
          st.classList.add("warn");
        });
      });
    });
    $$("[data-clear]", root).forEach(function (b) {
      b.addEventListener("click", function () {
        set(obj, b.getAttribute("data-clear"), null);
        onChange();
        if (redraw) redraw("#" + b.previousElementSibling.getAttribute("for"));
      });
    });
  }

  function isNullable(obj, key) {
    // Fields stored as null when empty in the data files; the rest are stored as "".
    var nullKeys = ["portrait", "location", "bio", "linkedin", "cv", "relationship", "years", "website", "mapsLink"];
    var last = key.split(".").pop();
    if (/\.\d+\./.test(key)) return ["year", "role", "country", "service", "caseUrl"].indexOf(last) >= 0;
    return nullKeys.indexOf(last) >= 0;
  }

  function findField(fields, key) {
    var name = key.replace(/^.*\.\d+\./, "");
    var flat = [];
    (function walk(fs) {
      fs.forEach(function (f) { if (f.row) walk(f.row); else if (f.fields) { flat.push(f); walk(f.fields); } else if (f.key) flat.push(f); });
    })(fields);
    return flat.filter(function (f) { return f.key === key; })[0] || flat.filter(function (f) { return f.key === name; })[0];
  }

  function counter(el, f) {
    if (!f) return;
    var c = document.getElementById(el.id + "-count");
    if (!c) return;
    if (f.words) {
      var n = words(el.value);
      c.textContent = n ? plural(n, "word", "words") + (n < f.words[0] ? ", aim for " + f.words[0] + " to " + f.words[1] : n > f.words[1] ? ", a little long: aim for " + f.words[1] + " or fewer" : "") : "";
      c.classList.toggle("warn", !!n && (n < f.words[0] || n > f.words[1]));
    } else if (f.chars) {
      var m = el.value.trim().length;
      c.textContent = m ? m + " characters" + (m < f.chars[0] ? ", aim for " + f.chars[0] + " to " + f.chars[1] : m > f.chars[1] ? ", may be cut short in Google: aim for " + f.chars[1] + " or fewer" : "") : "";
      c.classList.toggle("warn", !!m && (m < f.chars[0] || m > f.chars[1]));
    }
  }

  function clearError(el) {
    var wrap = el.closest(".field, .check");
    if (!wrap) return;
    wrap.classList.remove("has-error");
    var e = $(".field-error", wrap);
    if (e) { e.hidden = true; e.textContent = ""; }
    el.removeAttribute("aria-invalid");
  }

  /* ---------------------------------------------------------------- uploads: resized here, before sending */
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error("This file could not be opened as an image. Try a JPG or PNG.")); };
      img.src = url;
    });
  }
  function toBlob(canvas, type, q) { return new Promise(function (r) { canvas.toBlob(r, type, q); }); }
  function base64(blob) {
    return blob.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), s = "";
      for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      return btoa(s);
    });
  }
  function keep(path, blob) {
    return base64(blob).then(function (b) { S.uploads[path] = { base64: b, url: URL.createObjectURL(blob), size: blob.size }; });
  }

  function prepareUpload(file, kind, obj) {
    var base = slugify(obj.name || obj.title || kind) || kind;
    base = base.slice(0, 40).replace(/-+$/, "") + "-" + rand();
    if (kind === "pdf") {
      if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) return Promise.reject(new Error("The CV must be a PDF file."));
      if (file.size > 2.5e6) return Promise.reject(new Error("This PDF is larger than 2.5 MB. Save a smaller copy and try again."));
      var p = "assets/docs/cv/" + base + ".pdf";
      return keep(p, file).then(function () { return { path: "/" + p }; });
    }
    if (file.size > 25e6) return Promise.reject(new Error("This file is very large. Use a copy under 25 MB."));
    return loadImage(file).then(function (img) {
      var w = img.naturalWidth || 600, h = img.naturalHeight || 300;
      var canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
      if (kind === "portrait") {
        canvas.width = 800; canvas.height = 1000;
        var sw = w, sh = h, sx = 0, sy = 0;
        if (w / h > 0.8) { sw = h * 0.8; sx = (w - sw) / 2; } else { sh = w / 0.8; sy = (h - sh) * 0.2; }
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 800, 1000);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 800, 1000);
        var path = "assets/img/team/" + base + ".jpg";
        return toBlob(canvas, "image/jpeg", 0.86).then(function (blob) { return keep(path, blob); }).then(function () {
          return { path: "/" + path, note: w < 400 ? "Ready, but this photo is small and may look blurry. A larger one is better." : null };
        });
      }
      // Logo: fit inside 600 by 300, transparent background, as PNG and WebP.
      var scale = Math.min(600 / w, 300 / h, 1);
      if (/svg/.test(file.type)) scale = Math.min(600 / w, 300 / h);
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      var png = "assets/img/logos/" + base + ".png", webp = "assets/img/logos/" + base + ".webp";
      return toBlob(canvas, "image/png").then(function (blob) { return keep(png, blob); })
        .then(function () { return toBlob(canvas, "image/webp", 0.9); })
        .then(function (blob) { return blob && blob.type === "image/webp" ? keep(webp, blob) : null; })
        .then(function () { return { path: "/" + png, width: canvas.width, height: canvas.height }; });
    });
  }

  /* ---------------------------------------------------------------- editing one item */
  var BLANK = {
    team: function () {
      return { id: "", name: "", role: "", group: "Associate consultants", portrait: null, location: null, yearsExperience: null, expertise: [], sectors: [], methods: [],
        languages: [], bio: null, education: [], selectedAssignments: [], linkedin: null, cv: null, consentToPublish: false };
    },
    projects: function () {
      return { slug: "", title: "", shortTitle: "", type: "", service: "", country: "", year: "", client: "", funder: "", period: "", role: "", method: "",
        context: "", approach: "", findings: "", use: "", featured: false, seoTitle: "", seoDescription: "" };
    },
    partners: function () {
      return { id: "", name: "", group: "Clients", category: "", logo: null, logoWidth: null, logoHeight: null, relationship: null, years: null, website: null,
        assignments: [], quote: null, confirmed: false, showOnHome: false };
    }
  };

  function startEdit(kind, index) {
    var item = index === null ? BLANK[kind]() : clone(KINDS[kind].list(S.work)[index]);
    S.editing = { kind: kind, index: index, draft: item };
    render();
    window.scrollTo(0, 0);
    var first = $("#panel input, #panel select, #panel textarea");
    if (first && index === null) first.focus(); else $("#panel h1").focus();
  }

  function renderEdit(p, notice) {
    var ed = S.editing, K = KINDS[ed.kind], d = ed.draft;
    var isNew = ed.index === null || !byId(K.list(S.original), K.key, KINDS[ed.kind].list(S.work)[ed.index][K.key]);
    var orig = ed.index === null ? null : byId(K.list(S.original), K.key, K.list(S.work)[ed.index][K.key]);
    var title = ed.index === null ? "Add " + (ed.kind === "partners" ? "an organisation" : "a " + K.one) : "Edit " + (K.name(d) || "this " + K.one);
    var lists = '<datalist id="dl-types">' + uniq(S.work.projects.projects.map(function (x) { return x.type; })).map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + "</datalist>" +
      '<datalist id="dl-countries">' + uniq(["Rwanda", "Uganda", "Kenya", "Burundi", "Somalia"].concat(S.work.projects.projects.map(function (x) { return x.country; }))).map(function (t) { return '<option value="' + esc(t) + '">'; }).join("") + "</datalist>";
    var link = "";
    if (!isNew && ed.kind !== "partners") link = ' <a href="/' + (ed.kind === "team" ? "team/" + d.id : "projects/" + d.slug) + '" target="_blank" rel="noopener">See it on the website<span class="vh"> (opens in a new tab)</span></a>';
    p.innerHTML = notice + '<button class="back" type="button" id="back">← Back to ' + esc(K.label.toLowerCase()) + "</button>" +
      '<div class="edit-head"><h1 tabindex="-1">' + esc(title) + "</h1></div>" +
      (isNew ? "" : '<p class="muted">Changes are kept on this computer until you publish.' + link + "</p>") +
      '<form class="form" id="edit-form" novalidate>' + fieldsHtml(FIELDS[ed.kind], d, "") + lists +
      '<p class="form-error" id="edit-error" role="alert" hidden></p>' +
      '<div class="form-actions"><button class="btn btn--primary" type="submit">' + (ed.index === null ? "Add to the list" : "Done") + "</button>" +
      '<button class="btn btn--quiet" type="button" id="cancel">Cancel</button>' +
      (orig && !same(orig, d) ? '<button class="btn btn--quiet" type="button" id="undo">Undo my changes to this ' + K.one + "</button>" : "") +
      (ed.index !== null ? '<button class="btn btn--danger" type="button" id="remove">Remove this ' + K.one + "</button>" : "") +
      "</div></form>";
    var redraw = function (focusSel) {
      var y = window.scrollY;
      renderEdit(p, "");
      window.scrollTo(0, y);
      var el = focusSel && $(focusSel, p);
      if (el) el.focus();
    };
    bindForm(p, d, FIELDS[ed.kind], function () {
      var u = $("#undo", p);
      if (!u && orig && !same(orig, d)) { /* shown on next draw */ }
    }, redraw);
    $("#back", p).addEventListener("click", function () { leaveEdit(function () { S.editing = null; render(); }); });
    $("#cancel", p).addEventListener("click", function () { S.editing = null; render(); });
    if ($("#undo", p)) $("#undo", p).addEventListener("click", function () { ed.draft = clone(orig); redraw("h1"); });
    if ($("#remove", p)) $("#remove", p).addEventListener("click", function () {
      var name = K.name(K.list(S.work)[ed.index]);
      var what = ed.kind === "team" ? "Their page on the website is removed when you publish." : ed.kind === "projects" ? "Its case page is removed when you publish." : "Its logo is removed when you publish.";
      confirmDialog("Remove " + name + "?", "<p>" + esc(what) + "</p>", "Remove", function () {
        K.list(S.work).splice(ed.index, 1);
        S.editing = null;
        changed();
        S.notice = name + " was removed. Publish to update the website.";
        render();
      });
    });
    $("#edit-form", p).addEventListener("submit", function (e) {
      e.preventDefault();
      finishEdit(p);
    });
  }

  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }).sort(); }

  function validate(kind, d) {
    var errs = {};
    var need = function (k, msg) { if (!String(get(d, k) === null || get(d, k) === undefined ? "" : get(d, k)).trim()) errs[k] = msg; };
    var urlOk = function (k) {
      var v = get(d, k);
      if (v && !/^https?:\/\/[^\s]+\.[^\s]+/i.test(v)) errs[k] = "Write the full address, starting with https://";
    };
    if (kind === "team") {
      need("name", "Enter the person’s name.");
      need("role", "Enter their job title.");
      urlOk("linkedin");
      if (d.yearsExperience !== null && !(Number.isInteger(d.yearsExperience) && d.yearsExperience >= 0 && d.yearsExperience <= 70)) errs.yearsExperience = "Enter a whole number, or leave it empty.";
      (d.selectedAssignments || []).forEach(function (a, i) { if (!String(a.title || "").trim()) errs["selectedAssignments." + i + ".title"] = "Enter the assignment, or remove this entry."; });
    } else if (kind === "projects") {
      need("title", "Enter the project title.");
      need("type", "Enter the type of work, for example: Baseline study.");
      need("service", "Choose a service.");
      if (d.year && !/^\d{4}( to \d{4})?$/.test(String(d.year).trim().replace(/\s*[–—-]\s*/, " to "))) errs.year = "Write the year as 2024, or 2023 to 2025.";
    } else if (kind === "partners") {
      need("name", "Enter the name of the organisation.");
      need("category", "Choose a category.");
      if (!d.logo) errs.logo = "Upload the organisation’s logo.";
      urlOk("website");
      (d.assignments || []).forEach(function (a, i) { if (!String(a.title || "").trim()) errs["assignments." + i + ".title"] = "Enter the assignment, or remove this entry."; });
    } else if (kind === "site") {
      need("email", "Enter the email address.");
      if (d.email && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(d.email.trim())) errs.email = "This does not look like an email address.";
      need("phone", "Enter the phone number.");
      if (d.phone && !/^\+?[0-9 ()-]{7,}$/.test(d.phone.trim())) errs.phone = "Use only numbers, spaces and a leading +.";
      if (!(d.addressLines || []).length) errs.addressLines = "Enter the address.";
      urlOk("mapsLink");
    }
    return errs;
  }

  function showErrors(root, errs, boxId) {
    var keys = Object.keys(errs);
    keys.forEach(function (k) {
      var wrap = $('[data-field="' + k + '"]', root);
      if (!wrap) return;
      wrap.classList.add("has-error");
      var e = $(".field-error", wrap);
      e.hidden = false;
      e.textContent = errs[k];
      var input = $("[data-key], [data-upload]", wrap);
      if (input) input.setAttribute("aria-invalid", "true");
    });
    var box = $("#" + boxId, root);
    if (box) {
      box.hidden = !keys.length;
      box.textContent = keys.length ? "Check the " + (keys.length === 1 ? "field" : plural(keys.length, "field", "fields")) + " marked in red." : "";
    }
    if (keys.length) {
      var first = $('[data-field="' + keys[0] + '"] [data-key], [data-field="' + keys[0] + '"] label.btn', root);
      if (first) first.focus();
    }
    return !keys.length;
  }

  function finishEdit(p) {
    var ed = S.editing, K = KINDS[ed.kind], d = ed.draft, list = K.list(S.work);
    if (!showErrors(p, validate(ed.kind, d), "edit-error")) return;
    if (d.quote && !String(d.quote.text || "").trim()) d.quote = null;
    if (ed.kind === "partners") d.group = d.category === "Research and consulting firms" ? "Consortium and subcontracting partners" : "Clients";
    if (ed.kind === "projects" && d.year) d.year = String(d.year).trim().replace(/\s*[–—-]\s*/, " to ");
    // A new item gets its web address from its name. Published items keep theirs, so links do not break.
    var published = ed.index !== null && byId(K.list(S.original), K.key, list[ed.index][K.key]);
    if (!published) {
      var base = slugify(ed.kind === "projects" ? (d.shortTitle || d.title) : d.name).slice(0, 60).replace(/-+$/, "") || K.one;
      var id = base, n = 2;
      var taken = function (x) {
        return list.some(function (o, i) { return i !== ed.index && o[K.key] === x; }) || byId(K.list(S.original), K.key, x);
      };
      while (taken(id)) id = base + "-" + n++;
      d[K.key] = id;
    }
    var name = K.name(d);
    if (ed.index === null) {
      if (ed.kind === "projects") list.unshift(d);
      else if (ed.kind === "team") {
        var at = -1;
        list.forEach(function (o, i) { if (o.group === d.group) at = i; });
        list.splice(at + 1, 0, d);
      } else {
        var at2 = -1;
        list.forEach(function (o, i) { if (o.category === d.category) at2 = i; });
        if (at2 < 0) list.push(d); else list.splice(at2 + 1, 0, d);
      }
      S.notice = name + " was added. Publish to put it on the website.";
    } else {
      list[ed.index] = d;
      S.notice = same(byId(K.list(S.original), K.key, d[K.key]), d) ? null : "Your changes to " + name + " are kept. Publish to put them on the website.";
    }
    S.editing = null;
    changed();
    render();
    $("#panel").focus();
  }

  /* ---------------------------------------------------------------- contact details */
  function siteHtml() {
    return '<div class="list-head"><div><h1>Contact details</h1><p>Changes are kept on this computer until you publish.</p></div></div>' +
      '<form class="form" id="site-form" novalidate>' + fieldsHtml(FIELDS.site, S.work.site, "") + '<p class="form-error" id="site-error" role="alert" hidden></p></form>';
  }

  /* ---------------------------------------------------------------- publishing */
  $("#discard-all").addEventListener("click", function () {
    confirmDialog("Discard all unpublished changes?", "<p>The editor goes back to what is on the website now. This cannot be undone.</p>", "Discard all changes", function () {
      S.work = clone(S.original);
      S.uploads = {};
      S.editing = null;
      changed();
      S.notice = "All unpublished changes were discarded.";
      render();
    });
  });

  $("#review").addEventListener("click", function () { leaveEdit(function () { S.editing = null; render(); review(); }); });

  function review() {
    var list = changeList();
    var siteErrs = validate("site", S.work.site);
    if (Object.keys(siteErrs).length) {
      S.tab = "site";
      render();
      showErrors($("#panel"), siteErrs, "site-error");
      return;
    }
    var body = "<p>These changes go on the website:</p><ul class=\"changes\">" + list.map(function (c) { return "<li>" + esc(c.text) + "</li>"; }).join("") + "</ul>" +
      '<p class="muted">The website updates one to two minutes after you publish.</p><p class="form-error" id="publish-error" role="alert" hidden></p>';
    openDialog("Publish " + plural(list.length, "change", "changes") + "?", body, [
      { label: "Not yet", cls: "btn--quiet", close: true },
      { label: "Publish now", cls: "btn--primary", id: "publish-now", run: publish }
    ]);
  }

  function referenced(data) {
    var out = {};
    var add = function (v) {
      var k = uploadKey(v);
      if (!k) return;
      out[k] = true;
      if (/^assets\/img\/logos\/.+\.(png|jpg)$/.test(k)) out[k.replace(/\.(png|jpg)$/, ".webp")] = true;
    };
    data.team.team.forEach(function (p) { add(p.portrait); add(p.cv); });
    data.partners.partners.forEach(function (p) { add(p.logo); });
    return out;
  }

  function publish() {
    var btn = $("#publish-now"), errBox = $("#publish-error");
    if (S.watch) clearTimeout(S.watch);
    $("#status").hidden = true;
    btn.disabled = true;
    btn.textContent = "Publishing…";
    errBox.hidden = true;
    var data = {}, versions = {};
    FILES.forEach(function (n) { if (!same(S.original[n], S.work[n])) { data[n] = S.work[n]; versions[n] = S.versions[n]; } });
    var now = referenced(S.work), before = referenced(S.original);
    var uploads = Object.keys(S.uploads).filter(function (k) { return now[k] && !before[k]; }).map(function (k) { return { path: k, base64: S.uploads[k].base64 }; });
    var deletes = Object.keys(before).filter(function (k) { return !now[k]; });
    var size = uploads.reduce(function (s, u) { return s + u.base64.length; }, 0);
    if (size > 4e6) {
      btn.disabled = false;
      btn.textContent = "Publish now";
      errBox.hidden = false;
      errBox.textContent = "There are too many photos or files to send at once. Publish some of the changes first: discard the others for now and add them again afterwards.";
      return;
    }
    var summary = changeList().slice(0, 4).map(function (c) { return c.text; }).join("; ");
    api("publish", { data: data, versions: versions, uploads: uploads, deletes: deletes, summary: summary }).then(function (r) {
      if (r.status === 401) { closeDialog(); return showLogin("Your session has ended. Sign in again, then publish. Your changes are kept."); }
      if (!r.ok) {
        btn.disabled = false;
        btn.textContent = "Publish now";
        errBox.hidden = false;
        errBox.textContent = r.data.error || "Publishing failed. Try again.";
        if (r.status === 409) {
          openDialog("The website was changed by someone else", "<p>" + esc(r.data.error) + "</p><p>Reloading loses the changes you have not published, so note down anything you want to keep first.</p>", [
            { label: "Not yet", cls: "btn--quiet", close: true },
            { label: "Reload", cls: "btn--primary", run: function () { localStorage.removeItem(DRAFT_KEY); location.reload(); } }
          ]);
        }
        return;
      }
      // The server tidies what it saves (spaces, dashes, empty fields): use its version from now on.
      Object.keys(data).forEach(function (n) { S.original[n] = clone(r.data.data[n]); S.work[n] = clone(r.data.data[n]); });
      Object.keys(r.data.versions || {}).forEach(function (n) { S.versions[n] = r.data.versions[n]; });
      Object.keys(S.uploads).forEach(function (k) { S.previews[k] = S.uploads[k].url; });
      S.uploads = {};
      changed();
      closeDialog();
      render();
      watchLive(r.data.contentHash);
    });
  }

  function watchLive(hash) {
    var box = $("#status"), started = Date.now();
    if (S.watch) clearTimeout(S.watch);
    box.className = "status";
    box.hidden = false;
    box.innerHTML = '<p><span class="spinner" aria-hidden="true"></span><strong>Published.</strong> The website is updating.</p><p>This usually takes one to two minutes. You can keep working.</p>';
    var check = function () {
      fetch("/assets/data/build.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (d) {
        if (d.content === hash) {
          box.className = "status is-done";
          box.innerHTML = '<p><strong>Your changes are live.</strong></p><p><a href="/" target="_blank" rel="noopener">View the website<span class="vh"> (opens in a new tab)</span></a></p><button class="btn btn--quiet btn--small" type="button" id="status-close">Close</button>';
          $("#status-close").addEventListener("click", function () { box.hidden = true; });
          S.previews = {};
          return;
        }
        if (Date.now() - started > 12 * 60e3) {
          box.className = "status is-warn";
          box.innerHTML = "<p><strong>This is taking longer than usual.</strong></p><p>Your changes are saved, but the website has not updated yet. If it has not changed within the hour, tell the website developer.</p>" +
            '<button class="btn btn--quiet btn--small" type="button" id="status-close">Close</button>';
          $("#status-close").addEventListener("click", function () { box.hidden = true; });
          return;
        }
        S.watch = setTimeout(check, 8000);
      });
    };
    S.watch = setTimeout(check, 3000);
  }

  /* ---------------------------------------------------------------- dialogs */
  function openDialog(title, html, buttons) {
    var dlg = $("#dialog");
    $("#dialog-title").textContent = title;
    $("#dialog-body").innerHTML = html;
    var acts = $("#dialog-actions");
    acts.innerHTML = "";
    buttons.forEach(function (b) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "btn " + b.cls;
      el.textContent = b.label;
      if (b.id) el.id = b.id;
      el.addEventListener("click", function () { if (b.close) closeDialog(); if (b.run) b.run(); });
      acts.appendChild(el);
    });
    S.lastFocus = document.activeElement;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    var focus = acts.lastElementChild;
    if (focus) focus.focus();
  }
  function closeDialog() {
    var dlg = $("#dialog");
    if (dlg.open) dlg.close();
  }
  $("#dialog").addEventListener("close", function () { if (S.lastFocus && document.contains(S.lastFocus)) S.lastFocus.focus(); });

  // Two choices: the first keeps things as they are, the second goes ahead.
  function confirmDialog(title, html, yesLabel, yes, noLabel, no) {
    if (noLabel) {
      openDialog(title, html, [
        { label: noLabel, cls: "btn--danger", close: true, run: no },
        { label: yesLabel, cls: "btn--primary", close: true, run: yes }
      ]);
    } else {
      openDialog(title, html, [
        { label: "Cancel", cls: "btn--quiet", close: true },
        { label: yesLabel, cls: /Remove|Discard/.test(yesLabel) ? "btn--danger" : "btn--primary", close: true, run: yes }
      ]);
    }
  }

  window.addEventListener("beforeunload", function (e) {
    var pendingFiles = Object.keys(S.uploads).length && changeList().length;
    if (pendingFiles || (S.editing && !same(S.editing.index === null ? null : KINDS[S.editing.kind].list(S.work)[S.editing.index], S.editing.draft))) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  /* ---------------------------------------------------------------- help */
  function helpHtml() {
    return '<div class="help"><h1>How the admin works</h1>' +
      "<h2>Making a change</h2><ol>" +
      "<li>Choose what to change at the top: Team, Projects, Clients and partners or Contact details.</li>" +
      "<li>Select <strong>Edit</strong> next to an entry, or the green button to add a new one. Change what you need, then select <strong>Done</strong>.</li>" +
      "<li>Your changes are kept on this computer and listed at the bottom of the screen. Nothing changes on the website yet.</li>" +
      "<li>When you are ready, select <strong>Review and publish</strong>, check the list and select <strong>Publish now</strong>. The website updates one to two minutes later, and a message tells you when it is live.</li></ol>" +
      "<h2>Good to know</h2><ul>" +
      "<li><strong>Full profiles.</strong> Tick “Show the full profile” only once the person has agreed. Until then the website shows only their name and job title.</li>" +
      "<li><strong>Logos and work together.</strong> Tick “REMO has confirmed this work” only once the organisation has agreed that its logo and the work can be shown.</li>" +
      "<li><strong>Photos.</strong> Use a clear head-and-shoulders photo of at least 800 pixels across. It is cropped to an upright rectangle automatically.</li>" +
      "<li><strong>Order.</strong> Use the arrows next to each entry to change the order it appears in on the website.</li>" +
      "<li><strong>Home page.</strong> The first three projects ticked “Show on the home page” appear there, and the logos ticked “Show on the home page”. Twelve logos fit best.</li>" +
      "<li><strong>Writing style.</strong> Write in British English and sentence case. Avoid long dashes and exclamation marks; the website turns long dashes into commas or “to”.</li>" +
      "<li><strong>Mistakes.</strong> Before you publish, <strong>Discard all changes</strong> takes everything back. After you publish, edit the entry again and publish once more. Every published version is kept, so the developer can also bring back an earlier one.</li>" +
      "<li><strong>Several computers.</strong> Unpublished changes stay on the computer where you made them. Photos, logos and CVs you have added but not published are lost if you close the page, so publish them in the same visit.</li></ul>" +
      "<h2>What this admin does not change</h2><p>The wording of the Home, About, Services and Privacy pages, and the design. For those, contact the website developer.</p></div>";
  }

  // Images not on the website yet (for example logos still to be added) show initials instead of a broken picture.
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || !img.closest(".item-pic, .upload-preview")) return;
    var span = document.createElement("span");
    span.textContent = img.getAttribute("data-fallback") || "Not available";
    img.replaceWith(span);
  }, true);

  boot();
})();

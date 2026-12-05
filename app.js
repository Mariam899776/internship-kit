(function () {
  var E = window.KitEngine, $ = function (id) { return document.getElementById(id); };
  var LS = window.localStorage, state = { profile: null, rows: [], open: null };
  function load(k, d) { try { return LS.getItem("ik_" + k) || d; } catch (e) { return d; } }
  function save(k, v) { try { LS.setItem("ik_" + k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  $("cv").value = load("cv", ""); $("avail").value = load("avail", ""); $("country").value = load("country", "");
  var picked = JSON.parse(load("picked", "null")) || window.STARTER.map(function (s) { return s.id; });
  $("custom").value = load("custom", "");

  function cvInfo() {
    var t = $("cv").value; if (!t.trim()) { $("cvinfo").textContent = ""; return; }
    var p = E.parseCV(t);
    $("cvinfo").textContent = "Found: " + (p.name || "no name") + ", " + p.skills.length + " skills, " + p.projects.length + " projects, " + p.experience.length + " experience items.";
  }
  ["cv", "avail", "country", "custom"].forEach(function (id) {
    $(id).addEventListener("input", function () { save(id, $(id).value); if (id === "cv") cvInfo(); });
  });
  cvInfo();
  $("sample").onclick = function () { $("cv").value = window.SAMPLE_CV; save("cv", window.SAMPLE_CV); cvInfo(); };
  $("clear").onclick = function () { $("cv").value = ""; save("cv", ""); cvInfo(); };

  var st = $("starter"), group = "egypt";
  var BADGE = { open: ["Open now", "b-open"], check: ["Check the page", "b-check"], closed: ["Not open now", "b-closed"], graduate: ["Graduates only", "b-grad"] };
  function renderStarter() {
    st.innerHTML = "";
    window.STARTER.filter(function (s) { return s.group === group; }).forEach(function (s) {
      var b = BADGE[s.status] || BADGE.check, d = document.createElement("label"); d.className = "opt";
      d.innerHTML = '<input type="checkbox" value="' + s.id + '"' + (picked.indexOf(s.id) >= 0 ? " checked" : "") + '><span><b>' + esc(E.heading(s).title) + (E.heading(s).sub ? " &middot; " + esc(E.heading(s).sub) : "") + ' <span class="badge ' + b[1] + '">' + b[0] + "</span></b>" +
        '<span class="muted">' + esc(s.statusNote) + "<br><b>Where:</b> " + esc(s.where) + "<br><b>Deadline:</b> " + esc(s.deadline) + "<br><b>When:</b> " + esc(s.dates) + "<br><b>Who:</b> " + esc(s.eligibility) + '</span><br><a href="' + esc(s.url) + '" target="_blank" rel="noopener">Official page</a></span>';
      st.appendChild(d);
    });
    Array.prototype.forEach.call(document.querySelectorAll("#groups .tab"), function (t) { t.classList.toggle("on", t.getAttribute("data-g") === group); });
  }
  Array.prototype.forEach.call(document.querySelectorAll("#groups .tab"), function (t) { t.onclick = function () { group = t.getAttribute("data-g"); renderStarter(); }; });
  renderStarter();
  st.addEventListener("change", function () {
    var visible = Array.prototype.map.call(st.querySelectorAll("input"), function (i) { return i.value; });
    picked = picked.filter(function (id) { return visible.indexOf(id) < 0; }).concat(Array.prototype.map.call(st.querySelectorAll("input:checked"), function (i) { return i.value; }));
    save("picked", JSON.stringify(picked));
  });

  function say(t) { $("msg").textContent = t; }
  function statusKey(id) { return "status_" + id; }
  $("run").onclick = function () {
    var t = $("cv").value;
    if (t.trim().length < 40) { say("Paste your CV first, or load the sample."); return; }
    say("");
    state.profile = E.parseCV(t);
    var posts = window.STARTER.filter(function (s) { return picked.indexOf(s.id) >= 0; }).concat(E.parsePostings($("custom").value));
    if (!posts.length) { say("Pick or paste at least one internship."); return; }
    state.rows = posts.map(function (p) { return { p: p, sc: E.score(state.profile, p) }; }).sort(function (a, b) { return b.sc.pct - a.sc.pct; });
    render(); $("results").hidden = false; $("detail").hidden = true; $("results").scrollIntoView({ behavior: "smooth" });
  };

  function render() {
    var out = $("list"); out.innerHTML = "";
    $("resnote").textContent = "Sorted by how well the posting matches your CV. A high match does not mean the cycle is open: check the status on each card.";
    state.rows.forEach(function (r, i) {
      var s = r.sc, p = r.p, el = document.createElement("div"); el.className = "item";
      var cur = load(statusKey(p.id), "To review");
      el.innerHTML = '<div class="head"><div><b>' + esc(E.heading(p).title) + "</b>" + (E.heading(p).sub ? " &middot; " + esc(E.heading(p).sub) : "") + '<br><span class="muted">' +
        (p.where ? esc(p.where) + "<br>" : "") + (p.deadline ? "Deadline: " + esc(p.deadline) : "") + '</span>' + (p.statusNote ? '<div class="warn">' + esc(p.statusNote) + "</div>" : "") + '</div><div class="pct">' + s.pct + '%</div></div><div class="bar"><i style="width:' + s.pct + '%"></i></div>' +
        s.matched.map(function (m) { return '<span class="chip ok">' + esc(m) + "</span>"; }).join("") +
        s.missing.map(function (m) { return '<span class="chip no">' + esc(m) + "</span>"; }).join("") +
        (s.lowSignal ? '<div class="warn">Few skills found in this posting, so this score is rough. Paste the full posting text for a better match.</div>' : "") +
        '<div class="row"><button class="primary" data-i="' + i + '">Open kit</button><select data-s="' + i + '">' +
        ["To review", "Preparing", "Applied by me", "Skipped"].map(function (o) { return "<option" + (o === cur ? " selected" : "") + ">" + o + "</option>"; }).join("") + "</select></div>";
      out.appendChild(el);
    });
  }
  $("list").addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) openKit(+b.getAttribute("data-i")); });
  $("list").addEventListener("change", function (e) { var s = e.target.getAttribute("data-s"); if (s !== null) save(statusKey(state.rows[+s].p.id), e.target.value); });

  function opts() { return { availability: $("avail").value.trim(), country: $("country").value.trim() }; }
  function openKit(i) {
    var r = state.rows[i]; state.open = r;
    var hd = E.heading(r.p); $("dtitle").textContent = hd.title + (hd.sub ? " \u00b7 " + hd.sub : "");
    $("dmeta").innerHTML = "Match " + r.sc.pct + "%. " + (r.p.url ? '<a style="color:#e5384f" target="_blank" rel="noopener" href="' + esc(r.p.url) + '">Posting</a>' : "");
    $("cvout").innerHTML = E.tailoredCV(state.profile, r.p, r.sc);
    $("letterout").value = E.coverLetter(state.profile, r.p, r.sc, opts());
    var sh = $("sheetout"); sh.innerHTML = "";
    E.answerSheet(state.profile, r.p, r.sc, opts()).forEach(function (row) {
      var d = document.createElement("div"); d.className = "sheet" + (row.value === "[fill in]" ? " todo" : "");
      d.innerHTML = '<div class="l muted">' + esc(row.label) + '</div><div class="v">' + esc(row.value) + '</div><button class="ghost">Copy</button>';
      d.querySelector("button").onclick = function (ev) { copy(row.value, ev.target); };
      sh.appendChild(d);
    });
    $("detail").hidden = false; $("results").hidden = true; $("step1").hidden = true; $("step2").hidden = true; tab("cv"); window.scrollTo(0, 0);
  }
  function copy(text, btn) {
    var done = function () { var o = btn.textContent; btn.textContent = "Copied"; setTimeout(function () { btn.textContent = o; }, 1200); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done); else { var t = document.createElement("textarea"); document.body.appendChild(t); t.value = text; t.select(); document.execCommand("copy"); t.remove(); done(); }
  }
  function tab(n) {
    ["cv", "letter", "sheet"].forEach(function (k) { $("pane-" + k).hidden = k !== n; });
    Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) { b.classList.toggle("on", b.getAttribute("data-t") === n); });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".tab"), function (b) { b.onclick = function () { tab(b.getAttribute("data-t")); }; });
  $("close").onclick = function () { $("step1").hidden = false; $("step2").hidden = false; $("detail").hidden = true; $("results").hidden = false; render(); };
  $("print").onclick = function () { window.print(); };
  $("copyletter").onclick = function (e) { copy($("letterout").value, e.target); };
  var h = location.hash;
  if (h.indexOf("#demo") === 0) { $("sample").click(); $("run").click(); if (h !== "#demo") { var parts = h.split("-"); openKit(+parts[2] || 1); tab(parts[1]); } }
})();

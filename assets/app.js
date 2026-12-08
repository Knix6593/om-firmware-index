(function () {
  var D = (window.OM_DATA && window.OM_DATA.models) || [];
  var $ = function (id) { return document.getElementById(id); };
  var state = { mode: "all", q: "", maker: "", status: "" };
  var LABEL = { yes: "Yes", no: "No", mirror: "Mirror", untested: "Not tested" };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function readHash() {
    var p = new URLSearchParams(location.hash.slice(1));
    state.mode = p.get("mode") || "all";
    state.q = p.get("q") || "";
    state.maker = p.get("maker") || "";
    state.status = p.get("status") || "";
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.mode !== "all") p.set("mode", state.mode);
    if (state.q) p.set("q", state.q);
    if (state.maker) p.set("maker", state.maker);
    if (state.status) p.set("status", state.status);
    history.replaceState(null, "", "#" + p.toString());
  }
  function sync() {
    $("q").value = state.q;
    $("f-maker").value = state.maker;
    $("f-status").value = state.status;
    document.querySelectorAll("#modes button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.dataset.mode === state.mode ? "true" : "false");
    });
  }
  function match(r) {
    if (state.maker && r.maker !== state.maker) return false;
    if (state.status && r.status !== state.status) return false;
    if (state.q) {
      var hay = (r.name + " " + (r.model_id || "") + " " + r.filename + " " + r.series + " " + (r.year || "")).toLowerCase();
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) < 0) return false;
    }
    return true;
  }
  var cmp = {
    number: function (a, b) { return (a.number == null) - (b.number == null) || a.number - b.number || (a.maker || "").localeCompare(b.maker || ""); },
    id: function (a, b) { return (a.maker || "~").localeCompare(b.maker || "~") || cmp.number(a, b); },
    year: function (a, b) { return (a.year == null) - (b.year == null) || a.year - b.year || cmp.number(a, b); }
  };
  function groupKey(r) {
    if (state.mode === "series") return r.series;
    if (state.mode === "year") return r.year == null ? "Year unknown" : String(r.year);
    if (state.mode === "id") return r.maker || "Unknown maker";
    if (state.mode === "number") return null;
    return null;
  }
  function row(r) {
    var info = r.info_page ? '<a href="' + esc(r.info_page) + '" rel="noopener">page</a>' : "—";
    return "<tr><td>" + esc(r.name) + '<div class="src">' + esc(r.source) + "</div></td><td>" + (r.year || "—") +
      "</td><td>" + (r.model_id ? "<code>" + esc(r.model_id) + "</code>" : "Unknown") +
      "</td><td>" + esc(r.version || "—") + (r.version_inferred ? " <span title='inferred'>*</span>" : "") +
      '</td><td><span class="b ' + r.status + '">' + LABEL[r.status] + (r.status_set_by_author ? " §" : "") + "</span></td><td>" +
      (r.filename ? "<code>" + esc(r.filename) + "</code>" : "—") + "</td><td>" + info + "</td></tr>";
  }
  var HEAD = "<thead><tr><th>Model</th><th>Year</th><th>Identifier</th><th>Version</th><th>Download</th><th>Filename</th><th>Info</th></tr></thead>";
  function render() {
    var rows = D.filter(match);
    if (state.mode === "series") rows.sort(function (a, b) { return D.indexOf(a) - D.indexOf(b); });
    else if (state.mode === "year") rows.sort(cmp.year);
    else if (state.mode === "id") rows.sort(cmp.id);
    else if (state.mode === "number") rows.sort(cmp.number);
    $("count").textContent = rows.length + " of " + D.length + " models shown.";
    if (!rows.length) { $("results").innerHTML = '<p class="empty">No models match.</p>'; return; }
    var out = "", cur, open = false;
    rows.forEach(function (r) {
      var k = groupKey(r);
      if (k !== cur || !open) {
        if (open) out += "</tbody></table></div>";
        if (k !== null) out += "<h2>" + esc(k) + "</h2>";
        out += '<div class="tw"><table>' + HEAD + "<tbody>";
        open = true; cur = k;
      }
      out += row(r);
    });
    $("results").innerHTML = out + "</tbody></table></div>";
  }
  function update() { sync(); writeHash(); render(); }

  $("q").addEventListener("input", function (e) { state.q = e.target.value; update(); });
  $("f-maker").addEventListener("change", function (e) { state.maker = e.target.value; update(); });
  $("f-status").addEventListener("change", function (e) { state.status = e.target.value; update(); });
  $("modes").addEventListener("click", function (e) {
    var m = e.target.dataset && e.target.dataset.mode;
    if (m) { state.mode = m; update(); }
  });
  window.addEventListener("hashchange", function () { readHash(); sync(); render(); });
  readHash(); sync(); render();
})();

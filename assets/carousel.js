(function () {
  var root = document.getElementById("carousel");
  if (!root) return;
  var track = root.querySelector(".car-track");
  var slides = Array.prototype.slice.call(track.querySelectorAll(".slide"));
  var dotsEl = root.querySelector(".car-dots");
  var prev = root.querySelector(".prev");
  var next = root.querySelector(".next");

  slides.forEach(function (_, i) {
    var d = document.createElement("button");
    d.type = "button";
    d.setAttribute("role", "tab");
    d.setAttribute("aria-label", "Camera " + (i + 1) + " of " + slides.length);
    d.addEventListener("click", function () { goTo(i); });
    dotsEl.appendChild(d);
  });
  var dots = Array.prototype.slice.call(dotsEl.children);
  var idx = 0, suppressUntil = 0;

  function fromScroll() {
    var left = track.scrollLeft, best = 0, bestDist = Infinity;
    slides.forEach(function (s, i) {
      var dist = Math.abs(s.offsetLeft - track.offsetLeft - left);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    return best;
  }
  function setActive(i) {
    idx = i;
    dots.forEach(function (d, j) { d.setAttribute("aria-selected", j === i ? "true" : "false"); });
  }
  function goTo(i) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    setActive(i);
    suppressUntil = Date.now() + 600;
    track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: "smooth" });
  }

  prev.addEventListener("click", function () { goTo(idx - 1); });
  next.addEventListener("click", function () { goTo(idx + 1); });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { goTo(idx + 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { goTo(idx - 1); e.preventDefault(); }
  });
  var tick = null;
  track.addEventListener("scroll", function () {
    clearTimeout(tick);
    tick = setTimeout(function () {
      if (Date.now() < suppressUntil) return;
      setActive(fromScroll());
    }, 100);
  });
  setActive(0);
})();

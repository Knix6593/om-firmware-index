(function () {
  var track = document.getElementById("carousel");
  if (!track) return;

  var items = Array.prototype.slice.call(track.children);
  if (!items.length) return;

  // Shuffle order on each load so the showcase is freshly ordered.
  for (var i = items.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }

  // Build one full set (repeated if needed so it exceeds wide viewports),
  // then duplicate it once so translating -50% loops seamlessly.
  track.innerHTML = "";
  var minPerHalf = Math.max(items.length, 6);
  var half = [];
  while (half.length < minPerHalf) {
    items.forEach(function (item) {
      if (half.length < minPerHalf) half.push(item.cloneNode(true));
    });
  }

  half.forEach(function (node) {
    track.appendChild(node);
  });
  half.forEach(function (node) {
    var clone = node.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });

  // Scale duration gently with item count (~7s per item).
  track.style.setProperty("--strip-duration", (half.length * 7) + "s");
  track.classList.add("is-ready");

  // Hover popover for cameras with key specs / headline highlights.
  var pop = document.getElementById("camera-popover");
  if (!pop) return;

  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  var activeItem = null;

  function positionPopover(item) {
    var r = item.getBoundingClientRect();
    var pw = pop.offsetWidth || 300;
    var ph = pop.offsetHeight || 110;
    var left = r.left + r.width / 2 - pw / 2;
    left = Math.max(12, Math.min(window.innerWidth - pw - 12, left));
    var top = r.bottom + 10;
    if (top + ph > window.innerHeight - 12) {
      top = Math.max(12, r.top - ph - 10);
    }
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(top) + "px";
  }

  function showPopover(item) {
    var specs = item.getAttribute("data-specs");
    var highlight = item.getAttribute("data-highlight");
    if (!specs && !highlight) {
      hidePopover();
      return;
    }
    activeItem = item;
    var nameEl = item.querySelector("figcaption b");
    var metaEl = item.querySelector("figcaption span");
    var name = nameEl ? nameEl.textContent : "";
    var meta = metaEl ? metaEl.textContent : "";
    pop.innerHTML =
      '<div class="cam-popover-head"><b>' + esc(name) + "</b><span>" + esc(meta) + "</span></div>" +
      (specs ? '<div class="cam-popover-specs">' + esc(specs) + "</div>" : "") +
      (highlight ? '<p class="cam-popover-note">' + esc(highlight) + "</p>" : "");
    pop.hidden = false;
    positionPopover(item);
    pop.classList.add("is-open");
  }

  function hidePopover() {
    activeItem = null;
    pop.classList.remove("is-open");
    pop.hidden = true;
  }

  track.addEventListener("mouseover", function (e) {
    var item = e.target.closest(".strip-item");
    if (!item || item === activeItem) return;
    showPopover(item);
  });

  track.addEventListener("mouseleave", function () {
    hidePopover();
  });

  window.addEventListener("scroll", function () {
    if (activeItem) positionPopover(activeItem);
  }, { passive: true });
})();

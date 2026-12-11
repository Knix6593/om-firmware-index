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
})();

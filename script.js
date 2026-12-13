// TimeTwinn: the small things under the first screen. One line of real local times in three of the
// cities on the globe, her tagline rising in as it comes into view, and the year in the footer.
(function () {
  "use strict";

  var CITIES = [["Toronto", "America/Toronto"], ["Accra", "Africa/Accra"], ["Sydney", "Australia/Sydney"]];
  var nowLine = document.querySelector(".now");

  function clock(h, m) { return ((h % 12) || 12) + ":" + (m < 10 ? "0" : "") + m + " " + (h < 12 ? "AM" : "PM"); }
  function partsIn(tz, d) {
    var o = {};
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hourCycle: "h23", weekday: "long" })
      .formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return { time: clock(parseInt(o.hour, 10) % 24, parseInt(o.minute, 10)), weekday: o.weekday };
  }
  function render() {
    if (!nowLine) return;
    var now = new Date(), mine = now.toLocaleDateString("en-US", { weekday: "long" });
    var bits = CITIES.map(function (c) {
      var p = partsIn(c[1], now), day = p.weekday !== mine ? " on " + p.weekday : "";
      return "<b>" + p.time + day + "</b> in " + c[0];
    });
    nowLine.innerHTML = "Right now it's " + bits[0] + ", " + bits[1] + " and " + bits[2] + ".";
  }
  render();
  (function tick() { setTimeout(function () { render(); tick(); }, 60000 - Date.now() % 60000 + 50); })();

  // Her tagline rises in when it comes into view.
  var tag = document.querySelector(".tagline");
  var parts = tag.querySelectorAll(".tag-line, .support");
  if ("IntersectionObserver" in window) {
    parts.forEach(function (p, i) { p.classList.add("reveal"); p.style.transitionDelay = (i * 140) + "ms"; });
    new IntersectionObserver(function (es, ob) {
      es.forEach(function (e) {
        if (e.isIntersecting) { parts.forEach(function (p) { p.classList.add("in"); }); tag.classList.add("seen"); ob.disconnect(); }
      });
    }, { threshold: 0 }).observe(tag);
  } else { tag.classList.add("seen"); }

  var yr = document.querySelector(".year"); if (yr) yr.textContent = new Date().getFullYear();
})();

// TimeTwinn: paints the Daylight sky for the visitor's own hour. Loaded in <head> so the
// first paint already has the right sky; script.js calls it again as the hour moves.
(function () {
  "use strict";
  // Daylight sky: hour -> [top, bottom], blended between the listed hours.
  var SKY = [
    [0, "#0D1A33", "#22365E"],
    [4.5, "#16264A", "#2C3F6E"],
    [6, "#3D4F86", "#F7A48A"],
    [7.5, "#FFC9A3", "#FFF1E0"],
    [9, "#BFE2FF", "#FFF6EA"],
    [15.5, "#BFE2FF", "#FFF6EA"],
    [17.5, "#FFB35C", "#FFE6C2"],
    [19, "#E8706A", "#F6B48F"],
    [20.5, "#36487E", "#5B5F95"],
    [22, "#0D1A33", "#22365E"],
    [24, "#0D1A33", "#22365E"]
  ];

  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function toHex(rgb) { return "#" + rgb.map(function (v) { return ("0" + Math.round(v).toString(16)).slice(-2); }).join(""); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return toHex(a.map(function (v, i) { return v + (b[i] - v) * t; })); }
  function lum(c) {
    return hex(c).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); })
      .reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0);
  }
  function skyAt(h) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (h >= a[0] && h <= b[0]) {
        var t = (h - a[0]) / (b[0] - a[0] || 1);
        t = t * t * (3 - 2 * t);
        return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
      }
    }
    return [SKY[0][1], SKY[0][2]];
  }

  window.TimeTwinnSky = function (now) {
    var root = document.documentElement;
    var h = now.getHours() + now.getMinutes() / 60, sky = skyAt(h);
    root.style.setProperty("--sky-top", sky[0]);
    root.style.setProperty("--sky-bottom", sky[1]);
    var night = lum(sky[0]) < 0.42;
    root.classList.toggle("night", night);
    var a = (h - 12) / 24 * 2 * Math.PI;
    root.style.setProperty("--glow-x", (50 + Math.sin(a) * 30) + "%");
    root.style.setProperty("--glow-y", (night ? -30 : -10 - Math.cos(a) * 10) + "%");
    root.style.setProperty("--glow", night ? "rgba(140, 160, 255, .22)" : "rgba(255, 236, 190, .75)");
  };
  window.TimeTwinnSky(new Date());
})();

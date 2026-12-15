// Product analytics for timetwinn.app: the same PostHog project as the apps, so a visitor's path from this site into
// the app reads as one story. Every page loads this file. It starts only on timetwinn.app (never on a preview copy),
// and only after the page has finished loading, so it never slows the first screen: the PostHog library
// (vendor/posthog/, version 1.461.0, its "no-external" build, which loads nothing from elsewhere) comes in at idle.
// Pages report their own moments through ttTrack(name, props); calls made before the library is ready wait in a queue.
(function () {
  "use strict";
  var queue = [];
  window.ttTrack = function (name, props) { queue.push([name, props || {}]); };
  if (location.hostname !== "timetwinn.app" && location.hostname !== "www.timetwinn.app") return;

  // The public project key: it can only send events (the apps carry the same one).
  var KEY = "phc_BJzBkJqDqQVuCQzabN7kdnxCLaiZzUJeHLP93d65HkFZ";
  function start() {
    var s = document.createElement("script");
    s.src = "/vendor/posthog/posthog-1.461.0.js";
    s.async = true;
    s.onload = function () {
      if (!window.posthog || !window.posthog.init) return;
      // init can hand back a new instance in place of the loader's object, so the one it returns (or the one it
      // leaves on window) is the one that sends.
      var made = window.posthog.init(KEY, {
        api_host: "https://us.i.posthog.com",
        capture_pageview: true,
        capture_pageleave: true,
        // Recordings show the visit as the visitor saw it; only password fields are hidden.
        session_recording: { maskAllInputs: false, maskInputOptions: { password: true } },
        respect_dnt: true
      });
      var ph = made && made.capture ? made : window.posthog;
      // Automated browsers (our own checks, crawlers) are test traffic, as the apps mark theirs.
      ph.register({ platform: "web", environment: "production", site: "timetwinn.app", is_test: navigator.webdriver === true });
      window.ttTrack = function (name, props) { ph.capture(name, props || {}); };
      queue.forEach(function (q) { ph.capture(q[0], q[1]); });
      queue = [];
    };
    document.head.appendChild(s);
  }
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(start, { timeout: 3000 }); }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);
})();

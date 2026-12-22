// Product analytics for timetwinn.app: the same PostHog project as the apps, so a visitor's path from this site into
// the app reads as one story. Every page loads this file. It starts only on timetwinn.app (never on a preview copy),
// and only after the page has finished loading, so it never slows the first screen: the PostHog library
// (vendor/posthog/, version 1.461.0, its "no-external" build, which loads nothing from elsewhere) comes in at idle.
// Pages report their own moments through ttTrack(name, props); calls made before the library is ready wait in a queue.
(function () {
  "use strict";
  var queue = [];
  window.ttTrack = function (name, props, how) { queue.push([name, props || {}, how]); };
  if (location.hostname !== "timetwinn.app" && location.hostname !== "www.timetwinn.app") return;

  // An invite link's address holds the inviter's code (timetwinn.app/i/<code>), and a code leads to their account. The
  // page needs it, analytics does not, so it is taken out of everything sent, from any page: the address, where the
  // session began, the links a recording holds, and Google Play's referrer. /i/<code> is sent as /i/ (timetwinn#417).
  // A code is 8 letters and digits of its own alphabet, matched as such so the page's own files (/i/style.css) stay whole;
  // the slashes may be escaped or encoded where an address sits inside another.
  var CODES = [
    [/((?:\\?\/|%(?:25)*2F)i(?:\\?\/|%(?:25)*2F)+)[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}(?![a-z0-9])\/?/gi, "$1"],
    [/(tt_invite(?:=|%(?:25)*3D))[a-z0-9]+/gi, "$1"]
  ];
  function withoutCodes(v, depth) {
    if (typeof v === "string") {
      CODES.forEach(function (c) { v = v.replace(c[0], c[1]); });
      return v;
    }
    if (!v || typeof v !== "object" || depth > 400) return v;
    Object.keys(v).forEach(function (k) {
      var clean = withoutCodes(v[k], depth + 1), key = Array.isArray(v) ? k : withoutCodes(k, 0);
      if (key !== k) delete v[k];
      if (key !== k || clean !== v[k]) v[key] = clean;
    });
    return v;
  }

  // A page where nothing moves makes a recording that holds the page and no length, so how long it was read is sent on its
  // own: the library's page-leave event goes only when a page closes, which a phone often skips. Each time the page leaves
  // the screen, `page_left` says how many seconds it was on it and how far down the visitor got, as a percent of the page:
  // 100 is the end. Coming back starts a new count of seconds. Under a second is not a read. No text and nothing typed is
  // in it, and it goes the way of every event here: never from a visitor who opted out (Do Not Track or Global Privacy
  // Control).
  var since = null, deepest = 0;   // when this look began; the lowest point of the page seen, in pixels
  function deeper() { deepest = Math.max(deepest, window.scrollY + window.innerHeight); }
  function shown() { if (since === null) { since = performance.now(); deeper(); } }
  function left() {
    if (since === null) return;
    var ms = performance.now() - since;
    since = null;
    deeper();
    // Against the page's height now, since pictures can make it grow after it opens.
    var percent = Math.min(100, Math.round(deepest / Math.max(document.documentElement.scrollHeight, window.innerHeight) * 100));
    // sendBeacon outlives the page; an ordinary request is dropped when the browser goes to the background.
    if (ms >= 1000) window.ttTrack("page_left", { seconds: Math.round(ms / 1000), read_to_percent: percent }, { transport: "sendBeacon", send_instantly: true });
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") shown(); else left(); });
  window.addEventListener("pagehide", left);   // Safari can leave a page without the change above
  window.addEventListener("pageshow", function () { if (document.visibilityState === "visible") shown(); });
  window.addEventListener("scroll", deeper, { passive: true });
  if (document.visibilityState === "visible") shown();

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
        before_send: function (event) { return event && withoutCodes(event, 0); },
        // The site asks for no feature flags, and that request carries the first address seen without passing before_send.
        advanced_disable_feature_flags: true,
        // Recordings show the visit as the visitor saw it; only password fields are hidden. On an invite's page the
        // recording is not packed piece by piece, so before_send can read it (it still travels compressed).
        session_recording: {
          maskAllInputs: false, maskInputOptions: { password: true },
          compress_events: !/^\/i\//.test(location.pathname)
        },
        respect_dnt: true,
        // From posthog-js 1.410.10 a new recording is held until the visitor taps, types, scrolls or moves the mouse, and
        // sent only if the page-close event fires, which an iPhone often skips when someone switches apps, so a phone
        // visit that only reads was often never stored (timetwinn#389). Starting it here sends it from the first seconds,
        // once the page is on screen. A visitor who opted out (Do Not Track or Global Privacy Control) is never recorded,
        // and neither is an automated browser (our own checks), as before. `sampling: true` overrides only a sample rate,
        // and the project sets none (its served replay settings, read 2026-12-20: sampleRate null, no triggers).
        loaded: function (inst) {
          if (navigator.webdriver === true || inst.has_opted_out_capturing()) return;
          function begin() {
            if (document.visibilityState !== "visible" || inst.has_opted_out_capturing()) return false;
            inst.startSessionRecording({ sampling: true });
            return true;
          }
          if (!begin()) {
            document.addEventListener("visibilitychange", function shown() {
              if (begin()) document.removeEventListener("visibilitychange", shown);
            });
          }
        }
      });
      var ph = made && made.capture ? made : window.posthog;
      // Automated browsers (our own checks, crawlers) are test traffic, as the apps mark theirs.
      ph.register({ platform: "web", environment: "production", site: "timetwinn.app", is_test: navigator.webdriver === true });
      window.ttTrack = function (name, props, how) { ph.capture(name, props || {}, how); };
      queue.forEach(function (q) { ph.capture(q[0], q[1], q[2]); });
      queue = [];
    };
    document.head.appendChild(s);
  }
  function later() { (window.requestIdleCallback || function (f) { setTimeout(f, 1); })(start, { timeout: 3000 }); }
  if (document.readyState === "complete") later(); else window.addEventListener("load", later);
})();

// An invite link's page (timetwinn#94): https://timetwinn.app/i/<code>. Where TimeTwinn is installed the link opens
// the app itself and this page never shows. Here: "Get TimeTwinn" (the testers' page while TimeTwinn is in testing),
// on Android Google Play with the code in its install referrer, and "Open it here" (timetwinn://i/<code>) for someone
// who installed it first. The code is the inviter's and leads to their account, so it stays on this page and in those
// links. The page sends analytics the visit and a recording of it, with the code taken out (/analytics.js): the address
// goes as /i/.
(function () {
  "use strict";
  // GitHub Pages answers every address it has no file for with /404.html, which is this page: an invite link
  // (/i/<code>) stays here, and any other missing address goes to the home page. This runs in the page's head, before
  // anything is drawn, and hides the page meanwhile, so that address never shows the invite first (timetwinn#369).
  if (!/^\/i(\/|$)/.test(location.pathname)) { document.documentElement.style.visibility = "hidden"; location.replace("/"); return; }
  var ALPHABET = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;
  var PLAY_ID = "com.elevationmobile.preview.timetwinn";
  var m = location.pathname.match(/^\/i\/([^\/]+)\/?$/);
  var code = m ? decodeURIComponent(m[1]).toUpperCase() : "";
  // The rest needs the page's links, so it waits until the page has been read ("interactive"), not for the deferred
  // analytics script, so the rows below show with the page.
  if (document.readyState === "loading") {
    document.addEventListener("readystatechange", function once() {
      document.removeEventListener("readystatechange", once);
      show();
    });
  } else show();
  function show() {
    if (window.TimeTwinnSky) window.TimeTwinnSky(new Date());
    document.documentElement.classList.add("ready");
    if (!ALPHABET.test(code)) return;
    var android = /Android/i.test(navigator.userAgent);
    var open = document.getElementById("open");
    open.href = "timetwinn://i/" + code;
    document.getElementById("open-row").hidden = false;
    if (android) {
      document.getElementById("play").href = "https://play.google.com/store/apps/details?id=" + PLAY_ID +
        "&referrer=" + encodeURIComponent("utm_source=timetwinn.app&tt_invite=" + code);
      document.getElementById("play-row").hidden = false;
    }
  }
})();

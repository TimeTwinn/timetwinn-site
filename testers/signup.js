// TimeTwinn first testers: the sign-up.
// One anonymous Supabase session per visit (kept for a retry), then join_testers, which
// answers "added" or "already" and reads nothing back. What someone typed is never cleared
// by a failure.
(function () {
  "use strict";
  var cfg = window.TIMETWINN_SIGNUP || {};
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var form = $("form"), go = $("go"), problem = $("problem"), nextLine = $("next-line");
  var nameIn = $("first_name"), emailIn = $("email");
  var token = null, sending = false, started = false;
  // The form's moments, for the site's analytics (analytics.js): someone starts typing, sends, is refused or gets in.
  function track(name, props) { if (window.ttTrack) window.ttTrack(name, props); }
  // Our hosted copy is the preview Patricia looks at: its host may not call her Supabase, so
  // it says so, and a press shows the next screens without sending anything.
  var preview = /(^|\.)elevationmobile\.app$/.test(location.hostname) || /[?&]preview\b/.test(location.search);
  if (preview) {
    var note = document.createElement("p");
    note.className = "preview-note";
    note.innerHTML = "<b>Preview.</b> Nothing you type here is sent. Sign-ups open on timetwinn.app/testers.";
    $("sheet").insertBefore(note, $("sheet").firstChild);
  }

  // The sky follows the clock, minute by minute.
  document.documentElement.classList.add("ready");
  var nowTime = $("now-time");
  function tick() {
    var d = new Date();
    if (window.TimeTwinnSky) window.TimeTwinnSky(d);
    nowTime.innerHTML = "<b>" + d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + "</b>";
  }
  tick();
  setTimeout(function () { tick(); setInterval(tick, 60000); }, (60 - new Date().getSeconds()) * 1000);

  // Android testers let themselves in: her open Google group (anyone can join) is the closed test's tester list,
  // so joining it, then Play's closed-testing opt-in, opens the app's Play listing to that Google account.
  var TESTER_GROUP = "https://groups.google.com/g/pfuglo1";
  var PLAY_OPT_IN = "https://play.google.com/apps/testing/com.elevationmobile.preview.timetwinn";
  var PLAY_LISTING = "https://play.google.com/store/apps/details?id=com.elevationmobile.preview.timetwinn";
  // TestFlight's public invite for TimeTwinn's tester group (up to 100 people), and TestFlight itself on the App Store.
  var TESTFLIGHT_JOIN = "https://testflight.apple.com/join/4vxW3rvv";
  var TESTFLIGHT_APP = "https://apps.apple.com/app/testflight/id899247664";

  var NEXT = {
    android: "<b>Android:</b> you join our tester group, then get the app from Google Play.",
    iphone: "<b>iPhone:</b> the app comes through Apple's TestFlight, right away."
  };

  function phone() {
    var c = form.querySelector('input[name="phone"]:checked');
    return c ? c.value : "";
  }
  form.addEventListener("change", function (e) {
    if (e.target.name === "phone") {
      nextLine.innerHTML = NEXT[e.target.value];
      $("email-android").hidden = e.target.value !== "android";
      mark("phone", true);
    }
  });

  function mark(field, ok) {
    var hint = $(field + "-hint");
    var box = field === "phone" ? hint.parentNode : $(field).parentNode;
    hint.hidden = ok;
    box.classList.toggle("bad", !ok);
    if (field !== "phone") {
      $(field).setAttribute("aria-invalid", ok ? "false" : "true");
      if (ok) $(field).removeAttribute("aria-describedby"); else $(field).setAttribute("aria-describedby", field + "-hint");
    }
  }
  // The same rules as join_testers: a name of 1 to 60 characters, an email x@y.z of 3 to 254.
  function nameOk() { var v = nameIn.value.trim(); return v.length >= 1 && v.length <= 60; }
  function emailOk() { var v = emailIn.value.trim(); return v.length >= 3 && v.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  nameIn.addEventListener("blur", function () { if (nameIn.value) mark("first_name", nameOk()); });
  emailIn.addEventListener("blur", function () { if (emailIn.value) mark("email", emailOk()); });
  form.addEventListener("input", function () { if (!started) { started = true; track("tester_form_started"); } });
  nameIn.addEventListener("input", function () { if (nameOk()) mark("first_name", true); });
  emailIn.addEventListener("input", function () { if (emailOk()) mark("email", true); });
  nameIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); emailIn.focus(); } });

  var lastStatus = null;
  function say(text) {
    problem.textContent = text; problem.hidden = !text;
    if (text) track("tester_form_failed", { shown: text, status: lastStatus });
  }
  function busy(on) {
    sending = on;
    go.setAttribute("aria-busy", on ? "true" : "false");
    go.querySelector(".go-label").textContent = on ? "Sending…" : "Count me in";
  }

  function post(path, body, bearer) {
    return fetch(cfg.url + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": cfg.anonKey, "Authorization": "Bearer " + bearer },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.text().then(function (t) {
        var data = null; try { data = t ? JSON.parse(t) : null; } catch (e) { data = t; }
        return { status: r.status, data: data };
      });
    });
  }
  function session() {
    if (token) return Promise.resolve(token);
    return post("/auth/v1/signup", {}, cfg.anonKey).then(function (r) {
      if (r.status === 200 && r.data && r.data.access_token) { token = r.data.access_token; return token; }
      var err = new Error("session"); err.status = r.status; throw err;
    });
  }
  function join(row, again) {
    return session().then(function (t) {
      return post("/rest/v1/rpc/join_testers", row, t).then(function (r) {
        if (r.status === 401 && !again) { token = null; return join(row, true); }
        return r;
      });
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    say("");
    var okName = nameOk(), okEmail = emailOk(), p = phone();
    mark("first_name", okName); mark("email", okEmail); mark("phone", !!p);
    if (!okName || !okEmail || !p) track("tester_form_incomplete", { name_ok: okName, email_ok: okEmail, phone_chosen: !!p });
    if (!okName) { nameIn.focus(); return; }
    if (!okEmail) { emailIn.focus(); return; }
    if (!p) { form.querySelector('input[name="phone"]').focus(); return; }

    var row = { first_name: nameIn.value.trim(), email: emailIn.value.trim().toLowerCase(), phone: p };
    if (preview) return done(row, false);
    busy(true);
    lastStatus = null;
    track("tester_form_submitted", { phone: p });
    join(row).then(function (r) {
      busy(false);
      lastStatus = r.status;
      if (r.status === 200 && (r.data === "added" || r.data === "already")) return done(row, r.data === "already");
      if (r.status === 429) return say("Lots of people are signing up right now. Please try again in a moment.");
      if (r.status === 400 && r.data && r.data.code === "23514") {
        mark("first_name", false); mark("email", false);
        return say("Please check your name and email, then try again.");
      }
      say("That didn't go through. Please try again in a moment.");
    }, function (err) {
      busy(false);
      lastStatus = (err && err.status) || "network";
      if (err && err.status === 429) return say("Lots of people are signing up right now. Please try again in a moment.");
      say("That didn't go through. Please check your connection and try again.");
    });
  });

  function el(tag, html, i) { var n = document.createElement(tag); n.innerHTML = html; if (i != null) n.style.setProperty("--i", i); return n; }
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }

  function done(row, already) {
    if (!preview) track("tester_form_done", { phone: row.phone, already: !!already });
    // An email breaks only after its @ and before its dots, never mid-word.
    var name = esc(row.first_name), email = esc(row.email).replace(/@/g, "@<wbr>").replace(/\./g, "<wbr>.");
    $("done-eyebrow").textContent = already ? "Already on the list" : "You're in";
    $("done-title").innerHTML = already ? "You're already on the list, " + name + "." : "You're in, " + name + "!";
    $("done-lead").innerHTML = already
      ? (row.phone === "android"
        ? "We have <b>" + email + "</b>. If you don't have the app yet, these steps bring it to your phone."
        : "We have <b>" + email + "</b>, so there's nothing more to do. Your invite goes there.")
      : "Thank you for being one of the first. Here's what happens next.";
    var steps = row.phone === "android" ? [
      "On your Android phone, signed in with the Google account your Play Store uses, open <a href=\"" + TESTER_GROUP + "\">TimeTwinn's tester group</a> and tap <b>Join group</b>.",
      "Then open <a href=\"" + PLAY_OPT_IN + "\">TimeTwinn's tester page on Google Play</a> and tap <b>Become a tester</b>.",
      "Then tap <a href=\"" + PLAY_LISTING + "\">Download it on Google Play</a>. <b>TimeTwinn Preview</b> installs and updates like any app from Google Play."
    ] : [
      "On your iPhone, install <a href=\"" + TESTFLIGHT_APP + "\">TestFlight</a> from the App Store, if you don't have it.",
      "Open <a href=\"" + TESTFLIGHT_JOIN + "\">TimeTwinn's TestFlight invite</a> and tap <b>Accept</b>, then <b>Install</b>.",
      "<b>TimeTwinn Preview</b> is on your home screen. Updates arrive in TestFlight."
    ];
    var list = $("done-steps"); list.innerHTML = "";
    steps.forEach(function (s, i) { list.appendChild(el("li", s, i)); });

    $("view-form").hidden = true;
    var view = $("view-done"); view.hidden = false;
    document.documentElement.classList.add("joined");
    view.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    if (!already) burst();
  }

  // A burst of her mark's colours from the mark: a rare moment, so it celebrates.
  function burst() {
    if (reduce) return;
    var c = $("burst"), ctx = c.getContext && c.getContext("2d");
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; ctx.scale(dpr, dpr);
    var m = document.querySelector(".hero-mark").getBoundingClientRect();
    var ox = m.left + m.width / 2, oy = Math.max(m.top + m.height / 2, 80);
    var colours = ["#a861d6", "#f24a71", "#f28a4f", "#f2695b", "#FFB000", "#fec34a"];
    var parts = [];
    for (var i = 0; i < 90; i++) {
      var a = (i / 90) * Math.PI * 2 + Math.random() * .2, v = 4 + Math.random() * 7;
      parts.push({ x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 2 + Math.random() * 3.5,
        c: colours[i % colours.length], strip: i % 3 === 0, rot: Math.random() * 6, spin: (Math.random() - .5) * .3 });
    }
    var t0 = performance.now();
    (function frame(t) {
      var k = (t - t0) / 1600;
      ctx.clearRect(0, 0, w, h);
      if (k >= 1) return;
      ctx.globalAlpha = 1 - k * k;
      parts.forEach(function (p) {
        p.vx *= .985; p.vy = p.vy * .985 + .18; p.x += p.vx; p.y += p.vy; p.rot += p.spin;
        ctx.fillStyle = p.c;
        if (p.strip) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r * 1.6, -p.r * .5, p.r * 3.2, p.r); ctx.restore(); }
        else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); }
      });
      requestAnimationFrame(frame);
    })(t0);
  }
})();

// TimeTwinn: the first screen. Fireworks in her logo's colours over a globe of lights that turns
// slowly; real people's photos sit on it in their cities, and every few seconds two of them who
// share a birthday find each other: a light arc joins them, a firework bursts, they say hello.
// The photos are real (img/people/LICENSES.md); names, cities and birthdays are made up for the idea.
// One loop draws everything, sleeps when the stage is off screen or the tab is hidden, and draws one
// still, lit globe when the visitor asks for less motion.
(function () {
  "use strict";

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sky = document.querySelector(".sky");
  var fwCanvas = document.querySelector(".fireworks");
  var gCanvas = document.querySelector(".globe-canvas");
  var globeEl = document.querySelector(".globe");
  var peopleEl = document.querySelector(".people");
  var card = document.querySelector(".twin-card");
  var sheet = document.querySelector(".sheet");
  if (!fwCanvas || !gCanvas) return;

  var PALETTE = ["#A861D6", "#F24A71", "#F28A4F", "#F2695B", "#FEC34A", "#FFB000", "#FFF1D6"];
  var RINGS = ["#FEC34A", "#F24A71", "#A861D6", "#F28A4F"];

  // People: real photos, made-up first names, real cities. Each pair shares a birthday.
  var PEOPLE = {
    kwame: ["Kwame", "Accra", 5.6, -0.2],
    maya: ["Maya", "Toronto", 43.7, -79.4],
    luz: ["Luz", "Bogotá", 4.7, -74.1],
    leo: ["Leo", "Madrid", 40.4, -3.7],
    tunde: ["Tunde", "Cape Town", -33.9, 18.4],
    nethmi: ["Nethmi", "Colombo", 6.9, 79.9],
    jonas: ["Jonas", "Stockholm", 59.3, 18.1],
    arjun: ["Arjun", "Sydney", -33.9, 151.2],
    rafi: ["Rafi", "Dhaka", 23.8, 90.4],
    sofia: ["Sofia", "Rome", 41.9, 12.5],
    ananya: ["Ananya", "Mumbai", 19.1, 72.9],
    yasmin: ["Yasmin", "Cairo", 30.0, 31.2]
  };
  var PAIRS = [
    ["kwame", "maya", "14 March", "Happy birthday, twin!"],
    ["rafi", "sofia", "9 November", "Same day, same cake?"],
    ["luz", "leo", "2 August", "¡Feliz cumpleaños, twin!"],
    ["jonas", "yasmin", "17 May", "A whole year of us!"],
    ["tunde", "nethmi", "21 June", "Happy birthday from Cape Town!"],
    ["ananya", "arjun", "30 January", "Found you, twin!"]
  ];

  // Land, as dots: one bit per cell on rows 2 degrees apart (Natural Earth, public domain).
  var LAND = "AAAAADQAAH6AAMAfAQAA9AOAAAAcHwA4AoA5PgDiDwDAOB4g1P8P/k/FBzjw///7/2cOwPf//7/+/3uGwff////j/z+IAWD/////D///YRAA7v///58Bw//hAQA4////PwgA4P/xAICY////fxhAAP+/HwAY+P///w8MAAD/vz8AUP//////QwAA4P//BwDw//////8HAAAA/v9LAAD///////8AAACA//9HAAD+v/////8FAAAA+P9/AADA93X+//9/AQAAAPz/PwAA4NGD+f///xgAAACA//8HAAA4+v75//9/CAAAAAD//wcAAPBA/ef//z9CAAAAAOD//wAAABwD/vP//38iAAAAAMD//wAAAOAPwP/////oAQAAAAD4/wcAAAD+A/j///9/CAAAAAAA6P8DAAAA/t///////wEAAAAAAAB/EAAAAPD//7////8/AAAAAAAA0A8UAAAA/v+/n////w8AAAAAAAAADwAAAAD8///+gv//vwAAAAAAAADwgAAAAOD//7//4P//FwAAAAAAAAB4hAEAAPD//99/wJ+/AAAAAAAAAADwDBgAAOD//3//gB9+AQAAAAAAAAAAPwAAAAD////3A3jgBwYAAAAAAAAAAB8AAADg////HQAO8IMAAAAAAAAAAAAGAAAA+P///wAAB/hBAAAAAAAAAAAAgiMAAPD///8ZAAbAgQEAAAAAAAAAAPB/AADA////PwAYQAAAAAAAAAAAAAAA/gMAAPz///8AgAACIAAAAAAAAAAAAPD/AQDA4v//BwAANBgAAAAAAAAAAACA/x8AAAD4/x8AAIDCAQAAAAAAAAAAAPz/AQAAgP//AAAAGN8AAAAAAAAAAADg/38AAAD8/wcAAADjgQEAAAAAAAAAAPz/PwAAgP8/AAAAYG7WAQAAAAAAAADg//8PAAD4/wEAAAACBDwAAAAAAAAAAP7/fwAAgP8PAAAA4AHgQwAAAAAAAADw//8DAAD+fwAAAAAAARIAAAAAAAAAwP//AwAA+P8AAAAAAAAEAAAAAAAAAID//wMAAPj/EAAAAABwAgAAAAAAAACA//8AAAD+fwQAAACAnwEIAAAAAAAAwP8fAADA/+MAAAAA/DsAAAAAAAAAAPz/AAAA/g8DAAAA8P8AAAAAAAAAAPj/AQAA/A8HAAAA/P8DAAAAAAAAAPx/AAAA/IcBAACA//8BAAAAAAAAAP8DAADAfxAAAAD4/x8AAAAAAAAA/g8AAAD/AAAAAPD/HwAAAAAAAAD/AwAAgB8AAAAA/P8HAAAAAAAA8B8AAAD4AAAAAPD/HwAAAAAAAOAfAAAAeAAAAADw8AcAAAAAAAD4AQAAAAAAAAAAAT8AAAAAAADgBwAAAAAAAAAAADwAAAAAAAD4AAAAAAAAAAAAAAAQAAAAAMABAAAAAAAAAAAAAhAAAAAA4AAAAAAAAAAAACAAAAAAAIADAAAAAAAAAAAAMAAAAADgAAAAAAAAAAAAAAAAAADAAQAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  var ROWS = [3,9,16,22,28,34,40,47,53,59,65,70,76,82,87,93,98,103,108,113,118,123,127,132,136,140,144,147,151,154,157,160,163,166,168,170,172,174,175,177,178,179,179,180,180,180,180,179,179,178,177,175,174,172,170,168,166,163,160,157,154,151,147,144,140,136,132,127,123,118,113,108,103,98,93];
  // City lights: a few more real cities, so the globe glitters where people live.
  var LIGHTS = [[40.7,-74],[34,-118.2],[19.4,-99.1],[-23.5,-46.6],[-34.6,-58.4],[51.5,-0.1],[48.9,2.3],[55.8,37.6],
    [30,31.2],[-1.3,36.8],[-26.2,28],[25.2,55.3],[28.6,77.2],[31.2,121.5],[39.9,116.4],[35.7,139.7],[37.6,127],
    [1.35,103.8],[-6.2,106.8],[14.6,121],[-33.9,151.2],[-37.8,145],[41,28.9],[59.3,18.1],[45.5,-73.6],[41.9,-87.6],
    [-12,-77],[33.6,-7.6],[9,38.7],[13.7,100.5],[24.9,67],[35.7,51.4]];

  function vec(lat, lon) {
    var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
  }
  var dots = [], BUCKETS = [];
  for (var bk = 0; bk < 15; bk++) BUCKETS.push([]);
  (function () {
    var bin = atob(LAND), bit = 0, lat = 89;
    for (var r = 0; r < ROWS.length; r++, lat -= 2) {
      for (var i = 0; i < ROWS[r]; i++, bit++) {
        if (bin.charCodeAt(bit >> 3) & (1 << (bit & 7))) {
          var v = vec(lat, -180 + (i + .5) * 360 / ROWS[r]);
          var rnd = Math.random();
          dots.push({ v: v, ph: Math.random() * 6.283, sp: .6 + Math.random() * 1.6, c: rnd < .06 ? 2 : rnd < .12 ? 1 : 0 });
        }
      }
    }
  })();
  var lights = LIGHTS.map(function (l) { return { v: vec(l[0], l[1]), ph: Math.random() * 6.283 }; });

  // Sprites: soft glowing dots drawn once, stamped many times (fast on phones).
  function sprite(color, size, core) {
    var c = document.createElement("canvas"); c.width = c.height = size;
    var x = c.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, "#fff"); g.addColorStop(core, color); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
  }
  var DOT_SPR = [sprite("rgba(255,226,170,.9)", 16, .25), sprite("rgba(242,74,113,.9)", 16, .25), sprite("rgba(168,97,214,.95)", 16, .25)];
  var LIGHT_SPR = sprite("rgba(255,176,0,.85)", 40, .12);
  var SPARK_SPR = {};
  PALETTE.forEach(function (c) { SPARK_SPR[c] = sprite(c, 24, .2); });

  // Size ----------------------------------------------------------------
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var gx = gCanvas.getContext("2d"), fx = fwCanvas.getContext("2d");
  var PAD = .18, GS = 0, R = 0, FW = 0, FH = 0, fdpr = 1, body = null, halo = null;
  function size() {
    // The night reaches down to the words on paper (on phones) or to the end of the hero (wide).
    var wide = innerWidth >= 900;
    var bottom = wide ? document.querySelector(".hero").getBoundingClientRect().bottom : sheet.getBoundingClientRect().top + 40;
    sky.style.setProperty("--sky-h", Math.ceil(bottom + scrollY) + "px");
    GS = globeEl.clientWidth; R = GS * .4;
    gCanvas.width = gCanvas.height = Math.round(GS * (1 + 2 * PAD) * dpr);
    fdpr = Math.min(dpr, innerWidth > 1100 ? 1.25 : 1.75);
    FW = sky.clientWidth; FH = sky.clientHeight;
    fwCanvas.width = Math.round(FW * fdpr); fwCanvas.height = Math.round(FH * fdpr);
    // The globe's body and its glow are drawn once per size.
    body = document.createElement("canvas"); body.width = body.height = gCanvas.width;
    var b = body.getContext("2d"), s = gCanvas.width / 2, rr = R * dpr;
    var gl = b.createRadialGradient(s, s, rr * .9, s, s, rr * 1.28);
    gl.addColorStop(0, "rgba(120,150,255,.35)"); gl.addColorStop(.4, "rgba(242,74,113,.12)"); gl.addColorStop(1, "rgba(0,0,0,0)");
    b.fillStyle = gl; b.beginPath(); b.arc(s, s, rr * 1.3, 0, 7); b.fill();
    var sea = b.createRadialGradient(s - rr * .35, s - rr * .4, rr * .1, s, s, rr);
    sea.addColorStop(0, "#22407A"); sea.addColorStop(.6, "#12244A"); sea.addColorStop(1, "#0A1530");
    b.fillStyle = sea; b.beginPath(); b.arc(s, s, rr, 0, 7); b.fill();
    b.strokeStyle = "rgba(160,190,255,.45)"; b.lineWidth = 1.5 * dpr; b.stroke();
    halo = true;
  }

  // The globe --------------------------------------------------------------
  var TILT = 0.35;                        // leans the north toward us, where most people live
  var cT = Math.cos(TILT), sT = Math.sin(TILT);
  var yaw = 0.3, spin = 0.06;             // radians, radians a second
  var CY = 1, SY = 0;                     // cos and sin of yaw, set once a frame
  function turn() { CY = Math.cos(yaw); SY = Math.sin(yaw); }
  function rot(v, out) {
    var x = v[0] * CY + v[2] * SY, z = -v[0] * SY + v[2] * CY, y = v[1];
    out[0] = x; out[1] = y * cT - z * sT; out[2] = y * sT + z * cT;
    return out;
  }
  var tmp = [0, 0, 0];

  var people = {};
  Object.keys(PEOPLE).forEach(function (k, i) {
    var p = PEOPLE[k], el = document.createElement("span"), img = document.createElement("img");
    el.className = "person"; el.style.setProperty("--ring", RINGS[i % RINGS.length]);
    img.src = "img/people/" + k + ".webp"; img.alt = ""; img.width = img.height = 144; img.decoding = "async";
    el.appendChild(img); peopleEl.appendChild(el);
    people[k] = { el: el, v: vec(p[2], p[3]), name: p[0], city: p[1], sx: 0, sy: 0, z: 0, shown: null };
  });

  // Which pair is meeting, and how far along: 0 turn, 1 arc travels, 2 they meet, 3 rest.
  var pi = 0, phase = 0, phaseT = 0, arcT = 0, fromYaw = 0, toYaw = 0;
  function lonOf(v) { return Math.atan2(v[0], v[2]); }
  function startPair(i) {
    pi = i % PAIRS.length;
    var a = people[PAIRS[pi][0]].v, b = people[PAIRS[pi][1]].v;
    var mid = [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
    fromYaw = yaw;
    var want = -lonOf(mid);
    var d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    toYaw = yaw + d; phase = 0; phaseT = 0; arcT = 0;
  }
  function fillCard(p) {
    var a = people[p[0]], b = people[p[1]], imgs = card.querySelectorAll(".faces img");
    imgs[0].src = "img/people/" + p[0] + ".webp"; imgs[1].src = "img/people/" + p[1] + ".webp";
    var n = card.querySelector(".twin-names");
    n.innerHTML = "<b></b> in <span class=c1></span> <span class=\"who2\"><span class=\"amp\">&amp;</span> <b></b> in <span class=c2></span></span>";
    var bs = n.querySelectorAll("b"); bs[0].textContent = a.name; bs[1].textContent = b.name;
    n.querySelector(".c1").textContent = a.city; n.querySelector(".c2").textContent = b.city;
    card.querySelector(".twin-date").innerHTML = "<span class=\"d-seek\">Finding a birthday twin<i>.</i><i>.</i><i>.</i></span><span class=\"d-found\"></span>";
    card.querySelector(".d-found").textContent = "Both born " + p[2];
    // First the curious question, then, once the twin is found, the twin's own hello.
    card.querySelector(".twin-say span").textContent = "Who else was born on " + p[2] + "?";
  }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function slerpLift(a, b, t, out) {
    var dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], om = Math.acos(Math.max(-1, Math.min(1, dot))), so = Math.sin(om) || 1;
    var k1 = Math.sin((1 - t) * om) / so, k2 = Math.sin(t * om) / so, h = 1 + .28 * Math.sin(Math.PI * t) * om;
    out[0] = (a[0] * k1 + b[0] * k2) * h; out[1] = (a[1] * k1 + b[1] * k2) * h; out[2] = (a[2] * k1 + b[2] * k2) * h;
    return out;
  }

  var front = [], fdt = 1;
  function drawGlobe(t) {
    var W = gCanvas.width, s = W / 2, rr = R * dpr;
    turn();
    gx.clearRect(0, 0, W, W);
    gx.drawImage(body, 0, 0);
    gx.globalCompositeOperation = "lighter";
    // Land: each dot glitters on its own beat; brighter toward the middle of the globe. Dots are
    // gathered by colour and brightness and filled as a few paths, so a frame is a handful of draws.
    var ds = 1.35 * dpr * (GS > 420 ? 1.15 : 1), sparks = [];
    for (var bi = 0; bi < BUCKETS.length; bi++) BUCKETS[bi].length = 0;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i], v = d.v;
      var zz = -v[0] * SY + v[2] * CY, dz = v[1] * sT + zz * cT;
      if (dz <= 0.02) continue;
      var dx = v[0] * CY + v[2] * SY, dy = v[1] * cT - zz * sT;
      var tw = .55 + .45 * Math.sin(t * d.sp + d.ph);
      var al = (.25 + .75 * dz) * tw, X0 = s + dx * rr, Y0 = s - dy * rr;
      BUCKETS[d.c * 5 + Math.min(4, al * 5 | 0)].push(X0, Y0);
      if (tw > .985) sparks.push(X0, Y0, d.c);
    }
    var DOT_COL = ["255,230,180", "242,74,113", "190,130,240"];
    for (bi = 0; bi < BUCKETS.length; bi++) {
      var B = BUCKETS[bi]; if (!B.length) continue;
      gx.globalAlpha = .2 + (bi % 5) * .2; gx.fillStyle = "rgb(" + DOT_COL[bi / 5 | 0] + ")";
      gx.beginPath();
      var r0 = ds * ((bi / 5 | 0) ? 1.2 : 1);
      for (var bj = 0; bj < B.length; bj += 2) { gx.moveTo(B[bj] + r0, B[bj + 1]); gx.arc(B[bj], B[bj + 1], r0, 0, 6.2832); }
      gx.fill();
    }
    // A few dots flash at a time: these get a soft glow.
    gx.globalAlpha = 1;
    for (bj = 0; bj < sparks.length; bj += 3) {
      var sz = ds * 4.5;
      gx.drawImage(DOT_SPR[sparks[bj + 2]], sparks[bj] - sz, sparks[bj + 1] - sz, sz * 2, sz * 2);
    }
    // City lights.
    for (i = 0; i < lights.length; i++) {
      rot(lights[i].v, tmp); if (tmp[2] <= 0) continue;
      var lz = (9 + 3 * Math.sin(t * 2 + lights[i].ph)) * dpr;
      gx.globalAlpha = .4 + .6 * tmp[2];
      gx.drawImage(LIGHT_SPR, s + tmp[0] * rr - lz, s - tmp[1] * rr - lz, lz * 2, lz * 2);
    }
    // The arc between this pair: a ribbon of light that travels from one to the other.
    if (arcT > 0) {
      var p = PAIRS[pi], a = people[p[0]].v, b = people[p[1]].v, N = 48, last = null, end = Math.min(1, arcT);
      gx.lineCap = "round";
      for (var pass = 0; pass < 2; pass++) {
        gx.lineWidth = (pass ? 2 : 7) * dpr;
        gx.strokeStyle = pass ? "rgba(255,241,214,.95)" : "rgba(242,74,113,.35)";
        gx.globalAlpha = 1; gx.beginPath(); last = null;
        for (var j = 0; j <= N * end; j++) {
          slerpLift(a, b, j / N, tmp); var q = rot(tmp, [0, 0, 0]);
          var vis = q[2] > 0 || (q[0] * q[0] + q[1] * q[1]) > 1;
          var x = s + q[0] * rr, y = s - q[1] * rr;
          if (vis) { if (last) gx.lineTo(x, y); else gx.moveTo(x, y); last = 1; } else last = null;
        }
        gx.stroke();
      }
      // The travelling spark at the arc's head.
      if (arcT < 1) {
        slerpLift(a, b, end, tmp); var h = rot(tmp, [0, 0, 0]);
        gx.globalAlpha = 1; var hz = 14 * dpr;
        gx.drawImage(SPARK_SPR["#FFF1D6"], s + h[0] * rr - hz, s - h[1] * rr - hz, hz * 2, hz * 2);
      }
    }
    // Fireworks in front of the globe, over the two who just met.
    var off = GS * PAD;
    for (var f = front.length - 1; f >= 0; f--) {
      var q2 = front[f];
      var dg2 = dragPow(q2.drag, fdt); q2.vx *= dg2; q2.vy = q2.vy * dg2 + q2.g * fdt;
      q2.x += q2.vx * fdt; q2.y += q2.vy * fdt; q2.life += fdt;
      var fl = 1 - q2.life / q2.max;
      if (fl <= 0) { front.splice(f, 1); continue; }
      var X = (q2.x + off) * dpr, Y = (q2.y + off) * dpr;
      if (q2.crackle && Math.random() < .3) continue;
      addStreak(q2.c, fl, X - q2.vx * 4 * dpr, Y - q2.vy * 4 * dpr, X, Y);
    }
    flushStreaks(gx, dpr);
    gx.globalAlpha = 1; gx.globalCompositeOperation = "source-over";

    // People follow the globe; they fade near its edge and hide behind it.
    var pair = PAIRS[pi];
    for (var k in people) {
      var pp = people[k]; rot(pp.v, tmp);
      var on = (k === pair[0] && phase >= 1) || (k === pair[1] && phase >= 2);
      var op = Math.max(0, Math.min(1, (tmp[2] - .05) / .3));
      var sc = on ? 1.12 + .08 * tmp[2] : .68 + .3 * tmp[2];
      var px = GS / 2 + tmp[0] * R, py = GS / 2 - tmp[1] * R;
      if (op <= 0) { if (pp.shown !== false) { pp.el.style.visibility = "hidden"; pp.shown = false; } continue; }
      if (pp.shown !== true) { pp.el.style.visibility = "visible"; pp.shown = true; }
      pp.el.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ")";
      pp.el.style.opacity = op.toFixed(2);
      pp.el.style.zIndex = Math.round(tmp[2] * 100) + (on ? 100 : 0);
      if (pp.on !== on) { pp.el.classList.toggle("on", on); pp.on = on; }
      pp.sx = px; pp.sy = py; pp.z = tmp[2];
    }
  }

  // Fireworks -----------------------------------------------------------------
  var parts = [], rockets = [], powCache = {}, powDt = -1;
  function dragPow(d, dt) {
    if (dt !== powDt) { powCache = {}; powDt = dt; }
    return powCache[d] || (powCache[d] = Math.pow(d, dt));
  }
  function burst(x, y, big, list) {
    list = list || parts;
    var n = big ? 170 : 110 + Math.random() * 60 | 0, kind = Math.random();
    var c1 = PALETTE[Math.random() * 5 | 0], c2 = PALETTE[Math.random() * 7 | 0];
    var sp = (big ? 5.2 : 3.6 + Math.random() * 1.6) * Math.min(1.25, Math.max(.75, FW / 700));
    for (var i = 0; i < n; i++) {
      var a = Math.PI * 2 * i / n + Math.random() * .05;
      var v = kind < .3 ? sp : sp * (.25 + Math.pow(Math.random(), .5) * .75);   // a ring, or a full peony
      var willow = kind > .82;
      list.push({ x: x, y: y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0, max: (willow ? 120 : 70) + Math.random() * 40, c: i % 3 ? c1 : c2,
        g: willow ? .022 : .045, drag: willow ? .975 : .962, crackle: Math.random() < .25 });
    }
    // A second, inner ring in gold, for the big ones.
    if (big) for (i = 0; i < 40; i++) {
      var b = Math.PI * 2 * i / 40;
      list.push({ x: x, y: y, px: x, py: y, vx: Math.cos(b) * sp * .45, vy: Math.sin(b) * sp * .45, life: 0, max: 80,
        c: "#FEC34A", g: .03, drag: .96, crackle: true });
    }
  }
  function launch(x, ty, big) {
    var y0 = Math.min(FH + 10, ty + 140 + Math.random() * 120);
    rockets.push({ x: x, y: y0, px: x, py: y0, vx: (Math.random() - .5) * .8, vy: -Math.sqrt(2 * .09 * (y0 - ty)), ty: ty, big: big });
  }
  function drawFireworks(dt) {
    var W = fwCanvas.width, H = fwCanvas.height, k = fdpr;
    // Fade what is there, so every spark leaves a short trail on the night.
    fx.globalCompositeOperation = "destination-out";
    fx.fillStyle = "rgba(0,0,0," + Math.min(1, .2 * dt) + ")"; fx.fillRect(0, 0, W, H);
    fx.globalCompositeOperation = "lighter";
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i]; r.px = r.x; r.py = r.y;
      r.x += r.vx * dt; r.y += r.vy * dt; r.vy += .09 * dt;
      addStreak("#FEC34A", .5, r.px * k, r.py * k, r.x * k, r.y * k);
      if (r.vy >= 0 || r.y <= r.ty) { rockets.splice(i, 1); burst(r.x, r.y, r.big); }
    }
    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.px = p.x; p.py = p.y;
      var dg = dragPow(p.drag, dt); p.vx *= dg; p.vy = p.vy * dg + p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life += dt;
      var f = 1 - p.life / p.max;
      if (f <= 0) { parts.splice(i, 1); continue; }
      if (p.crackle && Math.random() < .3) continue;      // crackle: a spark skips a frame
      addStreak(p.c, f, p.px * k, p.py * k, p.x * k, p.y * k);
    }
    flushStreaks(fx, k);
  }
  // Streaks are kept per colour and age (3 ages), then stroked twice: a wide soft glow, a bright core.
  var paths = {};
  function addStreak(c, f, x1, y1, x2, y2) {
    var key = c + (f > .66 ? 2 : f > .33 ? 1 : 0);
    (paths[key] || (paths[key] = [])).push(x1, y1, x2, y2);
  }
  function flushStreaks(ctx, k) {
    ctx.lineCap = "round";
    for (var key in paths) {
      var L = paths[key]; if (!L.length) continue;
      var age = +key.slice(-1), col = key.slice(0, -1);
      ctx.strokeStyle = col; ctx.beginPath();
      for (var j = 0; j < L.length; j += 4) { ctx.moveTo(L[j], L[j + 1]); ctx.lineTo(L[j + 2], L[j + 3]); }
      ctx.globalAlpha = .12 + age * .1; ctx.lineWidth = (4 + age * 2) * k; ctx.stroke();
      ctx.globalAlpha = .35 + age * .3; ctx.lineWidth = (1.2 + age * .5) * k; ctx.stroke();
      L.length = 0;
    }
    ctx.globalAlpha = 1;
  }

  // The loop -------------------------------------------------------------------
  var started = false, running = false, visible = true, lastT = 0, nextAmbient = 0, t0 = 0;
  function frame(now) {
    if (!running) return;
    var w0 = performance.now();
    var dt = lastT ? Math.min(3, (now - lastT) / 16.667) : 1; lastT = now;
    var t = (now - t0) / 1000, sec = dt / 60;
    phaseT += sec;
    if (phase === 0) {                     // turn toward the pair
      var u = Math.min(1, phaseT / 1.8); yaw = fromYaw + (toYaw - fromYaw) * ease(u);
      if (u >= 1) { phase = 1; phaseT = 0; fillCard(PAIRS[pi]); card.classList.add("seek"); card.classList.remove("out", "quiet"); }
    } else {
      yaw += spin * sec * .35;            // drift gently while they meet
      if (phase === 1) {
        arcT = Math.min(1, phaseT / 1.3);
        if (arcT >= 1) {
          phase = 2; phaseT = 0;
          var b2 = people[PAIRS[pi][1]], a2 = people[PAIRS[pi][0]];
          burst(b2.sx, b2.sy - 6, true, front);
          setTimeout(function () { if (running) burst(a2.sx, a2.sy - 6, false, front); }, 260);
          card.classList.remove("seek"); card.classList.add("quiet");
          var hello = PAIRS[pi][3];
          setTimeout(function () { card.querySelector(".twin-say span").textContent = hello; card.classList.remove("quiet"); }, 420);
        }
      } else if (phase === 2 && phaseT > 3.6) {
        phase = 3; phaseT = 0; card.classList.add("out");
      } else if (phase === 3 && phaseT > .5) {
        arcT = 0; startPair(pi + 1);
      }
    }
    if (now > nextAmbient) {               // the night keeps celebrating, in her colours
      var volley = Math.random() < .3 ? 3 : Math.random() < .5 ? 2 : 1;
      for (var v = 0; v < volley; v++) (function (v) {
        setTimeout(function () {
          if (!running) return;
          if (Math.random() < .35 && (phase === 0 || phase === 3)) {   // some open in front of the globe, never over two meeting
            var ang = Math.random() * 6.283, rad = R * (.75 + Math.random() * .45);
            burst(GS / 2 + Math.cos(ang) * rad, GS / 2 + Math.sin(ang) * rad * .8 - R * .2, false, front);
          } else launch(FW * (.15 + Math.random() * .7), FH * (.16 + Math.random() * .22), Math.random() < .3);
        }, v * 220);
      })(v);
      nextAmbient = now + (parts.length + front.length < 150 ? 350 : 650) + Math.random() * 650;
    }
    drawFireworks(dt);
    fdt = dt; drawGlobe(t);
    if (window.__ttProbe) window.__ttProbe.push(performance.now() - w0);
    requestAnimationFrame(frame);
  }
  function setRunning(on) {
    on = on && started && visible && !document.hidden && !reduce;
    if (on === running) return;
    running = on; lastT = 0;
    if (on) requestAnimationFrame(frame);
  }

  function still() {
    // Less motion: a still, lit globe with one pair joined and their card; no fireworks.
    yaw = toYaw; arcT = 1; phase = 2; fillCard(PAIRS[pi]); card.classList.remove("seek", "quiet");
    card.querySelector(".twin-say span").textContent = PAIRS[pi][3];
    fx.clearRect(0, 0, fwCanvas.width, fwCanvas.height);
    card.classList.remove("out", "quiet");
    drawGlobe(1.3);
  }

  function start() {
    size(); startPair(0); yaw = toYaw - .9; fromYaw = yaw; started = true;
    if (reduce) { still(); return; }
    t0 = performance.now();
    // The opening: a volley across the night as the page arrives.
    [[.2, .2, 0], [.8, .18, 160], [.5, .16, 380], [.32, .3, 650], [.68, .28, 820]].forEach(function (o) {
      setTimeout(function () { launch(FW * o[0], FH * o[1], o[2] === 380); }, 150 + o[2]);
    });
    // ...and two that open at once, so the first second already celebrates.
    setTimeout(function () { if (running) burst(FW * .26, FH * .2, true); }, 250);
    setTimeout(function () { if (running) burst(FW * .74, FH * .24, false); }, 520);
    nextAmbient = performance.now() + 2600;
    setRunning(true);
  }

  card.classList.add("out", "seek");
  var resizeT;
  function again() { clearTimeout(resizeT); resizeT = setTimeout(function () { if (!started) return; size(); if (reduce || !running) drawGlobe(1.3); }, 120); }
  addEventListener("resize", again);
  if ("ResizeObserver" in window) new ResizeObserver(again).observe(sheet);
  document.addEventListener("visibilitychange", function () { setRunning(true); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; setRunning(true); }).observe(globeEl);
  }
  if (window.matchMedia) {
    var mq = matchMedia("(prefers-reduced-motion: reduce)");
    (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function (e) {
      reduce = e.matches; if (reduce) { setRunning(false); still(); } else { setRunning(true); }
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();

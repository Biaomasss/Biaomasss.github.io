/* Mechanism animations for lead-author papers (canvas). Self-contained; mounts on thumbnails by DOI. */
(function () {
  'use strict';
  var W = 600, H = 400;
  var C = {
    ink: '#1f2a37', mute: '#6b7685', line: '#c9d1db', faint: '#eef2f6', grid: '#e3e8ee',
    ecg: '#2f63b5', pulse: '#e07b2e', cat: '#d0574b', an: '#3a63ad', grn: '#3f8f6b', pur: '#7a5ea8',
    gel: '#e6eef8', gelE: '#a9bdd6', skin: '#f7e4d6', skin2: '#eccab2', derm: '#f1d3bd',
    water: '#e3f0fa', waterE: '#a7c5df', heat: '#ef8f4a', paper: '#fbfaf6', paperE: '#d9d3c3',
    el: '#c6a35a', pt: '#b7bdc6', agcl: '#9a8f86', au: '#d4b05a'
  };
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function seg(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function ss(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function sg(t, a, b) { return ss(seg(t, a, b)); }
  function win(t, a, b, c, d) { return sg(t, a, b) * (1 - sg(t, c, d)); }
  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function gauss(x, m, w) { var d = (x - m) / w; return Math.exp(-d * d); }

  // ---------- drawing helpers ----------
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function box(c, x, y, w, h, r, fill, stroke, lw) {
    rr(c, x, y, w, h, r || 0);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  }
  function lmFill(c, x, y, w, h) {
    var g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#f6f8fa'); g.addColorStop(0.32, '#b8c0ca'); g.addColorStop(0.58, '#eef1f4'); g.addColorStop(1, '#87909c');
    return g;
  }
  function drop(c, x, y, r, a) {
    c.save(); if (a != null) c.globalAlpha *= a;
    var g = c.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.08, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.42, '#c9d0d8'); g.addColorStop(1, '#7a8491');
    c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = g; c.fill();
    c.restore();
  }
  function ball(c, x, y, r, col, a) {
    c.save(); if (a != null) c.globalAlpha *= a;
    var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, mix(col, '#ffffff', 0.65)); g.addColorStop(0.55, col); g.addColorStop(1, mix(col, '#000000', 0.25));
    c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = g; c.fill();
    c.restore();
  }
  function ion(c, x, y, sign, r, a, S) {
    r = r || 5.5;
    ball(c, x, y, r, sign > 0 ? C.cat : C.an, a);
    if (r >= 5 && !(S && S.small)) {
      c.save(); if (a != null) c.globalAlpha *= a;
      c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.beginPath();
      c.moveTo(x - r * 0.45, y); c.lineTo(x + r * 0.45, y);
      if (sign > 0) { c.moveTo(x, y - r * 0.45); c.lineTo(x, y + r * 0.45); }
      c.stroke(); c.restore();
    }
  }
  function hexToRgb(h) { if (h.charAt(0) === 'r') { var m = h.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; } h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var A = hexToRgb(a), B = hexToRgb(b);
    return 'rgb(' + Math.round(lerp(A[0], B[0], t)) + ',' + Math.round(lerp(A[1], B[1], t)) + ',' + Math.round(lerp(A[2], B[2], t)) + ')';
  }
  function rgba(h, a) { var A = hexToRgb(h); return 'rgba(' + A[0] + ',' + A[1] + ',' + A[2] + ',' + a + ')'; }
  function line(c, pts, col, lw, a, dash) {
    c.save(); if (a != null) c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = lw || 1.5; c.lineJoin = 'round'; c.lineCap = 'round';
    if (dash) c.setLineDash(dash);
    c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); c.restore();
  }
  function arrow(c, x1, y1, x2, y2, col, a, lw, head) {
    head = head || 7; lw = lw || 1.6;
    c.save(); if (a != null) c.globalAlpha *= a; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round';
    var ang = Math.atan2(y2 - y1, x2 - x1);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - Math.cos(ang) * head * 0.6, y2 - Math.sin(ang) * head * 0.6); c.stroke();
    c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    c.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42)); c.closePath(); c.fill(); c.restore();
  }
  function txt(c, S, s, x, y, o) {
    o = o || {};
    if (S.small && !o.key) return;
    c.save(); if (o.a != null) c.globalAlpha *= o.a;
    var size = o.size || 12.5;
    if (S.small) size *= 1.9; else if (S.fs) size *= S.fs;
    c.font = (o.w || 500) + ' ' + size + 'px ' + (o.serif ? 'Georgia, "Times New Roman", serif' : 'Inter, "Helvetica Neue", Arial, sans-serif');
    c.fillStyle = o.col || C.mute; c.textAlign = o.al || 'center'; c.textBaseline = o.base || 'middle';
    c.fillText(s, x, y); c.restore();
  }
  function magnet(c, S, x, y, w, h, a, vertical) {
    c.save(); if (a != null) c.globalAlpha *= a;
    if (vertical) {
      box(c, x, y, w, h / 2, 3, '#d98a7e'); box(c, x, y + h / 2, w, h / 2, 3, '#86a2cc');
      c.fillStyle = '#d98a7e'; c.fillRect(x, y + h / 2 - 3, w, 3); c.fillStyle = '#86a2cc'; c.fillRect(x, y + h / 2, w, 3);
      txt(c, S, 'N', x + w / 2, y + h / 4, { col: '#fff', size: 11, w: 700 }); txt(c, S, 'S', x + w / 2, y + 3 * h / 4, { col: '#fff', size: 11, w: 700 });
    } else {
      box(c, x, y, w / 2, h, 3, '#d98a7e'); box(c, x + w / 2, y, w / 2, h, 3, '#86a2cc');
      c.fillStyle = '#d98a7e'; c.fillRect(x + w / 2 - 3, y, 3, h); c.fillStyle = '#86a2cc'; c.fillRect(x + w / 2, y, 3, h);
      txt(c, S, 'N', x + w / 4, y + h / 2, { col: '#fff', size: 11, w: 700 }); txt(c, S, 'S', x + 3 * w / 4, y + h / 2, { col: '#fff', size: 11, w: 700 });
    }
    c.restore();
  }
  function glow(c, x, y, r, col, a) {
    c.save(); var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, 0.55 * (a == null ? 1 : a))); g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.restore();
  }
  // panel for a time trace
  function panel(c, S, x, y, w, h, title) {
    box(c, x, y, w, h, 6, '#fcfdfe', C.grid);
    c.save(); c.strokeStyle = C.faint; c.lineWidth = 1; c.setLineDash([2, 4]);
    for (var i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + w * i / 4, y + 6); c.lineTo(x + w * i / 4, y + h - 6); c.stroke(); }
    c.restore();
    if (title) txt(c, S, title, x + 8, y + 11, { al: 'left', size: 11, col: C.mute });
  }
  // plot f(u) for u in [0, u1], window [0, span] over width w; f in [-1,1]
  function trace(c, S, f, x, y, w, h, u1, span, col, lw, pen) {
    if (u1 <= 0) return;
    var n = Math.max(2, Math.ceil(w * Math.min(u1, span) / span / 1.5));
    var pts = [];
    for (var i = 0; i <= n; i++) { var u = Math.min(u1, span) * i / n; pts.push(x + w * u / span, y + h / 2 - f(u) * h / 2); }
    line(c, pts, col, (lw || 1.8) * 4, 0.12);
    line(c, pts, col, lw || 1.8);
    if (pen !== false) {
      var px = pts[pts.length - 2], py = pts[pts.length - 1];
      glow(c, px, py, 9, col, 0.8); c.beginPath(); c.arc(px, py, 2.6, 0, 6.2832); c.fillStyle = col; c.fill();
    }
  }
  function ecgShape(u) { // u in cycles
    var p = u - Math.floor(u);
    return 0.12 * gauss(p, 0.18, 0.035) - 0.12 * gauss(p, 0.285, 0.012) + 1.0 * gauss(p, 0.31, 0.012) - 0.22 * gauss(p, 0.335, 0.013) + 0.22 * gauss(p, 0.55, 0.05);
  }
  function pulseShape(u) {
    var p = u - Math.floor(u);
    var up = p < 0.12 ? 0 : (p < 0.26 ? ss((p - 0.12) / 0.14) : 1);
    var decay = p < 0.26 ? 1 : Math.exp(-(p - 0.26) * 3.2);
    var notch = 0.12 * gauss(p, 0.47, 0.03);
    return p < 0.26 ? up : decay * 0.95 + notch;
  }
  function skinBlock(c, x, y, w, h, rnd) {
    var g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, C.skin2); g.addColorStop(0.12, C.skin); g.addColorStop(1, '#f3dcc9');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(190,140,110,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + 0.5); c.lineTo(x + w, y + 0.5); c.stroke();
  }
  function gelBlock(c, x, y, w, h, r, a) {
    c.save(); if (a != null) c.globalAlpha *= a;
    var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#f4f8fd'); g.addColorStop(1, '#dce7f4');
    box(c, x, y, w, h, r || 4, g, C.gelE, 1.2); c.restore();
  }
  function heatWaves(c, x, y, w, t, a) {
    c.save(); c.globalAlpha *= a; c.strokeStyle = C.heat; c.lineWidth = 1.5;
    for (var k = 0; k < 3; k++) {
      var xx = x + w * (k + 0.5) / 3, ph = (t * 1.4 + k * 0.33) % 1;
      c.globalAlpha = a * (1 - ph); c.beginPath();
      for (var j = 0; j <= 12; j++) { var yy = y - ph * 22 - j * 1.6; var dx = Math.sin(j * 0.7 + t * 4) * 3; if (j === 0) c.moveTo(xx + dx, yy); else c.lineTo(xx + dx, yy); }
      c.stroke();
    }
    c.restore();
  }

  var H$ = { W: W, H: H, C: C, clamp: clamp, lerp: lerp, seg: seg, ss: ss, sg: sg, win: win, rng: rng, gauss: gauss, rr: rr, box: box,
    lmFill: lmFill, drop: drop, ball: ball, ion: ion, mix: mix, rgba: rgba, line: line, arrow: arrow, txt: txt, magnet: magnet, glow: glow,
    panel: panel, trace: trace, ecgShape: ecgShape, pulseShape: pulseShape, skinBlock: skinBlock, gelBlock: gelBlock, heatWaves: heatWaves };
  var SCENES = {};
  // ---- SS 2024: dual-mode ion + pressure on one electrode ----
  SCENES['10.20517/ss.2023.41'] = {
    T: 11, still: 9.6,
    caps: [[0, 'A hydrogel film sits on a Na\u207a-selective electrode at the wrist.'],
      [2, 'Sweat Na\u207a diffuses into the gel, so the baseline potential rises slowly.'],
      [5.2, 'Each pulse compresses the gel. Na\u207a moves faster than Cl\u207b, so the potential dips.'],
      [8.4, 'One electrode reads both: a rising ionic baseline and periodic pressure dips.']],
    init: function () { var r = rng(7), a = []; for (var i = 0; i < 26; i++) a.push({ x: 60 + r() * 240, y: r(), d: r(), s: r() < 0.62 ? 1 : -1 }); return { ions: a }; },
    draw: function (c, t, S, st) {
      var pul = sg(t, 4.6, 5.4), per = 0.95;
      var p = pul * pulseShape(t / per);
      var vy = function (u) {
        var base = 0.8 * (1 - Math.exp(-Math.max(0, u - 1.6) / 2.4)) - 0.55;
        return base - 0.28 * sg(u, 4.6, 5.4) * pulseShape(u / per);
      };
      // skin + artery
      skinBlock(c, 30, 292, 300, 100);
      var ar = 15 + 4 * p;
      c.save(); c.beginPath(); c.ellipse(180, 352, ar * 1.6, ar, 0, 0, 6.2832); var g = c.createRadialGradient(180, 348, 2, 180, 352, ar * 1.6);
      g.addColorStop(0, '#f1a59b'); g.addColorStop(1, '#c8574c'); c.fillStyle = g; c.fill(); c.restore();
      txt(c, S, 'radial artery', 180, 382, { size: 10.5 });
      // sweat pore
      line(c, [95, 292, 95, 330, 100, 345], '#d9b49a', 3);
      // gel (compressed by pulse in the middle)
      var top = 232, bot = 290, dz = 7 * p;
      c.save(); c.beginPath(); c.moveTo(50, top);
      for (var x = 50; x <= 310; x += 5) { var k = gauss(x, 180, 70); c.lineTo(x, top + dz * k * 0.4); }
      for (x = 310; x >= 50; x -= 5) { k = gauss(x, 180, 70); c.lineTo(x, bot - dz * k); }
      c.closePath(); var gg = c.createLinearGradient(0, top, 0, bot); gg.addColorStop(0, '#f4f8fd'); gg.addColorStop(1, '#d9e5f3');
      c.fillStyle = gg; c.fill(); c.strokeStyle = C.gelE; c.lineWidth = 1.2; c.stroke(); c.restore();
      // ISE membrane + electrode
      box(c, 50, 220, 260, 12, 2, '#f3e6b8', '#d6c27f');
      box(c, 50, 204, 260, 16, 3, lmFill(c, 50, 204, 260, 16), '#8d96a2');
      txt(c, S, 'electrode', 330, 212, { al: 'left', size: 11 });
      txt(c, S, 'Na\u207a-selective membrane', 330, 227, { al: 'left', size: 11 });
      txt(c, S, 'hydrogel', 330, 260, { al: 'left', size: 11 });
      txt(c, S, 'skin', 330, 305, { al: 'left', size: 11 });
      // ions diffusing up from skin into gel over time
      var fill = sg(t, 1.6, 7.5);
      st.ions.forEach(function (o, i) {
        var show = o.d < fill;
        if (!show) return;
        var age = clamp((fill - o.d) * 3, 0, 1);
        var yy = lerp(298, 240 + o.y * 44, ss(age));
        var xx = o.x + Math.sin(t * 1.3 + i) * 2;
        // under compression, cations slip sideways faster than anions
        var k = gauss(xx, 180, 70); xx += (o.s > 0 ? 6 : 2) * p * k * (xx < 180 ? -1 : 1);
        ion(c, xx, yy, o.s, 4.6, 0.25 + 0.75 * age, S);
      });
      // trace
      panel(c, S, 345, 34, 235, 140, 'potential');
      trace(c, S, function (u) { return vy(u); }, 351, 46, 223, 118, t, 11, C.cat, 1.9);
      if (t > 7.6) {
        var a = sg(t, 7.6, 8.4);
        txt(c, S, 'ionic baseline', 440, 64, { col: C.cat, size: 11, a: a });
        txt(c, S, 'pressure dips', 520, 186, { col: C.mute, size: 11, a: a });
      }
    }
  };

  // ---- JMCC 2024: ionogel ECG + liquid-metal pulse -> PTT ----
  SCENES['10.1039/d4tc02494j'] = {
    T: 11.5, still: 10.6,
    caps: [[0, 'A serpentine liquid-metal line is sealed inside an ionogel over the radial artery.'],
      [2.4, 'A fingertip on the ionogel closes the ECG loop, so the gel records the heart\u2019s electrical beat.'],
      [5, 'Each pulse presses the liquid-metal line, and its resistance rises.'],
      [7.4, 'The delay from the ECG R-peak to the pulse foot is the pulse transit time.'],
      [9.5, 'Pulse transit time tracks blood pressure, so no cuff is needed.']],
    draw: function (c, t, S) {
      var per = 1.0, ecgOn = sg(t, 2.4, 3.2), pOn = sg(t, 5, 5.8);
      var pul = function (u) { return pulseShape(u / per - 0.2); };
      var p = pOn * pul(t);
      skinBlock(c, 30, 262, 270, 130);
      var ar = 16 + 5 * p;
      c.save(); c.beginPath(); c.ellipse(165, 335, ar * 1.5, ar, 0, 0, 6.2832);
      var g = c.createRadialGradient(165, 330, 2, 165, 335, ar * 1.5); g.addColorStop(0, '#f1a59b'); g.addColorStop(1, '#c8574c'); c.fillStyle = g; c.fill(); c.restore();
      txt(c, S, 'radial artery', 165, 372, { size: 10.5 });
      // ionogel slab, pushed up a little by the pulse
      var lift = 4 * p;
      gelBlock(c, 45, 198 - lift * 0.3, 240, 64 + lift * 0.3, 8);
      // serpentine LM line
      var pts = [], n = 9;
      for (var i = 0; i <= n; i++) { var x = 70 + i * 21; pts.push(x, 222); pts.push(x, 244); }
      var spts = [];
      for (i = 0; i <= n; i++) { x = 70 + i * 21; var yA = i % 2 ? 244 : 222, yB = i % 2 ? 222 : 244; spts.push(x, yA, x, yB); if (i < n) spts.push(x + 21, yB); }
      c.save(); c.lineJoin = 'round';
      line(c, spts, '#7d8692', 7.5); line(c, spts, '#d9dee4', 4.2);
      // compression highlight
      if (p > 0.02) { c.globalAlpha = p * 0.8; c.strokeStyle = C.pulse; c.lineWidth = 3; c.setLineDash([]); c.beginPath(); c.moveTo(130, 249); c.lineTo(200, 249); c.stroke(); }
      c.restore();
      txt(c, S, 'ionogel', 50, 186, { al: 'left', size: 11 });
      txt(c, S, 'liquid-metal line', 282, 276, { al: 'right', size: 11 });
      // finger
      var fy = lerp(60, 0, sg(t, 1.8, 2.8));
      if (t > 1.6) {
        c.save(); c.translate(0, -fy);
        rr(c, 112, 120, 106, 84, 40); var fg = c.createLinearGradient(0, 120, 0, 204); fg.addColorStop(0, '#f6dccb'); fg.addColorStop(1, '#e9bda1');
        c.fillStyle = fg; c.fill(); c.strokeStyle = 'rgba(180,120,90,.45)'; c.stroke(); c.restore();
        txt(c, S, 'fingertip', 165, 150 - fy, { size: 11, a: sg(t, 2.2, 2.8) });
      }
      // ECG loop hint
      if (ecgOn > 0) { glow(c, 165, 200, 40, C.ecg, ecgOn * (0.5 + 0.5 * ecgShape(t / per))); }
      // traces
      panel(c, S, 345, 52, 235, 120, 'ECG (ionogel)');
      panel(c, S, 345, 184, 235, 120, 'pulse (\u0394R of liquid metal)');
      var span = 4, u0 = Math.max(0, t - span);
      var e = function (u) { return -0.35 + ecgShape((u + u0) / per) * 1.1 * sg(u + u0, 2.4, 3.2); };
      var q = function (u) { return (pul(u + u0) * 1.4 - 0.7) * sg(u + u0, 5, 5.8) - 0.7 * (1 - sg(u + u0, 5, 5.8)); };
      trace(c, S, e, 351, 66, 223, 100, Math.min(t, span), span, C.ecg, 1.8);
      trace(c, S, q, 351, 198, 223, 100, Math.min(t, span), span, C.pulse, 1.8);
      // PTT bracket on the last full beat
      var a = sg(t, 7.4, 8.1);
      if (a > 0) {
        var bt = Math.floor((t - 0.2) / per) - 1; var rT = bt * per + 0.31 * per, fT = bt * per + 0.2 * per + 0.12 * per + per * 0.2;
        var xr = 351 + 223 * (rT - u0) / span, xf = 351 + 223 * (fT - u0) / span;
        if (xr > 351) {
          line(c, [xr, 70, xr, 290], C.ink, 1, a * 0.45, [3, 3]); line(c, [xf, 70, xf, 290], C.ink, 1, a * 0.45, [3, 3]);
          arrow(c, xr, 312, xf, 312, C.ink, a, 1.3, 5); arrow(c, xf, 312, xr, 312, C.ink, a, 1.3, 5);
          txt(c, S, 'PTT', (xr + xf) / 2, 326, { col: C.ink, size: 12, w: 600, a: a });
        }
      }
      var b = sg(t, 9.5, 10.2);
      if (b > 0) { box(c, 400, 340, 125, 32, 16, rgba('#2f63b5', 0.08 * b), rgba('#2f63b5', 0.5 * b)); txt(c, S, 'BP = f(PTT)', 462, 356, { col: C.ecg, size: 13, w: 600, a: b, key: true }); }
    }
  };

  // ---- VPP 2024: NIR-programmed LCE with LM-spidroin pattern ----
  SCENES['10.1080/17452759.2024.2349677'] = {
    T: 13, still: 4.6,
    caps: [[0, 'A liquid-crystal elastomer film carries a printed liquid-metal\u2013spidroin pattern.'],
      [2, 'Near-infrared light heats only the pattern, and the mesogens there lose their order.'],
      [3.8, 'Asymmetric photopolymerization lets the film bend only toward one side.'],
      [5.8, 'With the light off, the film cools and flattens.'],
      [7.2, 'Move the pattern and the fold moves with it, as in the leaf of Ficus \u2018Barok\u2019.']],
    init: function () { var r = rng(11), m = []; for (var i = 0; i < 44; i++) m.push({ s: (i + 0.5) / 44, y: r() * 2 - 1, a: r() * 2 - 1 }); return { m: m }; },
    draw: function (c, t, S, st) {
      var phase2 = t >= 6.9, hc = phase2 ? 0.78 : 0.45, hw = 0.07;
      var patA = phase2 ? sg(t, 6.9, 7.6) : 1 - sg(t, 6.3, 6.9);
      var heat = phase2 ? win(t, 8.2, 9.2, 11.6, 12.4) : win(t, 2, 3, 5.6, 6.4);
      var L = 380, x0 = 110, y0 = 255, K = 2.9 * heat;
      var curv = function (s) { return Math.abs(s - hc) < hw ? K / (hw * 2) * 0.55 : 0; };
      // integrate centerline
      var N = 120, P = [], ang = 0, x = x0, y = y0;
      for (var i = 0; i <= N; i++) { var s = i / N; P.push([x, y, ang]); var ds = L / N; ang -= curv(s) * ds / L; x += Math.cos(ang) * ds; y += Math.sin(ang) * ds; }
      var at = function (s) { var f = clamp(s * N, 0, N), i0 = Math.floor(f), i1 = Math.min(N, i0 + 1), q = f - i0; return [lerp(P[i0][0], P[i1][0], q), lerp(P[i0][1], P[i1][1], q), lerp(P[i0][2], P[i1][2], q)]; };
      // NIR beam
      if (heat > 0.01) {
        var hp = at(hc);
        c.save(); c.globalAlpha = 0.55 * heat; var bg = c.createLinearGradient(0, 40, 0, hp[1]);
        bg.addColorStop(0, 'rgba(214,72,72,0)'); bg.addColorStop(1, 'rgba(214,72,72,.35)');
        c.fillStyle = bg; c.beginPath(); c.moveTo(hp[0] - 10, 46); c.lineTo(hp[0] + 10, 46); c.lineTo(hp[0] + 40, hp[1] - 6); c.lineTo(hp[0] - 40, hp[1] - 6); c.closePath(); c.fill(); c.restore();
        txt(c, S, 'NIR', hp[0], 36, { col: '#c24a4a', size: 12, w: 600, a: heat });
        glow(c, hp[0], hp[1], 46, C.heat, heat * 0.8);
      }
      // clamp
      box(c, x0 - 30, y0 - 22, 26, 44, 3, '#d5dbe2', '#aab4bf');
      // film body
      var body = []; for (i = 0; i <= N; i++) body.push(P[i][0], P[i][1]);
      line(c, body, '#c9a96a', 16); line(c, body, '#f1dfb4', 12.5);
      // mesogens
      st.m.forEach(function (m) {
        var q = at(m.s), nx = Math.sin(q[2]), ny = -Math.cos(q[2]);
        var dis = heat * gauss(m.s, hc, hw * 1.3);
        var a = q[2] + m.a * 1.4 * dis;
        var cx = q[0] + nx * m.y * 3.2, cy = q[1] + ny * m.y * 3.2;
        line(c, [cx - Math.cos(a) * 3.2, cy - Math.sin(a) * 3.2, cx + Math.cos(a) * 3.2, cy + Math.sin(a) * 3.2], '#9a7a3c', 1.3, 0.8);
      });
      // LM pattern on the photopolymerized (top) side
      var drawPat = function (cen, a) {
        if (a <= 0) return;
        for (var k = -3; k <= 3; k++) {
          var s = cen + k * hw * 0.28, q = at(s), nx = Math.sin(q[2]), ny = -Math.cos(q[2]);
          c.save(); c.globalAlpha = a; c.translate(q[0] + nx * 8.5, q[1] + ny * 8.5); c.rotate(q[2]);
          box(c, -3.2, -2.6, 6.4, 5.2, 1.5, lmFill(c, -3, -3, 6, 6), '#7d8692', 0.8); c.restore();
        }
      };
      drawPat(0.45, phase2 ? 1 - sg(t, 6.6, 7.2) : 1);
      drawPat(0.78, phase2 ? sg(t, 6.9, 7.6) : 0);
      txt(c, S, 'LCE film', 300, 300, { size: 11, a: 1 - heat * 0.6 });
      txt(c, S, 'LM\u2013spidroin pattern', (phase2 ? 0.78 : 0.45) * L + x0, 205, { size: 11, a: patA * (1 - heat) });
      // order indicator
      var oy = 350;
      txt(c, S, heat > 0.5 ? 'isotropic (disordered)' : 'nematic (aligned)', 300, oy, { col: heat > 0.5 ? C.heat : C.mute, size: 11.5 });
    }
  };

  // ---- BB 2024: phase-transition encapsulation in gallium ----
  SCENES['10.1016/j.bios.2024.116403'] = {
    T: 13, still: 7.6,
    caps: [[0, 'Biomolecules are dried onto a thin film of solid gallium.'],
      [2.4, 'A second gallium film is laid on top.'],
      [4, 'Warming to about 35 \u00b0C melts the gallium. The edges fuse and surface tension rounds it into a sealed capsule.'],
      [6.9, 'On cooling the capsule solidifies, and the cargo is held inside a metal shell.'],
      [8.6, 'When the shell is liquid, vibration ruptures it and the cargo disperses into water.']],
    init: function () { var r = rng(5), m = []; for (var i = 0; i < 14; i++) m.push({ x: r() * 2 - 1, y: r() * 2 - 1, a: r() * 6.28, k: r() < 0.5 ? 0 : 1, vx: r() * 2 - 1, vy: r() * 2 - 1 }); return { m: m }; },
    draw: function (c, t, S, st) {
      c.translate(300, 215); c.scale(1.3, 1.3); c.translate(-300, -215);
      var cx = 300, cy = 215;
      var water = sg(t, 8.4, 9.1);
      if (water > 0) { c.save(); c.globalAlpha = water; box(c, 120, 70, 360, 270, 14, '#eef6fc', C.waterE); c.restore(); txt(c, S, 'water', 150, 90, { al: 'left', size: 11, a: water }); }
      var melt = sg(t, 4.2, 6.2), solid2 = sg(t, 6.9, 7.8), liquid2 = sg(t, 8.8, 9.6);
      var liquid = melt * (1 - solid2) + liquid2;
      var a = lerp(88, 50, melt), b = lerp(15, 50, melt), n = lerp(9, 2, melt);
      var dropY = lerp(-70, 0, sg(t, 2.4, 3.6));
      var rupt = sg(t, 10, 11.2), shake = win(t, 9.4, 9.8, 10.6, 11) * Math.sin(t * 46) * 3;
      // heat cue
      var hot = win(t, 4, 4.4, 6.2, 6.8) + win(t, 8.8, 9.2, 12, 12.6) * 0.6;
      if (hot > 0) { heatWaves(c, cx - 60, 322, 120, t, hot); txt(c, S, '35 \u00b0C', cx + 120, 325, { col: C.heat, size: 12, w: 600, a: hot }); }
      // cargo positions
      var cargo = function (m, inside) {
        var px = cx + m.x * (inside ? a * 0.55 : 80), py = cy + (inside ? m.y * b * 0.5 : -14);
        if (rupt > 0) { px += m.vx * 140 * rupt + shake; py += m.vy * 90 * rupt; }
        return [px, py];
      };
      var shape = function (sx, sy, aa, bb, nn, off) {
        c.beginPath();
        for (var i = 0; i <= 64; i++) {
          var th = i / 64 * 6.2832, co = Math.cos(th), si = Math.sin(th);
          var px = sx + aa * Math.sign(co) * Math.pow(Math.abs(co), 2 / nn), py = sy + bb * Math.sign(si) * Math.pow(Math.abs(si), 2 / nn);
          if (off && Math.abs(th - 4.71) < rupt * 1.1) { c.moveTo(px, py); continue; }
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
      };
      var paintGa = function (sx, sy, aa, bb, nn, liq, alpha) {
        c.save(); c.globalAlpha *= alpha;
        shape(sx, sy, aa, bb, nn, false);
        var g;
        if (liq > 0.5) { g = c.createRadialGradient(sx - aa * 0.35, sy - bb * 0.45, 2, sx, sy, Math.max(aa, bb)); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c8cfd7'); g.addColorStop(1, '#7a8491'); }
        else { g = c.createLinearGradient(sx - aa, sy - bb, sx + aa, sy + bb); g.addColorStop(0, '#dfe3e8'); g.addColorStop(0.5, '#b4bcc6'); g.addColorStop(1, '#9aa3ae'); }
        c.fillStyle = g; c.fill(); c.strokeStyle = '#7d8692'; c.lineWidth = 1; c.stroke();
        if (liq <= 0.5) { // crystalline facets
          c.clip(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1;
          for (var k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(sx + k * 22 - 30, sy - bb); c.lineTo(sx + k * 22 + 10, sy + bb); c.stroke(); }
        }
        c.restore();
      };
      if (melt < 0.02) {
        // two films + cargo between
        paintGa(cx, cy + 18, 88, 9, 9, 0, 1);
        st.m.forEach(function (m) { ball(c, cx + m.x * 74, cy + 4, 4.2, m.k ? C.grn : C.pur); });
        if (t > 2.4) paintGa(cx, cy - 10 + dropY, 88, 9, 9, 0, sg(t, 2.4, 2.8));
        txt(c, S, 'solid Ga film', cx + 130, cy + 18, { al: 'left', size: 11 });
        txt(c, S, 'biomolecules', cx + 130, cy + 3, { al: 'left', size: 11, col: C.grn });
      } else {
        var al = 1 - rupt * 0.85;
        // draw shell
        c.save(); c.translate(shake, 0);
        paintGa(cx, cy, a, b, n, liquid, al);
        // interior window (shows cargo) once rounded
        var inner = sg(t, 5.2, 6.4) * (1 - rupt);
        if (inner > 0) { c.save(); c.globalAlpha = inner * 0.9; shape(cx, cy, a * 0.72, b * 0.72, n, false); c.fillStyle = '#f7f9fb'; c.fill(); c.restore(); }
        c.restore();
        if (rupt > 0) { // shell fragments
          for (var k = 0; k < 7; k++) { var th = k / 7 * 6.28 + 0.3; drop(c, cx + Math.cos(th) * (50 + 70 * rupt), cy + Math.sin(th) * (50 + 50 * rupt), 7 - 2 * rupt, 1 - rupt * 0.3); }
        }
        st.m.forEach(function (m) { var q = cargo(m, true); ball(c, q[0] + (rupt ? 0 : shake), q[1], 4.2, m.k ? C.grn : C.pur, melt < 0.6 ? 1 - inner * 0.0 : 1); });
        txt(c, S, liquid > 0.5 ? 'liquid Ga' : 'solid Ga shell', cx, cy + b + 22, { size: 11, a: 1 - rupt });
      }
      if (rupt > 0.05) txt(c, S, 'cargo released', cx, 320, { col: C.grn, size: 12, w: 600, a: rupt });
    }
  };

  // ---- SAB 2024: iontophoresis-induced sweat -> beta-HB enzyme electrode ----
  SCENES['10.1016/j.snb.2024.136518'] = {
    T: 13, still: 11.5,
    caps: [[0, 'Iontophoresis drives carbachol into the skin under a small current.'],
      [3, 'Carbachol stimulates the sweat gland, and sweat reaches the surface.'],
      [5.6, 'A microfluidic channel carries fresh sweat to the enzyme electrode.'],
      [8, 'HBD oxidizes \u03b2-hydroxybutyrate and turns NAD\u207a into NADH.'],
      [10.2, 'NADH is oxidized at the electrode, so the current reports the ketone level.']],
    init: function () { var r = rng(3), d = []; for (var i = 0; i < 16; i++) d.push({ x: r(), y: r(), k: r() }); return { d: d }; },
    draw: function (c, t, S, st) {
      skinBlock(c, 30, 280, 540, 110);
      // gland
      var gl = sg(t, 3, 4);
      c.save(); c.strokeStyle = mix('#d9b49a', '#5f9fd6', gl); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
      c.moveTo(300, 282); c.lineTo(300, 340);
      for (var k = 0; k < 16; k++) { var th = k * 0.9; c.lineTo(300 + Math.cos(th) * 12, 352 + Math.sin(th) * 7 + k * 0.6); }
      c.stroke(); c.restore();
      glow(c, 300, 356, 30, '#5f9fd6', gl * (0.5 + 0.3 * Math.sin(t * 5)));
      txt(c, S, 'sweat gland', 340, 362, { al: 'left', size: 10.5 });
      // iontophoresis electrodes
      var ion = win(t, 0.2, 0.8, 4.2, 5);
      box(c, 70, 250, 110, 26, 4, '#e7f2ea', '#9cc5a9'); txt(c, S, 'carbachol (+)', 125, 263, { size: 10.5, col: C.grn });
      box(c, 480, 250, 80, 26, 4, '#eef0f3', '#b8c0ca'); txt(c, S, '(\u2212)', 520, 263, { size: 10.5 });
      if (ion > 0) {
        c.save(); c.globalAlpha = ion; c.strokeStyle = C.grn; c.setLineDash([4, 5]); c.lineDashOffset = -t * 30; c.lineWidth = 1.4;
        c.beginPath(); c.moveTo(125, 278); c.quadraticCurveTo(300, 380, 520, 278); c.stroke(); c.restore();
        txt(c, S, 'current', 300, 330, { col: C.grn, size: 10.5, a: ion });
      }
      // carbachol entering skin
      st.d.forEach(function (o) {
        var f = clamp(sg(t, 0.4, 3.2) * 1.4 - o.k * 0.4, 0, 1);
        if (f <= 0) return;
        var x = lerp(80 + o.x * 90, lerp(180, 290, o.y), f), y = lerp(272, 300 + o.y * 50, f);
        ball(c, x, y, 3.2, C.grn, 0.9 * (1 - sg(t, 5, 6)));
      });
      // channel layer
      box(c, 230, 208, 240, 30, 6, '#f7fafc', '#b9c6d4');
      var flow = sg(t, 5.6, 8.0);
      // inlet + duct sweat
      var sw = sg(t, 3.4, 5.6);
      if (sw > 0) { c.save(); c.fillStyle = rgba('#5f9fd6', 0.55); c.fillRect(296, lerp(340, 238, sw), 8, lerp(0, 102, sw)); c.restore(); }
      if (flow > 0) { c.save(); c.fillStyle = rgba('#5f9fd6', 0.4); rr(c, 300, 214, lerp(0, 160, flow), 18, 4); c.fill(); c.restore(); }
      for (k = 0; k < 6 && flow > 0.1; k++) { var fx = 305 + ((t * 40 + k * 28) % 160) * flow; ball(c, fx, 223, 2.2, '#4a8ccc', 0.6); }
      txt(c, S, 'microfluidic channel', 320, 196, { size: 10.5 });
      // enzyme electrode
      box(c, 420, 214, 38, 18, 3, '#d8c48c', '#b49a55');
      txt(c, S, 'HBD/NAD\u207a', 439, 196, { size: 10.5, col: '#8a6d2a' });
      // reaction
      var rx = sg(t, 8, 9);
      if (rx > 0 && !S.small) {
        box(c, 40, 54, 270, 88, 8, rgba('#ffffff', rx), rgba('#c9d1db', rx));
        txt(c, S, '\u03b2-HB + NAD\u207a  \u2192  AcAc + NADH', 175, 80, { col: C.ink, size: 12.5, a: rx, w: 500 });
        var r2 = sg(t, 10.2, 11);
        txt(c, S, 'NADH  \u2192  NAD\u207a + H\u207a + 2e\u207b', 175, 112, { col: C.ecg, size: 12.5, a: r2, w: 500 });
        for (k = 0; k < 3 && r2 > 0; k++) { var ph = (t * 1.2 + k / 3) % 1; ball(c, 439 + (k - 1) * 9, 206 - 26 * (1 - ph), 2.6, C.ecg, r2 * (1 - ph)); }
      }
      panel(c, S, 340, 54, 230, 112, 'current');
      var cur = function (u) { return -0.75 + 1.4 * (1 - Math.exp(-Math.max(0, u - 10.2) / 0.55)); };
      trace(c, S, cur, 346, 66, 218, 90, t, 13, C.ecg, 1.9);
    }
  };

  // ---- SS 2023: magnet-assembled Janus LM ferrofluid composite ----
  SCENES['10.20517/ss.2023.28'] = {
    T: 11.5, still: 7.6,
    caps: [[0, 'Liquid-metal ferrofluid droplets are dispersed in an elastomer precursor.'],
      [2, 'A magnet below pulls the droplets down.'],
      [4.6, 'Crowded at the bottom, they merge into a continuous conductive layer.'],
      [6.9, 'Curing locks in a Janus film: insulating on top, conductive below.'],
      [8.7, 'No sintering step is needed, and the film stays conductive when stretched.']],
    init: function () { var r = rng(19), d = []; for (var i = 0; i < 46; i++) d.push({ x: 160 + r() * 280, y: 150 + r() * 120, r: 3.5 + r() * 3.5, s: 0.6 + r() * 0.8 }); return { d: d }; },
    draw: function (c, t, S, st) {
      var stretchP = sg(t, 8.6, 9.6);
      var mag = sg(t, 1.6, 2.4) * (1 - sg(t, 6.6, 7.2));
      var layer = sg(t, 4.2, 6.6), cure = sg(t, 6.9, 7.8);
      if (stretchP < 1) {
        c.save(); c.globalAlpha = 1 - stretchP;
        box(c, 136, 120, 328, 186, 6, null, '#aab4bf', 1.5);
        var pg = mix('#eef3f7', '#efe4c9', cure);
        box(c, 140, 140, 320, 162, 4, pg);
        // bottom LM layer
        if (layer > 0) { var lh = 16 * layer; box(c, 140, 302 - lh, 320, lh, 3, lmFill(c, 140, 302 - lh, 320, lh)); }
        st.d.forEach(function (o) {
          var f = clamp(sg(t, 2, 5.4) * o.s, 0, 1);
          var x = lerp(o.x, lerp(o.x, 300, 0.25), f), y = lerp(o.y, 296 - o.r, ss(f));
          var a = 1 - clamp((layer - (1 - o.s * 0.5)) * 3, 0, 1);
          if (a > 0) drop(c, x, y, o.r, a);
        });
        if (mag > 0) { magnet(c, S, 230, 318, 140, 30, mag); if (mag > 0.3) for (var k = 0; k < 5; k++) arrow(c, 180 + k * 60, 160, 180 + k * 60, 190, C.mute, mag * 0.35 * (1 - layer), 1.2, 5); }
        txt(c, S, cure > 0.5 ? 'cured elastomer' : 'elastomer precursor', 300, 104, { size: 11 });
        if (cure > 0) txt(c, S, 'cure', 500, 210, { col: '#a58a46', size: 12, w: 600, a: cure * (1 - stretchP) });
        txt(c, S, 'LM ferrofluid droplets', 300, 128 - 34, { size: 0.1, a: 0 });
        c.restore();
      }
      if (stretchP > 0) {
        var st2 = 1 + 0.45 * win(t, 9.6, 10.3, 11, 11.4);
        var w = 300 * st2, x = 300 - w / 2;
        c.save(); c.globalAlpha = stretchP;
        box(c, x, 190, w, 30, 4, '#f0e6cd', '#cdb98a');
        box(c, x, 220, w, 12, 3, lmFill(c, x, 220, w, 12), '#7d8692');
        // clamps + LED circuit
        box(c, x - 22, 184, 20, 54, 3, '#d5dbe2', '#aab4bf'); box(c, x + w + 2, 184, 20, 54, 3, '#d5dbe2', '#aab4bf');
        line(c, [x - 12, 238, x - 12, 300, 280, 300], '#8d96a2', 1.5); line(c, [x + w + 12, 238, x + w + 12, 300, 320, 300], '#8d96a2', 1.5);
        glow(c, 300, 300, 34, '#f2c14e', 0.9); ball(c, 300, 300, 9, '#f2c14e');
        txt(c, S, 'insulating top', 300, 172, { size: 11 }); txt(c, S, 'conductive bottom', 300, 250, { size: 11 });
        c.restore();
      }
    }
  };
  // ---- Chemosensors 2023: nonenzymatic CGM in hypoxia (local OH- generation) ----
  SCENES['10.3390/chemosensors11020149'] = {
    T: 12.5, still: 6.4,
    caps: [[0, 'Three electrodes sit in a glass capillary implanted in tissue with little oxygen.'],
      [1.2, 'At \u22122.0 V the gold electrode splits water, and OH\u207b makes the local pH alkaline.'],
      [4.2, 'At +0.2 V glucose oxidizes directly on gold in that alkaline zone, and the anodic current follows glucose.'],
      [8.2, 'A brief +1.0 V step cleans the gold for the next cycle.'],
      [10.2, 'No enzyme, oxygen or H\u2082O\u2082 is needed, so readings hold in hypoxic tissue.']],
    init: function () { var r = rng(21), g = []; for (var i = 0; i < 14; i++) g.push({ x: 60 + r() * 220, y: 230 + r() * 140, p: r() }); var b = []; for (i = 0; i < 9; i++) b.push({ o: r(), x: r() * 2 - 1 }); return { g: g, b: b }; },
    draw: function (c, t, S, st) {
      var g = c.createLinearGradient(0, 40, 0, 390); g.addColorStop(0, '#fbeee8'); g.addColorStop(1, '#f5ddd3');
      box(c, 30, 40, 280, 350, 10, g);
      txt(c, S, 'tissue (low O\u2082)', 60, 58, { al: 'left', size: 11 });
      var her = win(t, 1.2, 1.6, 3.9, 4.3), ox = win(t, 4.2, 4.6, 7.9, 8.3), cl = win(t, 8.2, 8.5, 9.6, 10);
      var oh = sg(t, 1.3, 3.5) * (1 - sg(t, 8.4, 10));
      // capillary
      box(c, 140, 30, 60, 300, 12, 'rgba(232,240,247,.75)', '#a9bcd0', 1.4);
      var wires = [[155, C.au, 'Au'], [170, C.pt, 'Pt'], [185, C.agcl, 'Ag/AgCl']];
      wires.forEach(function (w) { line(c, [w[0], 40, w[0], 318], w[1], 4); });
      box(c, 142, 300, 56, 30, 8, 'rgba(230,236,220,.6)', 'rgba(150,160,130,.6)', 1);
      txt(c, S, 'Nafion/PU', 230, 316, { al: 'left', size: 10.5 });
      txt(c, S, 'Au', 155, 22, { size: 10.5 }); txt(c, S, 'Pt', 170, 22, { size: 10.5 }); txt(c, S, 'Ag/AgCl', 200, 22, { al: 'left', size: 10.5 });
      // OH- cloud at Au tip
      if (oh > 0) { glow(c, 155, 322, 62, '#3a63ad', oh * 0.55); txt(c, S, 'pH \u2248 11', 95, 360, { col: C.an, size: 11.5, w: 600, a: oh }); }
      // H2 bubbles
      if (her > 0) st.b.forEach(function (b) { var ph = (t * 0.7 + b.o) % 1; c.save(); c.globalAlpha = her * (1 - ph); c.strokeStyle = '#7f9bbf'; c.lineWidth = 1.2; c.beginPath(); c.arc(155 + b.x * 6, 322 - ph * 60, 2.5 + ph * 2, 0, 6.28); c.stroke(); c.restore(); });
      // glucose
      st.g.forEach(function (q, i) {
        var pull = ox * clamp(1.4 - q.p, 0, 1);
        var cyc = ((t - 4.2) * 0.5 + q.p) % 1;
        var x = lerp(q.x, 155, pull * cyc), y = lerp(q.y, 322, pull * cyc);
        var a = 1 - (pull > 0 ? ss(seg(cyc, 0.8, 1)) : 0);
        c.save(); c.globalAlpha = a; c.translate(x, y); c.strokeStyle = C.grn; c.lineWidth = 1.4; c.beginPath();
        for (var k = 0; k <= 6; k++) { var th = k / 6 * 6.28; if (k === 0) c.moveTo(5 * Math.cos(th), 5 * Math.sin(th)); else c.lineTo(5 * Math.cos(th), 5 * Math.sin(th)); }
        c.stroke(); c.restore();
      });
      if (ox > 0) glow(c, 155, 322, 22, C.grn, ox * (0.4 + 0.3 * Math.sin(t * 6)));
      if (cl > 0) glow(c, 155, 322, 30, '#f2c14e', cl);
      // potential waveform
      var E = function (u) { u = u % 12.5; return u < 1.2 ? 0 : u < 4.2 ? -2.0 : u < 8.2 ? 0.2 : u < 9.8 ? 1.0 : 0; };
      panel(c, S, 335, 46, 245, 130, 'applied potential');
      trace(c, S, function (u) { return E(u) / 2.2; }, 341, 58, 233, 106, t, 12.5, C.ink, 1.6);
      txt(c, S, '\u22122.0 V', 400, 132, { size: 10.5, a: sg(t, 1.4, 2) });
      txt(c, S, '+0.2 V', 475, 96, { size: 10.5, a: sg(t, 4.4, 5) });
      txt(c, S, '+1.0 V', 545, 70, { size: 10.5, a: sg(t, 8.4, 9) });
      panel(c, S, 335, 192, 245, 130, 'glucose current');
      var I = function (u) { return u < 4.2 || u > 8.2 ? -0.7 : -0.7 + 0.9 * Math.exp(-(u - 4.2) * 3) + 0.75 * (1 - Math.exp(-(u - 4.2) * 2.2)); };
      trace(c, S, I, 341, 204, 233, 106, t, 12.5, C.grn, 1.8);
      var a = sg(t, 10.2, 10.9);
      if (a > 0) txt(c, S, 'no enzyme \u00b7 no O\u2082 \u00b7 no H\u2082O\u2082', 457, 350, { col: C.ink, size: 12, w: 600, a: a, key: true });
    }
  };

  // ---- ACS Biomater 2023: electrochemical roughening -> echogenic needle ----
  SCENES['10.1021/acsbiomaterials.3c00807'] = {
    T: 12.5, still: 10.6,
    caps: [[0, 'A stainless-steel needle is made the anode in salt water.'],
      [2, 'Five volts for forty seconds etch the surface into a fine, rough texture.'],
      [5.2, 'A smooth needle reflects ultrasound away from the probe, so it looks faint.'],
      [8.6, 'The roughened surface scatters echoes back toward the probe, so the needle shows up bright.']],
    init: function () { var r = rng(29), rough = []; for (var i = 0; i < 80; i++) rough.push(r()); var sp = []; for (i = 0; i < 160; i++) sp.push([r(), r(), r()]); return { r: rough, sp: sp }; },
    draw: function (c, t, S, st) {
      var A = 1 - sg(t, 4.6, 5.2), B = sg(t, 4.8, 5.4), rough = sg(t, 2, 4.4), rough2 = t >= 8.4 ? 1 : 0, tr = sg(t, 8.2, 8.8);
      if (A > 0) {
        c.save(); c.globalAlpha = A;
        box(c, 60, 150, 200, 200, 10, '#eef6fc', C.waterE, 1.4); txt(c, S, 'NaCl solution', 160, 336, { size: 11 });
        // needle anode and counter
        line(c, [120, 70, 120, 300], '#9aa3ae', 5); line(c, [120, 70, 120, 300], '#e3e7ec', 2);
        line(c, [205, 90, 205, 300], '#7d8692', 3);
        line(c, [120, 70, 120, 52, 205, 52, 205, 90], '#8d96a2', 1.3);
        box(c, 148, 42, 30, 20, 3, '#fff', '#8d96a2'); txt(c, S, '5 V', 163, 52, { size: 10.5, col: C.ink });
        txt(c, S, '+ needle', 120, 316, { size: 10.5 });
        if (rough > 0) { for (var k = 0; k < 6; k++) { var ph = (t * 0.8 + k / 6) % 1; ball(c, 124 + ph * 70, 260 - k * 20, 2.4, C.an, rough * (1 - ph) * 0.7); } }
        // zoom of surface profile
        c.save(); c.beginPath(); c.arc(420, 210, 110, 0, 6.28); c.fillStyle = '#fafbfc'; c.fill(); c.strokeStyle = C.line; c.lineWidth = 1.2; c.stroke(); c.clip();
        var pts = [320, 330];
        for (var i = 0; i < 80; i++) { var x = 320 + i * 2.6; var h = rough * (st.r[i] - 0.5) * 26 + rough * Math.sin(i * 0.9) * 5; pts.push(x, 210 + h); }
        pts.push(530, 330);
        c.beginPath(); c.moveTo(pts[0], pts[1]); for (i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath();
        c.fillStyle = lmFill(c, 320, 190, 210, 140); c.fill(); c.restore();
        txt(c, S, 'needle surface', 420, 132, { size: 11 });
        txt(c, S, rough < 0.5 ? 'smooth' : 'rough after 40 s', 420, 300, { size: 11, col: rough < 0.5 ? C.mute : C.ink });
        c.restore();
      }
      if (B > 0) {
        c.save(); c.globalAlpha = B;
        // tissue + probe
        box(c, 40, 80, 300, 290, 8, '#f5ebe2', '#e2cdbb');
        box(c, 130, 50, 120, 36, 6, '#dfe5ec', '#9aa7b6'); txt(c, S, 'probe', 190, 68, { size: 11, col: C.ink });
        // needle at angle
        var nx0 = 70, ny0 = 330, nx1 = 300, ny1 = 210;
        line(c, [nx0, ny0, nx1, ny1], '#9aa3ae', 6); line(c, [nx0, ny0, nx1, ny1], '#e3e7ec', 2.4);
        var isR = rough2;
        if (isR) { // rough texture
          for (var j = 0; j < 30; j++) { var f = j / 30, px = lerp(nx0, nx1, f), py = lerp(ny0, ny1, f); c.fillStyle = 'rgba(90,100,112,.55)'; c.fillRect(px - 1, py - 4 + (j % 3), 2, 2); }
        }
        // waves
        var ph = (Math.max(0, t - 4.8) * 0.55) % 1;
        c.save(); c.strokeStyle = 'rgba(58,99,173,.5)'; c.lineWidth = 1.2;
        for (var w = 0; w < 3; w++) { var q = (ph + w / 3) % 1; c.globalAlpha = B * (1 - q) * 0.8; c.beginPath(); c.arc(190, 86, 20 + q * 170, 0.35, 2.8); c.stroke(); }
        c.restore();
        var hitx = 200, hity = lerp(ny0, ny1, (200 - nx0) / (nx1 - nx0));
        if (!isR) { arrow(c, hitx, hity, hitx + 90, hity - 120 + 60, '#3a63ad', 0.65, 1.6); txt(c, S, 'reflected away', 300, 160, { size: 10.5, col: C.an }); }
        else { for (var k2 = -2; k2 <= 2; k2++) { var ex = hitx + k2 * 34, ey = lerp(ny0, ny1, (ex - nx0) / (nx1 - nx0)); arrow(c, ex, ey - 6, lerp(ex, 190, 0.55), lerp(ey, 90, 0.55), '#3a63ad', 0.55, 1.3, 5); } txt(c, S, 'scattered back', 300, 160, { size: 10.5, col: C.an }); }
        // B-mode image
        box(c, 370, 80, 210, 290, 8, '#1b1f25');
        st.sp.forEach(function (p) { c.fillStyle = 'rgba(255,255,255,' + (0.05 + p[2] * 0.12) + ')'; c.fillRect(372 + p[0] * 206, 82 + p[1] * 286, 2, 1.5); });
        var br = isR ? 0.95 : 0.22;
        c.save(); c.globalAlpha = B * br; line(c, [400, 330, 560, 210], '#ffffff', 5); c.globalAlpha = B * br * 0.35; line(c, [400, 330, 560, 210], '#ffffff', 14); c.restore();
        txt(c, S, 'ultrasound image', 475, 96, { size: 11, col: '#c9d1db' });
        txt(c, S, isR ? 'rough: bright' : 'smooth: faint', 475, 350, { size: 11.5, w: 600, col: isR ? '#ffffff' : '#9aa3ae', a: isR ? tr : 1 });
        c.restore();
      }
    }
  };

  // ---- Biosensors 2023: shape-programmable helical LM fibres ----
  SCENES['10.3390/bios13010028'] = {
    T: 12.5, still: 10.8,
    caps: [[0, 'A solid gallium wire, still workable below 29.8 \u00b0C, is wound into a helix.'],
      [3, 'A polyurethane coat is dip-cast around it.'],
      [5, 'Warming melts the core, but the coat keeps the helical shape.'],
      [7.2, 'Stretching unwinds the helix instead of thinning the metal, so resistance barely changes.']],
    draw: function (c, t, S) {
      var wind = sg(t, 0.3, 2.8), coat = sg(t, 3, 4.4), melt = sg(t, 5, 6.2), str = sg(t, 7.2, 11);
      var L = lerp(250, 470, str), turns = 7, wireLen = 900;
      var A = 26 * (1 - 0.72 * str) * wind;
      var x0 = 300 - L / 2, yc = 170;
      var pts = [], N = 300;
      for (var i = 0; i <= N; i++) { var s = i / N; pts.push([x0 + L * s, yc + A * Math.sin(2 * Math.PI * turns * s), Math.cos(2 * Math.PI * turns * s)]); }
      // coat
      if (coat > 0) { c.save(); c.globalAlpha = coat; box(c, x0 - 10, yc - A - 12, L + 20, 2 * A + 24, A + 12, 'rgba(214,226,238,.55)', 'rgba(140,160,185,.7)', 1.2); c.restore(); }
      // back then front
      [false, true].forEach(function (front) {
        for (var i = 0; i < N; i++) {
          var p = pts[i], q = pts[i + 1]; if ((p[2] > 0) !== front) continue;
          c.strokeStyle = front ? (melt > 0.5 ? '#d7dde4' : '#bfc6cf') : '#8d96a2'; c.lineWidth = front ? 5.5 : 4.5; c.lineCap = 'round';
          c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke();
          if (front && melt > 0) { c.strokeStyle = 'rgba(255,255,255,' + (0.7 * melt) + ')'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(p[0], p[1] - 1.3); c.lineTo(q[0], q[1] - 1.3); c.stroke(); }
        }
      });
      if (wind < 1) { // straight remainder of wire being fed
        line(c, [x0 + L, yc, x0 + L + 80 * (1 - wind), yc], '#bfc6cf', 5.5);
      }
      if (melt > 0 && str < 0.05) { heatWaves(c, 250, 240, 100, t, win(t, 5, 5.4, 6.6, 7)); txt(c, S, 'core melts', 300, 260, { col: C.heat, size: 11.5, a: win(t, 5, 5.4, 6.6, 7) }); }
      // clamps when stretching
      if (str > 0) { box(c, x0 - 34, yc - 30, 22, 60, 3, '#d5dbe2', '#aab4bf'); box(c, x0 + L + 12, yc - 30, 22, 60, 3, '#d5dbe2', '#aab4bf'); arrow(c, x0 - 40, yc, x0 - 70, yc, C.mute, str, 1.4, 6); arrow(c, x0 + L + 40, yc, x0 + L + 70, yc, C.mute, str, 1.4, 6); }
      txt(c, S, melt > 0.5 ? 'liquid Ga core' : 'solid Ga wire', 300, 70, { size: 11 });
      if (coat > 0) txt(c, S, 'PU sheath', 300, 92, { size: 11, a: coat });
      // R vs strain panel
      var pa = sg(t, 7.2, 7.8);
      if (pa > 0) {
        c.save(); c.globalAlpha = pa;
        panel(c, S, 120, 268, 360, 110, 'R / R\u2080');
        var eps = str * 283;
        trace(c, S, function (u) { return -0.4 + 0.03 * u / 283; }, 130, 280, 340, 90, eps, 300, C.ecg, 2);
        txt(c, S, 'strain ' + Math.round(eps) + ' %', 470, 364, { al: 'right', size: 11, col: C.ink });
        c.restore();
      }
    }
  };

  // ---- Bios Bioelectron 2023: thermoresponsive hydrogel programs sweat handling ----
  SCENES['10.1016/j.bios.2023.115412'] = {
    T: 13, still: 8.6,
    caps: [[0, 'A thermoresponsive hydrogel quietly absorbs sweat secreted at rest.'],
      [4, 'Heating it above 42 \u00b0C collapses the gel and pushes the sweat into the channel.'],
      [6.8, 'A second gel releases its preloaded reagent on its own heating cue.'],
      [9.6, 'Programmed heating runs one-step glucose tests or a multi-step cortisol immunoassay.']],
    init: function () { var r = rng(41), d = []; for (var i = 0; i < 18; i++) d.push({ x: r(), o: r() }); return { d: d }; },
    draw: function (c, t, S, st) {
      skinBlock(c, 30, 300, 540, 90);
      for (var k = 0; k < 3; k++) line(c, [130 + k * 30, 300, 130 + k * 30, 350], '#d9b49a', 3);
      // channel
      box(c, 60, 150, 470, 26, 6, '#f7fafc', '#b9c6d4');
      txt(c, S, 'microfluidic channel', 300, 138, { size: 10.5 });
      // electrode
      box(c, 470, 154, 44, 18, 3, '#d8c48c', '#b49a55'); txt(c, S, 'sensor', 492, 194, { size: 10.5 });
      var swell = sg(t, 0.4, 4), h1 = win(t, 4, 4.4, 6.2, 6.6), col1 = sg(t, 4.2, 5.6);
      var h2 = win(t, 6.8, 7.2, 9, 9.4), col2 = sg(t, 7, 8.4);
      // gel 1 size
      var g1 = lerp(lerp(46, 62, swell), 30, col1);
      var gx = 160, gy = 240;
      var tint1 = swell * (1 - col1 * 0.8);
      c.save(); rr(c, gx - g1, gy - g1 * 0.55, 2 * g1, g1 * 1.1, 14);
      var gg = c.createLinearGradient(0, gy - g1, 0, gy + g1); gg.addColorStop(0, mix('#f4f8fd', '#cfe3f6', tint1)); gg.addColorStop(1, mix('#dce7f4', '#a9cdee', tint1));
      c.fillStyle = gg; c.fill(); c.strokeStyle = C.gelE; c.lineWidth = 1.2; c.stroke(); c.restore();
      // heater 1 (serpentine under gel)
      var hp = []; for (k = 0; k <= 8; k++) { hp.push(110 + k * 12.5, k % 2 ? 292 : 284); }
      line(c, hp, h1 > 0 ? mix('#c3cad3', '#ef8f4a', h1) : '#c3cad3', 2.2);
      if (h1 > 0) { glow(c, 160, 288, 60, C.heat, h1 * 0.6); txt(c, S, '42 \u00b0C', 240, 285, { col: C.heat, size: 11.5, w: 600, a: h1 }); }
      // sweat droplets rising into gel
      st.d.forEach(function (o) { var ph = (t * 0.35 + o.o) % 1; if (t > 4) return; ball(c, 120 + o.x * 80, lerp(300, gy, ph), 2.4, '#5f9fd6', swell > 0 ? 0.8 * (1 - ph) : 0); });
      txt(c, S, 'collection gel', 160, 318 - 0, { size: 10.5, a: 0 });
      txt(c, S, 'sweat-collecting gel', gx - 8, 192, { al: 'right', size: 10.5 });
      // gel 2 with reagent
      var r2 = lerp(36, 22, col2), rx2 = 330, ry2 = 240;
      c.save(); rr(c, rx2 - r2, ry2 - r2 * 0.6, 2 * r2, r2 * 1.2, 12);
      var g2 = c.createLinearGradient(0, ry2 - r2, 0, ry2 + r2); g2.addColorStop(0, mix('#f1ecf8', '#f4f8fd', col2)); g2.addColorStop(1, mix('#cdbfe6', '#dce7f4', col2));
      c.fillStyle = g2; c.fill(); c.strokeStyle = '#b3a3d4'; c.lineWidth = 1.2; c.stroke(); c.restore();
      hp = []; for (k = 0; k <= 6; k++) hp.push(295 + k * 12, k % 2 ? 292 : 284);
      line(c, hp, h2 > 0 ? mix('#c3cad3', '#ef8f4a', h2) : '#c3cad3', 2.2);
      if (h2 > 0) glow(c, 330, 288, 50, C.heat, h2 * 0.6);
      txt(c, S, 'reagent gel', rx2 + 8, 192, { al: 'left', size: 10.5 });
      // risers
      line(c, [gx, gy - g1 * 0.55, gx, 176], '#b9c6d4', 1, 0.8); line(c, [rx2, ry2 - r2 * 0.6, rx2, 176], '#b9c6d4', 1, 0.8);
      // flows in channel
      var f1 = sg(t, 4.4, 6.4);
      if (f1 > 0) { c.save(); c.fillStyle = rgba('#5f9fd6', 0.45); rr(c, gx, 155, (470 - gx) * f1, 16, 4); c.fill(); c.restore(); }
      var f2 = sg(t, 7.2, 9.2);
      if (f2 > 0) { c.save(); c.fillStyle = rgba('#7a5ea8', 0.4); rr(c, rx2, 157, (470 - rx2) * f2, 12, 4); c.fill(); c.restore(); }
      // signal
      panel(c, S, 380, 40, 200, 84, 'signal');
      trace(c, S, function (u) { return -0.7 + 0.6 * sg(u, 6, 6.8) + 0.7 * sg(u, 9, 9.8); }, 386, 52, 188, 64, t, 13, C.ecg, 1.8);
      var a = sg(t, 9.6, 10.3);
      if (a > 0) { txt(c, S, 'glucose: one step', 110, 56, { al: 'left', size: 11.5, col: C.ink, a: a }); txt(c, S, 'cortisol: multi-step', 110, 80, { al: 'left', size: 11.5, col: C.pur, a: a }); }
    }
  };

  // ---- TrAC 2022 review: tumor-on-chips with electrochemical sensors ----
  SCENES['10.1016/j.trac.2022.116640'] = {
    T: 13.5, still: 12,
    caps: [[0, 'This review follows tumor-on-chips that model how a tumor grows,'],
      [3, 'how it recruits a blood supply,'],
      [5.8, 'and how its cells enter and leave the vessels.'],
      [8.8, 'Electrochemical sensors built into the chip read cells, proteins, nucleic acids and metabolites at each stage.']],
    init: function () { var r = rng(51), cells = []; for (var i = 0; i < 26; i++) { var a = r() * 6.28, d = Math.sqrt(r()); cells.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, o: r() }); } return { cells: cells }; },
    draw: function (c, t, S, st) {
      box(c, 40, 34, 520, 226, 16, '#f7fafc', '#b9c6d4', 1.4);
      // vessel channel
      var vs = sg(t, 3, 5);
      box(c, 60, 56, 480, 40, 12, mix('#f7fafc', '#f6dcd8', vs), mix('#d5dde6', '#d99c95', vs), 1.2);
      if (vs > 0) {
        c.save(); c.globalAlpha = vs; c.setLineDash([6, 4]); c.strokeStyle = '#c77b72'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(70, 96); c.lineTo(530, 96); c.stroke(); c.restore();
        for (var k = 0; k < 8; k++) { var fx = 70 + ((t * 50 + k * 60) % 460); c.save(); c.globalAlpha = vs * 0.8; c.beginPath(); c.ellipse(fx, 76, 6, 3.5, 0, 0, 6.28); c.fillStyle = '#d0574b'; c.fill(); c.restore(); }
        txt(c, S, 'vessel channel', 300, 44 + 0, { size: 10.5, a: 0 });
      }
      // tumor chamber
      box(c, 120, 120, 200, 120, 14, '#fbfcfd', '#d5dde6');
      var grow = sg(t, 0.2, 3);
      st.cells.forEach(function (q, i) {
        if (q.o > grow) return;
        var R = 44 * Math.sqrt(grow);
        ball(c, 220 + q.x * R, 180 + q.y * R * 0.85, 7, '#b77fb3', 0.9);
      });
      txt(c, S, 'tumor', 220, 250 - 0, { size: 10.5, a: 0 });
      // migrating cell: intravasation then extravasation
      var m1 = sg(t, 5.8, 7.2), m2 = sg(t, 7.2, 8.4), m3 = sg(t, 8.4, 9.6);
      if (t > 5.8) {
        var x = 250, y = 160;
        if (m1 < 1) { x = lerp(250, 300, m1); y = lerp(160, 80, m1); }
        else if (m2 < 1) { x = lerp(300, 440, m2); y = 78; }
        else { x = lerp(440, 470, m3); y = lerp(80, 170, m3); }
        ball(c, x, y, 7.5, '#9b5e97'); glow(c, x, y, 18, '#9b5e97', 0.5);
      }
      if (t > 8.4) { box(c, 400, 120, 140, 120, 14, '#fbfcfd', '#d5dde6'); txt(c, S, 'distant tissue', 470, 225, { size: 10.5, a: sg(t, 8.4, 9) }); }
      txt(c, S, 'tumor chamber', 220, 230, { size: 10.5 });
      txt(c, S, 'vessel', 300, 76, { size: 10.5, col: '#a3534b', a: vs });
      // sensors
      var labels = ['cells', 'proteins', 'nucleic acids', 'metabolites'], cols = [C.pur, C.ecg, C.grn, C.pulse];
      for (k = 0; k < 4; k++) {
        var on = sg(t, 8.8 + k * 0.7, 9.5 + k * 0.7), x0 = 50 + k * 130;
        box(c, x0, 280, 115, 100, 8, '#fcfdfe', on > 0 ? mix('#e3e8ee', cols[k], on * 0.6) : '#e3e8ee');
        // electrode symbol
        c.save(); c.globalAlpha = 0.9; box(c, x0 + 10, 360, 95, 8, 2, lmFill(c, x0 + 10, 360, 95, 8)); c.restore();
        txt(c, S, labels[k], x0 + 57, 294, { size: 11, col: on > 0.5 ? cols[k] : C.mute });
        (function (kk, x0, on) {
          trace(c, S, function (u) {
            var v = u / 3;
            if (kk === 0) return -0.6 + 1.1 * ss(v);
            if (kk === 1) return -0.6 + 1.0 * (1 - Math.exp(-v * 3));
            if (kk === 2) return -0.6 + 1.1 * gauss(v, 0.55, 0.16);
            return -0.2 + 0.5 * Math.sin(v * 9) * 0.6 + 0.3 * v;
          }, x0 + 8, 304, 99, 50, on * 3, 3, cols[kk], 1.6);
        })(k, x0, on);
      }
    }
  };

  // ---- ACA 2022: thermometer-inspired two-step amylase strip ----
  SCENES['10.1016/j.aca.2022.339770'] = {
    T: 13, still: 11.6,
    caps: [[0, 'Saliva wicks into the reaction chamber, where dried starch waits.'],
      [2.4, 'Salivary amylase cuts starch into maltose. A curved hydrophobic channel holds the liquid in place.'],
      [4.6, 'A shake, like resetting a mercury thermometer, pushes it past the valve into two half-cells.'],
      [6.8, 'In the alkaline half-cell, maltose reduces ferricyanide. The neutral half-cell barely changes.'],
      [9.2, 'The two half-cells now differ in redox ratio, and their potential difference reports amylase.']],
    init: function () { var r = rng(61), s = []; for (var i = 0; i < 16; i++) s.push({ x: r(), y: r() }); return { s: s }; },
    draw: function (c, t, S, st) {
      var shake = win(t, 4.6, 4.8, 5.6, 5.9) * Math.sin(t * 40) * 6;
      c.save(); c.translate(shake, 0);
      box(c, 30, 70, 470, 250, 12, '#fdfdfc', '#cfd6de', 1.4);
      var fill = sg(t, 0.2, 2.2), pass = sg(t, 4.9, 6.4), react = sg(t, 6.8, 8.8);
      // chamber
      box(c, 60, 150, 150, 90, 30, '#f6f8fa', '#b9c6d4');
      if (fill > 0) { c.save(); rr(c, 60, 150, 150 * fill, 90, 30); c.clip(); c.fillStyle = rgba('#5f9fd6', 0.3); c.fillRect(60, 150, 150, 90); c.restore(); }
      st.s.forEach(function (q) { var m = sg(t, 2.4 + q.x, 3.6 + q.x); var x = 75 + q.x * 120, y = 162 + q.y * 66; ball(c, x, y, 3, mix('#cdb57a', '#5fa37a', m), 1 - pass * 0.7); });
      txt(c, S, 'starch \u2192 maltose', 135, 258, { size: 10.5 });
      // curved hydrophobic valve
      var vpath = [210, 195, 235, 195, 245, 160, 262, 160, 272, 230, 290, 230, 300, 195, 320, 195];
      line(c, vpath, '#c9ced6', 16); line(c, vpath, '#eef0f3', 12);
      c.save(); c.setLineDash([2, 3]); line(c, vpath, '#a3acb8', 1.2); c.restore();
      if (pass > 0) { var n = Math.floor(pass * (vpath.length / 2 - 1)); var sub = vpath.slice(0, 2 + n * 2); if (sub.length >= 4) line(c, sub, rgba('#5f9fd6', 0.6), 10); }
      txt(c, S, 'hydrophobic valve', 265, 252, { size: 10.5 });
      // gelatin bridge + half cells
      box(c, 320, 180, 22, 30, 4, '#f4c9d2', '#d99aa8');
      var A = [342, 110, 140, 26], B = [342, 270, 140, 26];
      line(c, [331, 180, 331, 123, 342, 123], '#c9d1db', 1.5); line(c, [331, 210, 331, 283, 342, 283], '#c9d1db', 1.5);
      var yA = mix('#f5e08a', '#f3f1e3', react), yB = '#f5e08a';
      box(c, A[0], A[1], A[2], A[3], 6, pass > 0.8 ? yA : '#f6f8fa', '#b9c6d4'); box(c, B[0], B[1], B[2], B[3], 6, pass > 0.8 ? yB : '#f6f8fa', '#b9c6d4');
      txt(c, S, 'half-cell A \u00b7 pH 12', 412, 98, { size: 10.5 }); txt(c, S, 'half-cell B \u00b7 neutral', 412, 310, { size: 10.5 });
      // carbon electrodes
      box(c, 470, 110, 14, 26, 2, '#3c4048'); box(c, 470, 270, 14, 26, 2, '#3c4048');
      if (react > 0) txt(c, S, 'Fe(CN)\u2086\u00b3\u207b \u2192 Fe(CN)\u2086\u2074\u207b', 412, 156, { size: 10.5, col: C.grn, a: react });
      c.restore();
      if (Math.abs(shake) > 0.1) { arrow(c, 250, 345, 200, 345, C.mute, 0.7, 1.4, 6); arrow(c, 300, 345, 350, 345, C.mute, 0.7, 1.4, 6); txt(c, S, 'shake', 275, 345, { size: 11, col: C.ink }); }
      // meter
      box(c, 515, 150, 70, 100, 8, '#ffffff', '#b9c6d4');
      line(c, [484, 123, 530, 123, 530, 150], '#8d96a2', 1.2); line(c, [484, 283, 530, 283, 530, 250], '#8d96a2', 1.2);
      var dE = 38.9 * sg(t, 9.2, 10.8);
      txt(c, S, '\u0394E', 550, 178, { size: 12, col: C.mute, key: false });
      txt(c, S, Math.round(dE) + ' mV', 550, 206, { size: 15, col: C.ink, w: 600, key: true });
    }
  };
  // shared: Ni-loaded LM blob
  function niBlob(c, x, y, rx, ry, specks, a) {
    c.save(); if (a != null) c.globalAlpha *= a;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 6.2832);
    var g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.5, 2, x, y, Math.max(rx, ry));
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#c9d0d8'); g.addColorStop(1, '#7a8491');
    c.fillStyle = g; c.fill(); c.clip();
    if (specks) specks.forEach(function (s) { c.fillStyle = 'rgba(55,60,70,.55)'; c.beginPath(); c.arc(x + s[0] * rx, y + s[1] * ry, 1.4, 0, 6.28); c.fill(); });
    c.restore();
  }
  function speckSet(seed, n) { var r = rng(seed), a = []; for (var i = 0; i < n; i++) { var th = r() * 6.28, d = Math.sqrt(r()) * 0.85; a.push([Math.cos(th) * d, Math.sin(th) * d]); } return a; }

  // ---- AMI 2022: surface-embedded LM by magnetic printing into laser grooves ----
  SCENES['10.1021/acsami.2c15282'] = {
    T: 12.5, still: 10,
    caps: [[0, 'A laser cuts microgrooves through a tape mask into soft PDMS.'],
      [2, 'A magnet underneath drags magnetic liquid metal across the surface, overcoming its surface tension.'],
      [4.2, 'The metal fills each groove as it passes.'],
      [6.2, 'Peeling the tape and wiping the surface leave the metal flush inside the grooves.'],
      [8.2, 'Embedded below the surface, the circuit survives rubbing, washing and peeling.']],
    init: function () { return { sp: speckSet(3, 30) }; },
    draw: function (c, t, S, st) {
      var gx = [170, 240, 310, 380, 450], gw = 16, gd = 28, top = 200;
      var cut = sg(t, 0.2, 1.8), mx = lerp(80, 540, sg(t, 2, 6)), peel = sg(t, 6.2, 7.2), wipe = sg(t, 7.2, 8), rub = t > 8.4 ? Math.sin((t - 8.4) * 3.2) : 0;
      // PDMS
      c.save(); var g = c.createLinearGradient(0, top, 0, 290); g.addColorStop(0, '#f2f6f9'); g.addColorStop(1, '#dfe7ee');
      c.beginPath(); c.moveTo(60, top);
      gx.forEach(function (x, i) { var d = gd * clamp(cut * 5 - i, 0, 1); c.lineTo(x - gw / 2, top); c.lineTo(x - gw / 2, top + d); c.lineTo(x + gw / 2, top + d); c.lineTo(x + gw / 2, top); });
      c.lineTo(540, top); c.lineTo(540, 290); c.lineTo(60, 290); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = '#b8c4d0'; c.stroke(); c.restore();
      txt(c, S, 'PDMS', 560, 260, { al: 'left', size: 11 });
      // filled grooves
      gx.forEach(function (x, i) {
        var f = clamp((mx - x) / 30, 0, 1);
        if (f > 0) box(c, x - gw / 2 + 1, top + 1, gw - 2, gd - 2, 2, lmFill(c, x - 8, top, 16, gd));
      });
      // tape
      if (peel < 1) {
        c.save(); c.globalAlpha = 1 - peel;
        c.translate(60, top - peel * 46);
        c.fillStyle = '#f3e4a6'; gx.reduce(function (px, x) { c.fillRect(px - 60, -7, x - gw / 2 - px, 7); return x + gw / 2; }, 60); c.fillRect(gx[4] + gw / 2 - 60, -7, 540 - gx[4] - gw / 2, 7);
        c.restore();
        txt(c, S, 'tape', 548, 196, { al: 'left', size: 11, a: 1 - peel });
      }
      // laser
      if (cut > 0 && cut < 1) { var lx = lerp(150, 470, cut); c.save(); c.globalAlpha = 0.7; line(c, [lx, 60, lx, top], '#d64848', 2); glow(c, lx, top, 18, '#d64848', 0.8); c.restore(); txt(c, S, 'laser', lx, 50, { col: '#c24a4a', size: 11 }); }
      // LM blob + magnet
      var mag = win(t, 1.8, 2.2, 6, 6.3);
      if (mag > 0) {
        niBlob(c, mx, top - 14, 38, 12, st.sp, mag);
        magnet(c, S, mx - 40, 306, 80, 24, mag);
        arrow(c, mx + 46, 318, mx + 76, 318, C.mute, mag * 0.6, 1.3, 5);
        txt(c, S, 'magnetic liquid metal', mx, top - 40, { size: 11, a: mag });
      }
      // swab
      var sw = Math.max(wipe * (1 - sg(t, 8, 8.4)), t > 8.4 ? 1 : 0);
      if (sw > 0) {
        var sx = t < 8.4 ? lerp(80, 520, wipe) : 310 + rub * 150;
        c.save(); c.globalAlpha = sw; line(c, [sx, top - 16, sx + 30, top - 90], '#d9dde3', 4); c.beginPath(); c.ellipse(sx, top - 9, 14, 8, 0, 0, 6.28); c.fillStyle = '#ffffff'; c.fill(); c.strokeStyle = '#c3cad3'; c.stroke(); c.restore();
      }
      var a = sg(t, 8.4, 9.2);
      if (a > 0) txt(c, S, 'metal stays in the grooves', 300, 330, { col: C.ink, size: 12, w: 600, a: a });
    }
  };

  // ---- AMI 2021: perceptive LM-LCE actuator (parallel-circuit current steering) ----
  SCENES['10.1021/acsami.0c20418'] = {
    T: 12.5, still: 6.6,
    caps: [[0, 'Magnetic printing writes liquid-metal circuits straight onto a liquid-crystal elastomer.'],
      [2.2, 'Two circuits share a constant current. Pressing the soft one raises its resistance.'],
      [4.2, 'More current now flows through the circuit on the elastomer, and its Joule heat bends the leaves shut.'],
      [8.2, 'Release the touch and the current shifts back, so the trap reopens. Sensing, control and actuation share one circuit.']],
    draw: function (c, t, S) {
      var press = win(t, 2.4, 3.2, 8, 8.6);
      var R1 = 1 + 1.6 * press, R2 = 1, I2 = R1 / (R1 + R2);
      var heat = clamp((I2 - 0.5) / 0.22, 0, 1);
      var hs = sg(t, 4, 6.6) * (1 - sg(t, 8.6, 11));
      heat = Math.min(heat, hs + 0.0001) || 0;
      // circuit schematic
      box(c, 30, 40, 250, 150, 8, '#fcfdfe', C.grid);
      txt(c, S, 'I\u2080', 54, 115, { col: C.ink, size: 13, w: 600 });
      line(c, [70, 115, 100, 115], C.ink, 1.4); line(c, [100, 70, 100, 160], C.ink, 1.4); line(c, [250, 70, 250, 160], C.ink, 1.4);
      line(c, [100, 70, 140, 70], C.ink, 1.4); line(c, [210, 70, 250, 70], C.ink, 1.4); line(c, [100, 160, 140, 160], C.ink, 1.4); line(c, [210, 160, 250, 160], C.ink, 1.4);
      box(c, 140, 60, 70, 20, 3, mix('#ffffff', '#e8d8f0', press), C.ink, 1.2); box(c, 140, 150, 70, 20, 3, mix('#ffffff', '#fde2cf', heat), C.ink, 1.2);
      txt(c, S, 'R\u2081 sense', 175, 48, { size: 11 }); txt(c, S, 'R\u2082 heater', 175, 182, { size: 11 });
      // current bars
      var b1 = (1 - I2) * 2, b2 = I2 * 2;
      line(c, [118, 88, 118 + 60 * b1, 88], C.pur, 4, 0.75); line(c, [118, 142, 118 + 60 * b2, 142], C.heat, 4, 0.85);
      txt(c, S, 'I\u2082 = I\u2080\u00b7R\u2081/(R\u2081+R\u2082)', 155, 205, { size: 11, col: C.ink });
      // sense pad (soft silicone) with serpentine
      var py = 300 + 4 * press;
      box(c, 50, 290, 200, 40, 10, '#eef1f6', '#c1cad6');
      var sp = []; for (var k = 0; k <= 10; k++) sp.push(70 + k * 16, k % 2 ? py + 18 : py + 2);
      line(c, sp, '#7d8692', 5); line(c, sp, '#d9dee4', 2.6);
      txt(c, S, 'soft pad (R\u2081)', 150, 352, { size: 11 });
      // finger
      var fy = lerp(-60, 0, press);
      if (press > 0.01) { c.save(); c.globalAlpha = Math.min(1, press * 2); rr(c, 112, 214 + fy, 76, 76, 34); var fg = c.createLinearGradient(0, 214 + fy, 0, 290 + fy); fg.addColorStop(0, '#f6dccb'); fg.addColorStop(1, '#e9bda1'); c.fillStyle = fg; c.fill(); c.restore(); }
      // flytrap leaves
      var bx = 440, by = 320, open = lerp(0.95, 0.18, heat);
      box(c, 380, by, 120, 18, 4, '#dfe5ec', '#b0bac6');
      [-1, 1].forEach(function (sgn) {
        c.save(); c.translate(bx + sgn * 8, by); c.rotate(sgn * open);
        // leaf (LCE) with LM serpentine
        box(c, -9, -150, 18, 150, 9, '#f1dfb4', '#c9a96a', 1.2);
        var lp = []; for (var j = 0; j <= 9; j++) lp.push(j % 2 ? 4 : -4, -12 - j * 14);
        line(c, lp, '#7d8692', 3.6); line(c, lp, '#d9dee4', 1.8);
        c.restore();
      });
      if (heat > 0.05) glow(c, bx, by - 70, 80, C.heat, heat * 0.6);
      txt(c, S, 'LCE leaves (R\u2082)', bx, 360, { size: 11 });
    }
  };

  // ---- AELM 2020: high-resolution LM patterning on hydrogel + self-healing ----
  SCENES['10.1002/aelm.201900721'] = {
    T: 13, still: 8.2,
    caps: [[0, 'A thin PET film rests on a wet hydrogel.'],
      [1.8, 'A laser cuts the circuit pattern into the film, so the mask is made in place.'],
      [3.4, 'A magnet below drags Ni-loaded liquid metal over the mask and presses it onto the gel.'],
      [7, 'Peeling the mask leaves fine liquid-metal lines on the hydrogel.'],
      [8.8, 'Cut the device and press it back: hydrogen bonds heal the gel, and the liquid metal flows together.']],
    init: function () { return { sp: speckSet(8, 30) }; },
    draw: function (c, t, S, st) {
      var top = 220, slots = [[150, 40], [240, 18], [300, 18], [360, 18], [430, 40]];
      var cut = sg(t, 1.8, 3.2), mx = lerp(90, 520, sg(t, 3.4, 6.8)), peel = sg(t, 7, 8), split = win(t, 8.8, 9.6, 10.8, 11.8);
      var gap = 26 * split;
      var drawGel = function (x0, x1, dx) {
        c.save(); var g = c.createLinearGradient(0, top, 0, 300); g.addColorStop(0, '#e9f2fb'); g.addColorStop(1, '#cfe0f2');
        box(c, x0 + dx, top, x1 - x0, 80, 6, g, C.gelE, 1.2); c.restore();
      };
      drawGel(60, 300, -gap / 2); drawGel(300, 540, gap / 2);
      txt(c, S, 'PVA hydrogel', 300, 318, { size: 11 });
      // LM lines on gel
      slots.forEach(function (s) {
        var f = clamp((mx - s[0]) / 30, 0, 1) * (t > 3.4 ? 1 : 0);
        if (f <= 0) return;
        var x = s[0] - s[1] / 2, w = s[1];
        if (x < 300 && x + w > 300 && gap > 0.5) {
          box(c, x - gap / 2, top - 8, 300 - x, 8, 3, lmFill(c, x, top - 8, w, 8), '#7d8692', 0.8); box(c, 300 + gap / 2, top - 8, x + w - 300, 8, 3, lmFill(c, x, top - 8, w, 8), '#7d8692', 0.8);
        } else box(c, x + (x < 300 ? -gap / 2 : gap / 2), top - 8, w, 8, 3, lmFill(c, x, top - 8, w, 8), '#7d8692', 0.8);
      });
      // PET mask
      if (peel < 1) {
        c.save(); c.globalAlpha = (t > 0.4 ? sg(t, 0.4, 1.2) : 0) * (1 - peel); c.translate(0, -peel * 30);
        c.fillStyle = '#eceff3'; c.strokeStyle = '#b8c1cc';
        var px = 60;
        slots.forEach(function (s, i) { var open = clamp(cut * 5 - i, 0, 1) * s[1]; c.fillRect(px, top - 8, s[0] - open / 2 - px, 8); px = s[0] + open / 2; });
        c.fillRect(px, top - 8, 540 - px, 8); c.restore();
        txt(c, S, 'PET', 548, top - 4, { al: 'left', size: 11, a: 1 - peel });
      }
      if (cut > 0 && cut < 1) { var lx = lerp(140, 450, cut); line(c, [lx, 70, lx, top - 8], '#d64848', 2, 0.7); glow(c, lx, top - 8, 16, '#d64848', 0.8); txt(c, S, 'laser', lx, 60, { col: '#c24a4a', size: 11 }); }
      var mag = win(t, 3.2, 3.6, 6.8, 7.1);
      if (mag > 0) { niBlob(c, mx, top - 22, 40, 13, st.sp, mag); magnet(c, S, mx - 40, 312 + 8, 80, 24, mag); txt(c, S, 'LM + Ni microparticles', mx, top - 50, { size: 11, a: mag }); }
      if (split > 0.02) { txt(c, S, 'cut', 300, 190, { col: C.cat, size: 11.5, w: 600, a: split }); }
      var heal = sg(t, 11.2, 12);
      if (heal > 0) txt(c, S, 'healed: gel and circuit reconnect', 300, 360, { col: C.grn, size: 12, w: 600, a: heal });
    }
  };

  // ---- Talanta 2020: thread-wicked capillary microfluidics for sweat Na+ ----
  SCENES['10.1016/j.talanta.2020.120786'] = {
    T: 12.5, still: 11,
    caps: [[0, 'Sweat beads on the skin under a soft adhesive patch.'],
      [2.4, 'Polyester threads wick it up by capillarity, the way cloth wipes a brow.'],
      [5, 'The threads feed a hydrophilic channel, so the sweat flows on with no pump.'],
      [8, 'A Na\u207a-selective electrode in the channel reads fresh sweat continuously and never touches the skin.']],
    init: function () { var r = rng(71), d = []; for (var i = 0; i < 12; i++) d.push({ x: 80 + r() * 150, o: r() }); return { d: d }; },
    draw: function (c, t, S, st) {
      skinBlock(c, 30, 300, 540, 90);
      for (var k = 0; k < 4; k++) line(c, [95 + k * 40, 300, 95 + k * 40, 345], '#d9b49a', 3);
      // patch layers
      box(c, 50, 280, 50, 14, 3, '#efe9df', '#d8cdbb'); box(c, 250, 280, 300, 14, 3, '#efe9df', '#d8cdbb');
      txt(c, S, 'medical tape', 400, 272, { size: 10.5 });
      box(c, 140, 206, 410, 28, 6, '#f7fafc', '#b9c6d4');
      txt(c, S, 'hydrophilic channel', 330, 194, { size: 10.5 });
      // sweat beads
      var bead = sg(t, 0.2, 2.4), wick = sg(t, 2.4, 5);
      st.d.forEach(function (o) { var a = bead * (1 - clamp(wick * 1.4 - o.o * 0.4, 0, 1)); if (a > 0) ball(c, o.x, 296, 3 + 2 * bead, '#6fa8da', a); });
      // threads
      var thread = [[80, 294, 150, 290, 170, 270, 170, 234], [120, 294, 160, 290, 172, 270, 172, 234], [200, 294, 182, 290, 174, 270, 174, 234], [235, 294, 188, 288, 176, 270, 176, 234]];
      thread.forEach(function (p) { line(c, p, mix('#d3cbbf', '#4f8fcf', wick), 2.6); });
      txt(c, S, 'threads', 220, 255, { size: 10.5 });
      // channel flow
      var flow = sg(t, 5, 8.2);
      if (flow > 0) { c.save(); c.fillStyle = rgba('#5f9fd6', 0.4); rr(c, 170, 212, 370 * flow, 16, 4); c.fill(); c.restore(); }
      for (k = 0; k < 7 && flow > 0.15; k++) { var fx = 175 + ((t * 42 + k * 52) % 360) * flow; ball(c, fx, 220, 2.2, '#4a8ccc', 0.6); }
      // electrodes in channel
      box(c, 330, 228, 30, 6, 1, '#3c4048'); box(c, 380, 228, 30, 6, 1, '#9a8f86');
      txt(c, S, 'Na\u207a ISE', 345, 248, { size: 10.5 }); txt(c, S, 'ref.', 395, 248, { size: 10.5 });
      // outlet
      line(c, [540, 206, 540, 180], '#b9c6d4', 3);
      if (flow > 0.95) ball(c, 540, 176 - ((t * 20) % 10), 3, '#6fa8da', 0.8);
      // trace
      panel(c, S, 40, 46, 260, 120, 'sweat Na\u207a');
      trace(c, S, function (u) { if (u < 8) return -0.8; var v = u - 8; return 0.25 + 0.18 * Math.sin(v * 1.6) - 0.15 * v / 4; }, 46, 58, 248, 96, t, 12.5, C.cat, 1.8);
    }
  };

  // ---- AFM 2019: magnetic field-guided direct LM patterning ----
  SCENES['10.1002/adfm.201901370'] = {
    T: 12.5, still: 9.6,
    caps: [[0, 'Nickel microparticles are stirred into a liquid-metal droplet, making it magnetic.'],
      [2.2, 'A magnet moving under the substrate drags the droplet, and it leaves a liquid-metal track.'],
      [6.2, 'The same moving field writes on curved surfaces.'],
      [8.6, 'Removing the particles and excess metal leaves a conductive pattern.']],
    init: function () { var r = rng(83), p = []; for (var i = 0; i < 24; i++) p.push([r() * 2 - 1, r()]); return { p: p, sp: speckSet(12, 34) }; },
    draw: function (c, t, S, st) {
      var mixA = sg(t, 0.2, 2), move = sg(t, 2.2, 6), curved = sg(t, 6, 6.8), clean = sg(t, 8.6, 9.6);
      // path (S-curve) on flat plate, then on curved
      var path = function (u) { return [130 + 340 * u, 200 + 60 * Math.sin(u * 6.2832 * 0.9)]; };
      var flat = 1 - curved;
      if (flat > 0) {
        c.save(); c.globalAlpha = flat;
        box(c, 80, 110, 440, 190, 10, '#f6f8fa', '#c9d1db');
        txt(c, S, 'substrate (top view)', 300, 124, { size: 11 });
        // track
        var n = 80, pts = [];
        for (var i = 0; i <= n * move; i++) { var q = path(i / n); pts.push(q[0], q[1]); }
        if (pts.length >= 4) { line(c, pts, '#7d8692', 11); line(c, pts, '#d6dbe1', 7); line(c, pts, '#ffffff', 2, 0.6); }
        var dp = move > 0 ? path(move) : [150, 200];
        // particles falling in
        if (mixA < 1) st.p.forEach(function (p) { var y = lerp(60, 200, ss(clamp(mixA * 1.5 - p[1] * 0.5, 0, 1))); c.fillStyle = 'rgba(55,60,70,.7)'; c.beginPath(); c.arc(150 + p[0] * 24, y, 1.8, 0, 6.28); c.fill(); });
        niBlob(c, dp[0], dp[1], 24, 24, mixA > 0.6 ? st.sp : null, 1 - sg(t, 5.8, 6.2));
        // magnet beneath (dashed ring)
        if (move > 0 && move < 1) { c.save(); c.setLineDash([4, 4]); c.strokeStyle = '#c56d62'; c.lineWidth = 1.5; c.beginPath(); c.arc(dp[0], dp[1], 34, 0, 6.28); c.stroke(); c.restore(); txt(c, S, 'magnet below', dp[0], dp[1] + 48, { col: '#c56d62', size: 10.5 }); }
        if (mixA > 0 && mixA < 1) txt(c, S, 'Ni microparticles', 150, 70, { size: 10.5 });
        c.restore();
      }
      if (curved > 0) {
        c.save(); c.globalAlpha = curved;
        // cylinder
        var cy = 210, R = 70;
        var g = c.createLinearGradient(0, cy - R, 0, cy + R); g.addColorStop(0, '#f4f7fa'); g.addColorStop(0.5, '#dfe6ee'); g.addColorStop(1, '#c2ccd8');
        box(c, 120, cy - R, 360, 2 * R, 10, g, '#b8c4d0');
        c.beginPath(); c.ellipse(120, cy, 18, R, 0, 0, 6.28); c.fillStyle = '#e8edf2'; c.fill(); c.strokeStyle = '#b8c4d0'; c.stroke();
        var prog = sg(t, 6.6, 8.4), pts2 = [];
        for (var j = 0; j <= 60 * prog; j++) { var u = j / 60, x = 150 + 300 * u, th = Math.sin(u * 6.2832 * 1.5) * 1.1; pts2.push(x, cy - R * Math.sin(th) * 0.95); }
        var lmc = clean > 0 ? mix('#d6dbe1', '#c7cdd4', clean) : '#d6dbe1';
        if (pts2.length >= 4) { line(c, pts2, '#7d8692', 9); line(c, pts2, lmc, 5.5); }
        if (prog > 0 && prog < 1) { var lx = pts2[pts2.length - 2], ly = pts2[pts2.length - 1]; niBlob(c, lx, ly, 14, 14, st.sp); }
        txt(c, S, 'curved surface', 300, cy + R + 22, { size: 11 });
        if (clean > 0) {
          glow(c, 520, cy, 30, '#f2c14e', clean); ball(c, 520, cy, 9, '#f2c14e', clean);
          line(c, [450, pts2.length ? pts2[pts2.length - 1] : cy, 500, cy], '#8d96a2', 1.3, clean);
          txt(c, S, 'Ni and excess metal removed', 300, 96, { col: C.ink, size: 12, w: 600, a: clean });
        }
        c.restore();
      }
    }
  };

  // ---- ACS SCE 2018: fabric ICP desalination ----
  SCENES['10.1021/acssuschemeng.7b03679'] = {
    T: 13, still: 8.4,
    caps: [[0, 'Salt water wicks along a Y-shaped strip of polyester fabric, with no pump.'],
      [2.4, 'With 15 V applied, only cations cross the Nafion membrane near the fork.'],
      [4.6, 'An ion-depletion zone forms in front of it and turns salt away like a virtual filter.'],
      [7.2, 'Desalted water flows down one branch into a glass-slide collector, and brine flows down the other.'],
      [9.8, 'The fabric also filters particles, and the aluminium anode removes dye by electrocoagulation.']],
    init: function () { var r = rng(91), p = []; for (var i = 0; i < 70; i++) p.push({ o: r(), w: r() * 2 - 1, s: r() < 0.5 ? 1 : -1, b: r() }); return { p: p }; },
    draw: function (c, t, S, st) {
      var V = sg(t, 2.4, 3.2), dep = sg(t, 3.4, 6.2);
      // geometry
      var fork = [330, 200];
      var stem = function (u) { return [lerp(120, fork[0], u), 200]; };
      var up = function (u) { return [lerp(fork[0], 540, u), lerp(200, 110, u)]; };
      var dn = function (u) { return [lerp(fork[0], 540, u), lerp(200, 290, u)]; };
      var fab = function (pts) { line(c, pts, '#d8d2c4', 30); line(c, pts, '#f1ece0', 26); };
      fab([110, 200, 330, 200]); fab([330, 200, 540, 110]); fab([330, 200, 540, 290]);
      // weave texture
      c.save(); c.globalAlpha = 0.25; for (var k = 0; k < 40; k++) line(c, [120 + k * 5.2, 188, 120 + k * 5.2, 212], '#c9bfa8', 0.8); c.restore();
      // reservoir + Al anode
      c.beginPath(); c.arc(90, 200, 42, 0, 6.28); c.fillStyle = '#e7f1f9'; c.fill(); c.strokeStyle = C.waterE; c.stroke();
      line(c, [90, 130, 90, 215], '#b7bec8', 4); txt(c, S, 'Al anode (+)', 90, 120, { size: 10.5 });
      txt(c, S, 'salt water', 90, 258, { size: 10.5 });
      // Nafion membrane across the upper branch entrance
      var mA = up(0.18), mAng = Math.atan2(-90, 210);
      c.save(); c.translate(mA[0], mA[1]); c.rotate(mAng + Math.PI / 2); box(c, -22, -5, 44, 10, 3, '#e9d4ef', '#b48dc3'); c.restore();
      txt(c, S, 'Nafion', mA[0] + 30, mA[1] - 34, { col: '#8b5fa0', size: 10.5 });
      // depletion zone
      if (dep > 0) { var dz = up(0.05); glow(c, dz[0] - 6, dz[1] + 4, 46 * dep, '#ffffff', 1.4); c.save(); c.globalAlpha = dep * 0.7; c.setLineDash([3, 3]); c.strokeStyle = '#8b5fa0'; c.beginPath(); c.arc(dz[0] - 6, dz[1] + 4, 34 * dep, 0, 6.28); c.stroke(); c.restore(); txt(c, S, 'depletion zone', dz[0] - 6, dz[1] + 62, { col: '#8b5fa0', size: 10.5, a: dep }); }
      // particles: water (light) and ions
      st.p.forEach(function (p, i) {
        var ph = (t * 0.16 + p.o) % 1;
        var pos;
        var isIon = p.b < 0.6;
        if (ph < 0.5) pos = stem(ph / 0.5);
        else {
          var u = (ph - 0.5) / 0.5;
          var goUp = !isIon || dep < 0.5 ? (p.w > 0) : false;
          if (isIon && dep >= 0.5) goUp = false;
          pos = goUp ? up(u) : dn(u);
        }
        var off = p.w * 8;
        if (isIon) ion(c, pos[0], pos[1] + off, p.s, 3.6, 0.9, S); else ball(c, pos[0], pos[1] + off, 2.6, '#7fb6e3', 0.8);
      });
      // collector slides
      box(c, 520, 82, 50, 50, 4, 'rgba(225,238,248,.8)', '#a9bcd0'); txt(c, S, 'desalted', 545, 70, { size: 10.5, col: C.ecg });
      txt(c, S, 'brine', 548, 318, { size: 10.5 });
      if (V > 0 && !S.small) { box(c, 210, 40, 60, 24, 5, '#ffffff', '#8d96a2'); txt(c, S, '15 V', 240, 52, { col: C.ink, size: 11.5, w: 600, a: V }); }
      var a = sg(t, 9.8, 10.5);
      if (a > 0) { txt(c, S, 'filtration + electrocoagulation', 220, 345, { col: C.ink, size: 11.5, a: a }); for (k = 0; k < 4; k++) ball(c, 70 + k * 9, 222 + (k % 2) * 6, 3, '#6b7c9a', a); }
    }
  };
  // shared paper strip helper
  function paperStrip(c, S, y, h) {
    box(c, 90, y, 420, h, 3, C.paper, C.paperE, 1.2);
    c.save(); c.globalAlpha = 0.18; for (var k = 0; k < 70; k++) line(c, [92 + k * 6, y + 2, 96 + k * 6, y + h - 2], '#bfb59a', 0.7); c.restore();
  }
  function reservoir(c, S, x, y, col, lbl, sign) {
    box(c, x - 34, y, 68, 60, 10, col, '#b9c6d4', 1.2);
    txt(c, S, lbl, x, y + 78, { size: 10.5 });
    txt(c, S, sign, x, y - 14, { col: C.ink, size: 14, w: 700 });
  }

  // ---- Anal Methods 2017: electrolysis-driven titration builds the field step ----
  SCENES['10.1039/c7ay00582b'] = {
    T: 13.5, still: 11.4,
    caps: [[0, 'A paper strip joins a Tris-HCl buffer to a dilute protein sample, with 300 V across it.'],
      [2, 'Electrolysis at the cathode releases OH\u207b. It migrates in, titrates TrisH\u207a and leaves a low-conductivity zone.'],
      [5.2, 'The field is strong in that zone and weak in the buffer, so the boundary becomes a sharp field step.'],
      [7.6, 'Protein anions race through the titrated zone and pile up at the step, about 150-fold in one minute.'],
      [10.4, 'The lower current also slows electrolysis, so the step holds steady.']],
    init: function () { var r = rng(101), a = []; for (var i = 0; i < 40; i++) a.push({ x: r(), y: r(), o: r() }); var p = []; for (i = 0; i < 30; i++) p.push({ o: r(), y: r() }); return { tris: a, prot: p }; },
    draw: function (c, t, S, st) {
      var y = 220, h = 34;
      reservoir(c, S, 60, 196, '#fbf3d6', 'Tris-HCl', '+');
      reservoir(c, S, 540, 196, '#f0f4f8', 'sample', '\u2212');
      paperStrip(c, S, y, h);
      var grow = sg(t, 2, 5.4), bx = lerp(510, 330, grow) - sg(t, 7, 13.5) * 18;
      // zones
      c.save(); c.globalAlpha = 0.55; c.fillStyle = '#f6e7a8'; c.fillRect(92, y + 2, bx - 92, h - 4); c.restore();
      if (grow > 0) { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#e9f1f8'; c.fillRect(bx, y + 2, 508 - bx, h - 4); c.restore(); }
      // TrisH+ (only in buffer zone)
      st.tris.forEach(function (q) { var x = 95 + q.x * 410; if (x > bx) return; ion(c, x, y + 5 + q.y * (h - 10), 1, 3.2, 0.7, S); });
      // OH- marching in
      var oh = sg(t, 2, 2.6) * (1 - sg(t, 10.4, 11.4) * 0.6);
      if (oh > 0) for (var k = 0; k < 6; k++) { var ph = (t * 0.45 + k / 6) % 1; var x = lerp(510, bx, ph); ion(c, x, y + 8 + (k % 3) * 9, -1, 3.2, oh * (1 - ph * 0.8), S); }
      if (oh > 0) txt(c, S, 'OH\u207b', 560, 178, { col: C.an, size: 11.5, w: 600, a: oh });
      // proteins
      var stackA = sg(t, 7.6, 11);
      st.prot.forEach(function (p) {
        var ph = clamp((t - 7.6) * 0.32 + p.o * 0.2 - 0.1, 0, 1);
        if (t < 7.6) return;
        var x = lerp(540, bx + 3, ss(ph)), yy = y + 6 + p.y * (h - 12);
        ball(c, x, yy, 2.8, '#9c4a3c', 0.85);
      });
      if (stackA > 0) { c.save(); c.globalAlpha = stackA; var g = c.createLinearGradient(bx - 6, 0, bx + 10, 0); g.addColorStop(0, 'rgba(156,74,60,0)'); g.addColorStop(0.5, 'rgba(156,74,60,.75)'); g.addColorStop(1, 'rgba(156,74,60,0)'); c.fillStyle = g; c.fillRect(bx - 6, y + 2, 16, h - 4); c.restore(); }
      txt(c, S, 'buffer', (92 + bx) / 2, y + h + 18, { size: 10.5 });
      if (grow > 0.2) txt(c, S, 'titrated zone', (bx + 508) / 2, y + h + 18, { size: 10.5, a: grow });
      // field profile
      var fA = sg(t, 5.2, 6);
      if (fA > 0) {
        c.save(); c.globalAlpha = fA;
        panel(c, S, 90, 70, 420, 100, 'electric field');
        line(c, [92, 150, bx, 150, bx, 92, 508, 92], C.pulse, 2.2);
        line(c, [92, 150, bx, 150, bx, 92, 508, 92], C.pulse, 7, 0.12);
        c.restore();
      }
      // current
      panel(c, S, 90, 300, 200, 80, 'current');
      trace(c, S, function (u) { return u < 2 ? 0.3 + u * 0.15 : 0.6 - 1.3 * sg(u, 2, 5.4); }, 96, 312, 188, 60, t, 13.5, C.ink, 1.6);
      var e = sg(t, 9, 10);
      if (e > 0) txt(c, S, '\u2248150\u00d7 in 60 s', 410, 340, { col: '#9c4a3c', size: 13, w: 600, a: e, key: true });
    }
  };

  // ---- Lab Chip 2016: enhanced field-amplified stacking on paper ----
  SCENES['10.1039/c6lc00633g'] = {
    T: 12.5, still: 11,
    caps: [[0, 'Capillary flow brings a high-conductivity buffer and a low-conductivity sample together on glass-fibre paper.'],
      [2.4, 'Under 300 V the field is strong in the sample and weak in the buffer.'],
      [4.8, 'Probe anions run fast in the sample, then slow sharply at the boundary and stack.'],
      [7.2, 'Electroosmotic flow pushes back against them, so the band holds still and keeps narrowing.'],
      [9.6, 'Within five minutes the band is over a thousand times brighter than the sample.']],
    init: function () { var r = rng(111), p = []; for (var i = 0; i < 36; i++) p.push({ o: r(), y: r() }); return { p: p }; },
    draw: function (c, t, S, st) {
      var y = 220, h = 34;
      reservoir(c, S, 60, 196, '#fbf3d6', 'buffer (200 mM)', '+');
      reservoir(c, S, 540, 196, '#f0f4f8', 'sample (2 mM)', '\u2212');
      paperStrip(c, S, y, h);
      var wet = sg(t, 0.2, 2.2), bx = 330;
      c.save(); c.globalAlpha = 0.55; c.fillStyle = '#f6e7a8'; c.fillRect(92, y + 2, (bx - 92) * Math.min(1, wet * 1.3), h - 4); c.restore();
      if (wet > 0.7) { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#e9f1f8'; c.fillRect(bx, y + 2, 508 - bx, h - 4); c.restore(); }
      var fA = sg(t, 2.4, 3.2);
      if (fA > 0) {
        c.save(); c.globalAlpha = fA;
        panel(c, S, 90, 70, 420, 100, 'electric field');
        line(c, [92, 150, bx - 8, 150, bx + 8, 92, 508, 92], C.pulse, 2.2); line(c, [92, 150, bx - 8, 150, bx + 8, 92, 508, 92], C.pulse, 7, 0.12);
        c.restore();
      }
      var run = t > 4.8;
      var band = sg(t, 5.6, 11);
      st.p.forEach(function (p) {
        if (!run) return;
        var ph = (t - 4.8) * 0.35 + p.o;
        var cyc = ph % 1, x = lerp(530, bx + 2, ss(Math.min(1, cyc * 1.3)));
        var a = cyc > 0.77 ? 1 - (cyc - 0.77) / 0.23 : 1;
        ball(c, x, y + 6 + p.y * (h - 12), 2.6, '#3fa36a', 0.85 * a);
      });
      if (band > 0) { glow(c, bx + 2, y + h / 2, 24 + 10 * band, '#3fa36a', band); c.save(); c.globalAlpha = band; c.fillStyle = 'rgba(63,163,106,.8)'; c.fillRect(bx - 2 + 3 * (1 - band), y + 2, 8 - 4 * band + 2, h - 4); c.restore(); }
      // velocity arrows
      var va = sg(t, 4.8, 5.6);
      if (va > 0) { arrow(c, 480, y + h + 22, 410, y + h + 22, '#3fa36a', va, 1.6, 6); txt(c, S, 'fast', 445, y + h + 36, { col: '#3fa36a', size: 10.5, a: va }); arrow(c, 300, y + h + 22, 285, y + h + 22, '#3fa36a', va, 1.6, 5); txt(c, S, 'slow', 292, y + h + 36, { col: '#3fa36a', size: 10.5, a: va }); }
      var eo = sg(t, 7.2, 8);
      if (eo > 0) { arrow(c, 250, y - 16, 380, y - 16, C.ecg, eo, 1.6, 6); txt(c, S, 'electroosmotic flow', 315, y - 30, { col: C.ecg, size: 10.5, a: eo }); }
      var e = sg(t, 9.6, 10.4);
      if (e > 0) txt(c, S, '>1000\u00d7 brighter', 300, 340, { col: '#2f8a57', size: 13, w: 600, a: e, key: true });
    }
  };

  // ---- ACS Sensors 2026 review: AI across the wearable cardiovascular chain ----
  SCENES['10.1021/acssensors.5c04840'] = {
    T: 13.5, still: 11.8,
    caps: [[0, 'Wearables sense the heart in many ways: mechanical, optical, acoustic, ultrasonic, electrical and impedance signals.'],
      [3, 'This review asks how AI learns from these raw, noisy streams.'],
      [6, 'AI helps along the whole chain: sensor design, calibration, signal processing and pattern recognition,'],
      [9.6, 'so that the readings can support cardiovascular care.']],
    init: function () { var r = rng(131), n = []; for (var i = 0; i < 300; i++) n.push(r() * 2 - 1); return { n: n }; },
    draw: function (c, t, S, st) {
      var mods = ['mechano', 'optical', 'acoustic', 'ultrasound', 'electrophys.', 'impedance'];
      var cols = [C.pulse, C.cat, C.pur, C.an, C.ecg, C.grn];
      var shapes = [
        function (u) { return pulseShape(u) * 1.2 - 0.6; },
        function (u) { return pulseShape(u + 0.1) * 0.9 - 0.45 + 0.1 * Math.sin(u * 2); },
        function (u) { var p = u % 1; return (gauss(p, 0.2, 0.03) + 0.7 * gauss(p, 0.55, 0.03)) * Math.sin(u * 60) * 0.9; },
        function (u) { return Math.sin(u * 40) * 0.8 * gauss(u % 1, 0.4, 0.15); },
        function (u) { return ecgShape(u) * 1.1 - 0.3; },
        function (u) { return Math.sin(u * 6.2832) * 0.25 + 0.2 * pulseShape(u); }
      ];
      for (var k = 0; k < 6; k++) {
        var yy = 64 + k * 52;
        box(c, 24, yy - 20, 170, 40, 6, '#fcfdfe', C.grid);
        txt(c, S, mods[k], 32, yy - 10, { al: 'left', size: 10, col: cols[k] });
        (function (kk) {
          var u0 = t * 0.9;
          trace(c, S, function (u) { var v = shapes[kk](u0 + u); var nz = st.n[Math.floor((u0 + u) * 40) % 300] * 0.18 * (1 - sg(t, 7.6, 9)); return clamp(v + nz, -1, 1); }, 30, yy - 12, 158, 28, 1.6, 1.6, cols[kk], 1.3, false);
        })(k);
      }
      // neural net
      var L = [[245, [100, 160, 220, 280, 340].slice(0, 4).map(function (v, i) { return 105 + i * 62; })], [300, [80, 135, 190, 245, 300, 355]], [355, [130, 195, 260, 325].slice(0, 3).map(function (v, i) { return 140 + i * 70; })]];
      var act = sg(t, 3, 4.2);
      c.save(); c.globalAlpha = 0.35 + 0.65 * act;
      for (var l = 0; l < 2; l++) L[l][1].forEach(function (y1, i) { L[l + 1][1].forEach(function (y2, j) { var w = 0.5 + 0.5 * Math.sin(i * 1.7 + j * 2.3 + t * 2); line(c, [L[l][0], y1, L[l + 1][0], y2], C.line, 0.9, 0.5 + 0.5 * w * act); }); });
      for (k = 0; k < 6; k++) line(c, [194, 64 + k * 52, 245, L[0][1][Math.min(3, Math.floor(k * 4 / 6))]], C.line, 0.9, 0.6);
      L.forEach(function (layer) { layer[1].forEach(function (y, i) { var pulse = act * (0.5 + 0.5 * Math.sin(t * 3 - layer[0] / 30 + i)); ball(c, layer[0], y, 7, mix('#c9d1db', C.ecg, pulse)); }); });
      c.restore();
      txt(c, S, 'AI', 300, 380, { col: C.ink, size: 13, w: 600 });
      // pipeline
      var stages = ['sensor design', 'calibration', 'signal processing', 'pattern recognition', 'disease care'];
      for (k = 0; k < 5; k++) {
        var on = sg(t, 6 + k * 0.8, 6.6 + k * 0.8), y = 62 + k * 58;
        box(c, 400, y - 19, 178, 38, 19, on > 0 ? mix('#ffffff', '#e8eef8', on) : '#ffffff', on > 0 ? mix('#e3e8ee', '#2f63b5', on * 0.7) : '#e3e8ee', 1.2);
        txt(c, S, stages[k], 489, y, { size: 11.5, col: on > 0.5 ? C.ecg : C.mute, w: on > 0.5 ? 600 : 500 });
        if (k > 0) arrow(c, 489, y - 38, 489, y - 22, C.line, 1, 1.2, 5);
        if (on > 0) arrow(c, 368, L[2][1][1], 398, y, C.ecg, on * 0.35, 1.1, 5);
      }
      var hA = sg(t, 9.6, 10.4);
      if (hA > 0) { glow(c, 548, 352, 22, C.cat, hA * (0.6 + 0.4 * ecgShape(t))); txt(c, S, '\u2665', 548, 352, { col: C.cat, size: 20, a: hA, key: true }); }
    }
  };

  // ---- Soft Science 2026 review: magnetic manipulation of liquid metals ----
  SCENES['10.20517/ss.2025.102'] = {
    T: 14.5, still: 7.6,
    caps: [[0, 'Magnetic particles mixed into liquid metal make it answer to a magnet.'],
      [3, 'A moving magnet then steers the droplet without touching it.'],
      [6, 'Field gradients can stretch a droplet, split it and merge it again.'],
      [9.6, 'Pure liquid metal can be driven too: a current in a magnetic field feels a Lorentz force.'],
      [12.2, 'The review groups these robots as droplets, slurries, particles and composites.']],
    init: function () { var r = rng(141), p = []; for (var i = 0; i < 22; i++) p.push([r() * 2 - 1, r()]); return { p: p, sp: speckSet(17, 36) }; },
    draw: function (c, t, S, st) {
      var y0 = 250;
      var p1 = 1 - sg(t, 9.2, 9.7), p2 = sg(t, 9.4, 10), chips = sg(t, 12.2, 13);
      if (p1 > 0) {
        c.save(); c.globalAlpha = p1;
        box(c, 60, y0 + 8, 480, 10, 3, '#e6ebf0', '#c3ccd6');
        var mixA = sg(t, 0.2, 2.4), mv = sg(t, 3, 5.6);
        var sp = sg(t, 6, 7.6), mg = sg(t, 8, 9);
        var cx = lerp(200, 330, mv);
        if (mixA < 1) st.p.forEach(function (p) { var yy = lerp(90, y0 - 30, ss(clamp(mixA * 1.5 - p[1] * 0.5, 0, 1))); c.fillStyle = 'rgba(55,60,70,.75)'; c.beginPath(); c.arc(200 + p[0] * 26, yy, 1.9, 0, 6.28); c.fill(); });
        if (mixA > 0 && mixA < 1) txt(c, S, 'Fe \u00b7 Ni \u00b7 Fe\u2083O\u2084 particles', 200, 72, { size: 10.5 });
        var R = 30;
        if (t < 6) {
          niBlob(c, cx, y0 - R + 6, R * 1.15, R * 0.85, mixA > 0.6 ? st.sp : null);
          if (mv > 0) { magnet(c, S, cx - 32, y0 + 30, 64, 24, sg(t, 2.8, 3.2)); arrow(c, cx + 40, y0 + 42, cx + 70, y0 + 42, C.mute, 0.5 * (1 - mv), 1.3, 5); }
        } else {
          var d = 60 * sp * (1 - mg), stretch = sp < 1 ? Math.sin(sp * Math.PI) : 0;
          if (sp < 0.55 || mg > 0.5) niBlob(c, 330, y0 - R + 6, R * 1.15 + d * 0.9 + 18 * stretch, R * 0.85 - 6 * stretch, st.sp);
          else { var r2 = R * 0.82; niBlob(c, 330 - d, y0 - r2 + 6, r2 * 1.1, r2 * 0.85, st.sp); niBlob(c, 330 + d, y0 - r2 + 6, r2 * 1.1, r2 * 0.85, st.sp); }
          magnet(c, S, 330 - 32 - 70 * sp * (1 - mg), y0 + 30, 64, 24, 1); magnet(c, S, 330 - 32 + 70 * sp * (1 - mg), y0 + 30, 64, 24, sp > 0.05 ? 1 : 0);
          txt(c, S, mg > 0.5 ? 'merge' : sp > 0.55 ? 'split' : 'stretch', 330, 150, { col: C.ink, size: 12, w: 600 });
        }
        c.restore();
      }
      if (p2 > 0 && t < 12.6) {
        c.save(); c.globalAlpha = p2 * (1 - sg(t, 12, 12.6));
        box(c, 90, 140, 420, 140, 12, '#eef6fc', C.waterE);
        txt(c, S, 'electrolyte', 120, 156, { al: 'left', size: 10.5 });
        for (var i = 0; i < 6; i++) for (var j = 0; j < 3; j++) { var bx = 130 + i * 70, by = 180 + j * 38; c.strokeStyle = '#9fb3cc'; c.lineWidth = 1; c.beginPath(); c.arc(bx, by, 5, 0, 6.28); c.stroke(); c.fillStyle = '#9fb3cc'; c.beginPath(); c.arc(bx, by, 1.5, 0, 6.28); c.fill(); }
        txt(c, S, 'B out of page', 450, 156, { size: 10.5, col: '#6f86a6' });
        line(c, [110, 176, 490, 176], '#7d8692', 3); line(c, [110, 268, 490, 268], '#7d8692', 3);
        txt(c, S, '\u2212', 100, 176, { col: C.ink, size: 13, w: 700 }); txt(c, S, '+', 100, 268, { col: C.ink, size: 13, w: 700 });
        var lx = lerp(220, 380, sg(t, 10, 12));
        drop(c, lx, 236, 26);
        arrow(c, lx - 40, 262, lx - 40, 206, C.cat, 0.75, 1.4, 5); txt(c, S, 'current', lx - 70, 234, { col: C.cat, size: 10.5 });
        arrow(c, lx + 30, 236, lx + 62, 236, C.ink, 0.8, 1.8, 7); txt(c, S, 'Lorentz force', lx + 46, 214, { col: C.ink, size: 11 });
        c.restore();
      }
      if (chips > 0) {
        var names = ['droplet', 'slurry', 'particle', 'composite'];
        for (var k = 0; k < 4; k++) {
          var x = 90 + k * 110, a = sg(t, 12.2 + k * 0.25, 12.8 + k * 0.25);
          c.save(); c.globalAlpha = a; box(c, x, 300, 96, 60, 10, '#fcfdfe', C.grid);
          if (k === 0) niBlob(c, x + 48, 322, 16, 12, st.sp);
          if (k === 1) { box(c, x + 22, 312, 52, 20, 10, lmFill(c, x + 22, 312, 52, 20)); for (var q = 0; q < 8; q++) { c.fillStyle = 'rgba(55,60,70,.6)'; c.fillRect(x + 26 + q * 6, 318 + (q % 3) * 4, 2, 2); } }
          if (k === 2) for (q = 0; q < 6; q++) drop(c, x + 26 + (q % 3) * 22, 314 + Math.floor(q / 3) * 16, 6);
          if (k === 3) { box(c, x + 16, 312, 64, 20, 4, '#e8eef4', '#b8c4d0'); for (q = 0; q < 7; q++) drop(c, x + 22 + q * 8.6, 322, 3); }
          txt(c, S, names[k], x + 48, 348, { size: 11, col: C.ink });
          c.restore();
        }
      }
    }
  };
  // ---------- runtime ----------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var views = [];
  function keyFor(href) {
    if (!href) return null;
    var h = href.toLowerCase(), i = h.indexOf('doi.org/');
    if (i < 0) return null;
    var d = decodeURIComponent(h.slice(i + 8)).replace(/[?#].*$/, '');
    for (var k in SCENES) if (k.toLowerCase() === d) return k;
    return null;
  }
  function paint(v, t) {
    var sc = v.sc, cv = v.canvas, c = v.ctx;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var s = Math.min(w / W, h / H);
    c.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w - W * s) / 2, dpr * (h - H * s) / 2);
    c.clearRect(-W, -H, 3 * W, 3 * H);
    v.S.small = !v.big && w < 330; v.S.fs = w < 520 ? Math.min(1.5, 470 / w) : 1;
    c.save(); try { sc.draw(c, t, v.S, v.st); } catch (e) { if (window.console) console.warn('paper animation', e); } c.restore();
    // soft fade at the loop seam
    var a = reduce ? 0 : clamp(1 - Math.min(t / 0.45, (sc.T - t) / 0.45), 0, 1);
    if (a > 0) { c.fillStyle = 'rgba(255,255,255,' + a + ')'; c.fillRect(-W, -H, 3 * W, 3 * H); }
  }
  function caption(v, t) {
    if (!v.onCaption) return;
    var cap = ''; v.sc.caps.forEach(function (p) { if (t >= p[0]) cap = p[1]; });
    if (cap !== v.cap) { v.cap = cap; v.onCaption(cap); }
  }
  function frame() {
    var any = false, now = performance.now();
    views.forEach(function (v) {
      if (!v.visible || v.stopped) return;
      any = true;
      if (!(now >= v.start)) v.start = now; // never let elapsed time go negative
      var t = ((now - v.start) / 1000) % v.sc.T;
      if (!(t >= 0)) t = 0;
      if (!v.big && now - (v.last || 0) < 32) return; // ~30 fps for thumbnails
      v.last = now; paint(v, t); caption(v, t);
    });
    raf = any ? requestAnimationFrame(frame) : 0;
  }
  var raf = 0;
  function kick() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { var v = e.target.__pa; if (v) { v.visible = e.isIntersecting; if (v.visible) { if (reduce) paint(v, v.sc.still); kick(); } } });
  }, { rootMargin: '80px' }) : null;
  function mount(host, key, opts) {
    opts = opts || {};
    var sc = SCENES[key]; if (!sc) return null;
    var cv = document.createElement('canvas'); cv.className = 'pa-canvas'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var v = { sc: sc, canvas: cv, ctx: cv.getContext('2d'), S: {}, st: sc.init ? sc.init() : {}, start: performance.now(), big: !!opts.big, onCaption: opts.onCaption, visible: !io, cap: null };
    cv.__pa = v; views.push(v);
    if (io) io.observe(cv);
    if (reduce) { requestAnimationFrame(function () { paint(v, sc.still); caption(v, sc.still); }); }
    else kick();
    if ('ResizeObserver' in window) new ResizeObserver(function () { if (reduce) paint(v, sc.still); }).observe(cv);
    return {
      restart: function () { v.start = performance.now(); v.cap = null; v.stopped = false; kick(); },
      stop: function () { v.stopped = true; if (io) io.unobserve(cv); views = views.filter(function (x) { return x !== v; }); }
    };
  }
  function prune() { views = views.filter(function (v) { var ok = v.canvas.isConnected; if (!ok && io) io.unobserve(v.canvas); return ok || v.big; }); }

  // ---------- page wiring ----------
  (function () {
    var css = '.pa-thumb canvas.pa-canvas{display:block;width:100%;height:100%}' +
      '.mi-big canvas.pa-canvas{display:block;width:min(100%,760px);aspect-ratio:3/2;height:auto;margin:auto}';
    var el = document.createElement('style'); el.id = 'paper-anims-css'; el.textContent = css; document.head.appendChild(el);
  })();
  var dialog = document.getElementById('media-dialog'), big = null;
  function open(key, title) {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    var preview = dialog.querySelector('img'), stage = dialog.querySelector('.mi-big'), cap = dialog.querySelector('figcaption');
    if (!stage) return;
    preview.hidden = true; stage.hidden = false; stage.replaceChildren();
    dialog.classList.add('mi', 'pa'); cap.hidden = false; cap.classList.add('mi-caption'); cap.textContent = '';
    if (big) big.stop();
    big = mount(stage, key, { big: true, onCaption: function (text) {
      cap.style.opacity = 0; clearTimeout(cap.paTimer);
      cap.paTimer = setTimeout(function () { cap.textContent = text; cap.style.opacity = 1; }, 260);
    } });
    big.restart();
    dialog.setAttribute('aria-label', 'Mechanism animation for ' + title);
    dialog.showModal();
  }
  if (dialog) dialog.addEventListener('close', function () {
    if (!big) return;
    big.stop(); big = null; dialog.classList.remove('pa');
    var stage = dialog.querySelector('.mi-big'); if (stage) stage.replaceChildren();
    var cap = dialog.querySelector('figcaption'); if (cap) clearTimeout(cap.paTimer);
  });
  function thumb(fig, key, title) {
    if (!fig || fig.dataset.pa === key) return;
    fig.dataset.pa = key; fig.replaceChildren(); fig.classList.add('mi');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mi-thumb pa-thumb';
    b.setAttribute('aria-label', 'Enlarge the mechanism animation for ' + title);
    b.addEventListener('click', function () { open(key, title); });
    fig.appendChild(b); mount(b, key);
  }
  function apply() {
    prune();
    document.querySelectorAll('#catalog article.publication, #collaborative-catalog article.publication').forEach(function (art) {
      var a = art.querySelector('h4 a'), key = a && keyFor(a.getAttribute('href'));
      if (!key) return;
      var fig = art.querySelector('figure.publication-media');
      if (!fig) { var yo = art.querySelector('.year-only'); if (!yo) return; fig = document.createElement('figure'); fig.className = 'publication-media'; yo.replaceWith(fig); }
      thumb(fig, key, a.textContent);
    });
    document.querySelectorAll('.research-papers li').forEach(function (li) {
      var a = li.querySelector('a'), key = a && keyFor(a.getAttribute('href'));
      if (!key) return;
      var fig = li.querySelector('figure.publication-media');
      if (!fig) { fig = document.createElement('figure'); fig.className = 'publication-media'; li.prepend(fig); }
      thumb(fig, key, a.textContent);
    });
  }
  window.PaperAnimations = { scenes: SCENES, mount: mount, apply: apply, _paint: function (canvas, key, t, small) { var sc = SCENES[key]; var v = { sc: sc, canvas: canvas, ctx: canvas.getContext('2d'), S: {}, st: sc.init ? sc.init() : {} }; paint(v, t); } };
  function start() {
    apply();
    var mo = new MutationObserver(function () { clearTimeout(start.tm); start.tm = setTimeout(apply, 30); });
    ['catalog', 'collaborative-catalog'].forEach(function (id) { var el = document.getElementById(id); if (el) mo.observe(el, { childList: true }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

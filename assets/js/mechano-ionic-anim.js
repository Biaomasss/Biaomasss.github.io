/* Mechanism animation for "A unified mechano-ionic skin for resolving native
   electromechanical coupling" (Nature Communications, 2026).
   One ionic pathway: the ECG is conducted through it, then the arterial pulse
   presses the micro-tips, free TFSI- anions drift away from the stressed apex
   while PEG-tethered EMIM+ cations stay, and the piezoionic pulse wave adds onto
   the ECG in a single channel. Amplitudes and timing are schematic. */
"use strict";
(() => {
  const T = 9.6, tR = 1.6, tp = 2.7, tM = tp + 0.42, t0 = 0.6, t1 = 6.0;
  const X0 = 486, X1 = 780, BY = 272;
  const tips = [130, 240, 350], AY = 290, TOP = 86, BODY = 188, HW = 38;
  const NS = "http://www.w3.org/2000/svg";

  const g = (t, m, s) => Math.exp(-((t - m) ** 2) / (2 * s * s));
  const ecg = t => 0.07 * g(t, 1.2, 0.07) - 0.12 * g(t, tR - 0.065, 0.025) + g(t, tR, 0.03) - 0.26 * g(t, tR + 0.07, 0.03);
  const pw = t => {
    const u = t - tp;
    if (u <= 0) return 0;
    const m = u < 0.42 ? g(u, 0.42, 0.14) : g(u, 0.42, 0.3);
    return Math.min(1, u / 0.06) * (m + 0.5 * g(u, 0.98, 0.17) + 0.3 * g(u, 1.6, 0.2));
  };
  const sig = t => 95 * ecg(t) + 78 * pw(t);
  const tx = t => X0 + (t - t0) / (t1 - t0) * (X1 - X0);
  const ramp = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const ease = x => x * x * (3 - 2 * x);
  const surf = P => x => AY - 11 * P * Math.exp(-(((x - 240) / 120) ** 2));
  const gelPath = s => {
    let d = `M60 ${TOP} H420 V${BODY}`;
    for (const c of [...tips].reverse()) d += ` H${c + HW} L${c} ${s(c).toFixed(2)} L${c - HW} ${BODY}`;
    return d + " H60 Z";
  };

  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const cats = [], ans = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 11; k++) {
    const x = 84 + k * 31 + (r ? 15 : 0), y = 118 + r * 38;
    if (x > 404) continue;
    ((k + r) % 2 ? ans : cats).push({ x: x + (rnd() - 0.5) * 6, y: y + (rnd() - 0.5) * 6 });
  }
  for (const c of tips) {
    ans.push({ x: c - 11, y: 206 }, { x: c + 8, y: 230 }, { x: c, y: 254 });
    cats.push({ x: c + 11, y: 206 }, { x: c - 8, y: 230 }, { x: c, y: 276 });
  }
  for (const p of [...cats, ...ans]) p.ph = rnd() * 6.28;
  for (const c of cats) { const a = rnd() * 6.28; c.dx = Math.cos(a) * 8; c.dy = Math.sin(a) * 8; }
  const near = x => tips.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
  const xy = (p, s) => {
    let y = p.y;
    if (y > BODY) { const c = near(p.x); y = BODY + (y - BODY) * (s(c) - BODY) / (AY - BODY); }
    return y;
  };
  const loc = x => 0.6 + 0.4 * Math.exp(-(((near(x) - 240) / 110) ** 2));
  const W = (x, y) => Math.pow(Math.max(0, Math.min(1, (y - 170) / 100)), 0.7) * loc(x);

  const captions = [
    "The micro-tips rest on the wrist above the radial artery. One ionic network carries everything.",
    "Each heartbeat's biopotential is conducted straight through the ionic network: the ECG spike.",
    "Then the pulse presses the micro-tips. Free anions (TFSI⁻) drift away from the stressed apex, while PEG-tethered cations (EMIM⁺) stay. Charge separates into a piezoionic voltage.",
    "The piezoionic pulse wave adds onto the conducted ECG in one channel, so pulse arrival time (PAT) is read with no cross-sensor synchronization."
  ];
  const captionAt = t => t < 1.3 ? 0 : t < 2.7 ? 1 : t < 5.4 ? 2 : 3;

  let count = 0;
  function build(host, big) {
    const id = "mi" + count++;
    host.innerHTML = `<svg class="mi-svg" viewBox="30 36 765 432" role="img" aria-label="Animation: the ECG is conducted and the pulse is converted into a piezoionic voltage along one ionic pathway, giving one combined trace">
 <defs>
  <clipPath id="${id}c"><path class="gp"/><rect x="0" y="${AY}" width="800" height="140"/></clipPath>
  <clipPath id="${id}g"><path class="gp"/></clipPath>
  <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--mi-ecg)" stop-opacity="0"/><stop offset=".5" stop-color="var(--mi-ecg)" stop-opacity=".45"/><stop offset="1" stop-color="var(--mi-ecg)" stop-opacity="0"/></linearGradient>
  <radialGradient id="${id}p"><stop offset="0" stop-color="var(--mi-pw)" stop-opacity=".45"/><stop offset="1" stop-color="var(--mi-pw)" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="${tx(tR + 0.3)}" y1="0" x2="${tx(tp - 0.05)}" y2="0"><stop offset="0" stop-color="var(--mi-ecg)"/><stop offset="1" stop-color="var(--mi-pw)"/></linearGradient>
 </defs>
 <path class="skin" fill="var(--mi-skin)"/>
 <path class="epi" fill="var(--mi-epi)" opacity=".55"/>
 <path class="sline" fill="none" stroke="var(--mi-skins)" stroke-width="1.4"/>
 <circle class="art" cx="240" cy="380" r="30" fill="var(--mi-lumen)" stroke="var(--mi-art)" stroke-width="6"/>
 <path class="arr" d="M240 0 v-14 m-6 6 l6 -6 l6 6" fill="none" stroke="var(--mi-pw)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0" transform="translate(0 342)"/>
 <path class="gp" fill="var(--mi-gel)" stroke="var(--mi-gels)" stroke-width="1.2"/>
 <rect x="60" y="72" width="360" height="12" rx="2" fill="var(--mi-elec)"/>
 <g clip-path="url(#${id}g)"><ellipse class="glow" cx="240" cy="${AY}" rx="210" ry="80" fill="url(#${id}p)" opacity="0"/></g>
 <rect class="band" x="40" y="0" width="400" height="70" fill="url(#${id}e)" clip-path="url(#${id}c)" opacity="0"/>
 <g class="teth" stroke="var(--mi-teth)" stroke-width="1.2"></g>
 <g class="cats" fill="var(--mi-cat)"></g>
 <g class="ans" fill="var(--mi-an)"></g>
 <path d="M420 78 H440 V${BY} H448" fill="none" stroke="var(--mi-elec)" stroke-width="1.4"/>
 <path d="M448 ${BY - 11} L470 ${BY} L448 ${BY + 11} Z" fill="var(--mi-bg)" stroke="var(--mi-elec)" stroke-width="1.4"/>
 <line x1="${X0}" y1="${BY}" x2="${X1}" y2="${BY}" stroke="var(--mi-line)" stroke-width="1"/>
 <g class="trace">
  <path class="tr" fill="none" stroke="url(#${id}s)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
  <circle class="pen" r="3.6" fill="var(--mi-ecg)"/>
  <g class="pat" opacity="0" stroke="var(--mi-ink)" stroke-width="1.3" fill="none">
   <path d="M${tx(tR)} ${BY - 100} V${BY - 138} M${tx(tM)} ${BY - 84} V${BY - 138}" stroke-dasharray="2 3" opacity=".6"/>
   <path d="M${tx(tR) + 2} ${BY - 130} H${tx(tM) - 2} M${tx(tR) + 8} ${BY - 135} l-6 5 l6 5 M${tx(tM) - 8} ${BY - 135} l6 5 l-6 5"/>
   <text x="${(tx(tR) + tx(tM)) / 2}" y="${BY - 142}" text-anchor="middle" fill="var(--mi-ink)" stroke="none" font-size="15" font-weight="500" class="mi-pat">PAT</text>
  </g>
  <text class="mi-lbl le" x="${tx(tR) - 10}" y="${BY - 70}" text-anchor="end" style="fill:var(--mi-ecg)" opacity="0">ECG</text>
  <text class="mi-lbl lp" x="${tx(tM) + 16}" y="${BY - 88}" style="fill:var(--mi-pw)" opacity="0">Pulse wave</text>
 </g>
 <text class="mi-lbl" x="60" y="60">Mechano-ionic skin</text>
 <text class="mi-lbl" x="446" y="${BY + 32}">single channel</text>
 <text class="mi-lbl" x="66" y="322">Skin</text>
 <text class="mi-lbl" x="284" y="402">Radial artery</text>
 <g class="mi-lbl"><line x1="66" y1="451" x2="76" y2="443" stroke="var(--mi-teth)" stroke-width="1.3"/><g transform="translate(66 451)"><circle r="5.8" fill="var(--mi-cat)"/><path d="M-3 0H3M0-3V3" stroke="var(--mi-sign)" stroke-width="1.6"/></g><text x="86" y="456">EMIM⁺ cation, tethered by PEG</text>
 <g transform="translate(316 451)"><circle r="5.8" fill="var(--mi-an)"/><path d="M-3 0H3" stroke="var(--mi-sign)" stroke-width="1.6"/></g><text x="328" y="456">TFSI⁻ anion, free to drift</text></g>
</svg>`;
    const q = s => host.querySelector(s);
    const mk = (parent, tag, attrs) => {
      const node = document.createElementNS(NS, tag);
      for (const k in attrs) node.setAttribute(k, attrs[k]);
      parent.appendChild(node);
      return node;
    };
    const glyph = (parent, plus) => {
      const node = mk(parent, "g", {});
      mk(node, "circle", { r: 5.6 });
      mk(node, "path", { d: plus ? "M-2.9 0H2.9M0-2.9V2.9" : "M-2.9 0H2.9", stroke: "var(--mi-sign)", "stroke-width": 1.5 });
      return node;
    };
    const v = {
      big, gp: host.querySelectorAll(".gp"), skin: q(".skin"), epi: q(".epi"), sline: q(".sline"), arr: q(".arr"),
      art: q(".art"), glow: q(".glow"), band: q(".band"), tr: q(".tr"), pen: q(".pen"), pat: q(".pat"),
      trace: q(".trace"), le: q(".le"), lp: q(".lp"), caption: -1, onCaption: null
    };
    v.l = cats.map(() => mk(q(".teth"), "line", {}));
    v.c = cats.map(() => glyph(q(".cats"), true));
    v.a = ans.map(() => glyph(q(".ans"), false));
    return v;
  }

  function draw(v, t, pressureTime = t) {
    const P = pw(pressureTime), s = surf(P);
    const gd = gelPath(s);
    v.gp.forEach(e => e.setAttribute("d", gd));
    let sd = "", ed = "";
    for (let x = 40; x <= 440; x += 8) sd += (x > 40 ? " L" : "M") + x + " " + s(x).toFixed(2);
    for (let x = 440; x >= 40; x -= 8) ed += ` L${x} ${(s(x) + 16 + 2 * Math.sin(x / 23)).toFixed(2)}`;
    v.skin.setAttribute("d", `M40 432 L${sd.slice(1)} L440 432 Z`);
    v.epi.setAttribute("d", sd + ed + " Z");
    v.sline.setAttribute("d", sd);
    v.arr.setAttribute("opacity", Math.min(1, P * 1.6).toFixed(3));
    v.art.setAttribute("r", (30 + 5 * P).toFixed(2));
    v.art.setAttribute("cy", (380 - 2 * P).toFixed(2));
    v.glow.setAttribute("cy", s(240).toFixed(1));
    v.glow.setAttribute("opacity", (0.75 * P).toFixed(3));
    const bu = ramp(t, 1.38, 2.05);
    v.band.setAttribute("y", (420 - bu * 400).toFixed(1));
    v.band.setAttribute("opacity", Math.sin(Math.PI * bu).toFixed(3));
    cats.forEach((p, i) => {
      const y = xy(p, s) - 3 * P * W(p.x, p.y) + 0.35 * Math.sin(t * 2.1 + p.ph);
      const x = p.x + 0.35 * Math.cos(t * 1.7 + p.ph);
      v.c[i].setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      const L = v.l[i];
      L.setAttribute("x1", x.toFixed(2)); L.setAttribute("y1", y.toFixed(2));
      L.setAttribute("x2", (p.x + p.dx).toFixed(2)); L.setAttribute("y2", xy({ x: p.x, y: p.y + p.dy }, s).toFixed(2));
    });
    ans.forEach((p, i) => {
      const w = W(p.x, p.y);
      const y = xy(p, s) - 80 * P * w + 0.7 * Math.sin(t * 2.6 + p.ph);
      const x = p.x + (near(p.x) - p.x) * 0.5 * P * w + 0.7 * Math.cos(t * 2.3 + p.ph);
      v.a[i].setAttribute("transform", `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
    });
    const te = Math.min(t, t1);
    let d = "";
    if (te > t0) for (let u = t0; u <= te + 1e-9; u += 0.012) d += (d ? " L" : "M") + tx(u).toFixed(1) + " " + (BY - sig(u)).toFixed(1);
    v.tr.setAttribute("d", d);
    v.trace.setAttribute("opacity", (1 - ramp(t, 8.4, 9.2)).toFixed(3));
    const on = t > t0 && t < t1;
    v.pen.setAttribute("opacity", on ? 1 : 0);
    if (on) {
      v.pen.setAttribute("cx", tx(te).toFixed(1));
      v.pen.setAttribute("cy", (BY - sig(te)).toFixed(1));
      v.pen.setAttribute("fill", t < 2.35 ? "var(--mi-ecg)" : "var(--mi-pw)");
    }
    v.pat.setAttribute("opacity", ease(ramp(t, 3.4, 4.1)).toFixed(3));
    v.le.setAttribute("opacity", ease(ramp(t, 1.7, 2.1)).toFixed(3));
    v.lp.setAttribute("opacity", ease(ramp(t, 3.3, 3.8)).toFixed(3));
    if (v.onCaption) {
      const k = captionAt(t);
      if (k !== v.caption) { v.caption = k; v.onCaption(captions[k]); }
    }
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const views = new Set();
  let running = false;
  const still = v => draw(v, 6.5, 3.15);
  const frame = now => {
    if (reduce.matches || !views.size) { running = false; return; }
    for (const v of views) {
      if (!v.host.isConnected && !v.big) { views.delete(v); seen?.unobserve(v.host); continue; }
      if (v.visible) draw(v, ((now - v.start) / 1000) % T);
    }
    requestAnimationFrame(frame);
  };
  const run = () => {
    if (reduce.matches) { views.forEach(still); return; }
    if (!running) { running = true; requestAnimationFrame(frame); }
  };
  reduce.addEventListener?.("change", run);
  const seen = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => { for (const e of entries) if (e.target.__mi) e.target.__mi.visible = e.isIntersecting; })
    : null;

  function mount(host, options = {}) {
    const v = build(host, Boolean(options.big));
    v.host = host;
    v.start = performance.now();
    v.visible = !seen;
    host.__mi = v;
    if (seen) seen.observe(host);
    v.onCaption = options.onCaption || null;
    still(v);
    views.add(v);
    run();
    return {
      restart() { v.start = performance.now(); v.caption = -1; if (reduce.matches) { still(v); v.onCaption?.(captions.join(" ")); } },
      stop() { views.delete(v); if (seen) seen.unobserve(host); }
    };
  }

  window.MechanoIonicAnimation = { mount, captions };
})();

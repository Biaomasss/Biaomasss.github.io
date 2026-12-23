/* Mechanism animations for selected papers, in the style of mechano-ionic-anim.js.
   Each scene is a loop drawn as SVG from the mechanism described in its paper;
   geometry, amplitudes and timing are schematic. Scenes are registered by the
   `animation` key used in publications.js. */
"use strict";
(() => {
  const NS = "http://www.w3.org/2000/svg";
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  const step = (t, a, b) => { const x = ramp(t, a, b); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;
  const bell = (x, m, s) => Math.exp(-(((x - m) / s) ** 2));
  const f1 = x => x.toFixed(1);
  const random = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const range = n => Array.from({ length: n }, (_, i) => i);
  const line = pts => pts.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("");
  const set = (node, attrs) => { for (const k in attrs) node.setAttribute(k, attrs[k]); };
  const show = (node, v) => node.setAttribute("opacity", clamp(v).toFixed(3));
  const mk = (parent, tag, attrs = {}) => {
    const node = document.createElementNS(NS, tag);
    set(node, attrs);
    parent.appendChild(node);
    return node;
  };
  const label = (x, y, text, extra = "") => `<text class="mi-lbl" x="${x}" y="${y}" ${extra}>${text}</text>`;
  const key = (x, y, text, color, extra = "") => `<text class="mi-lbl mi-keep" x="${x}" y="${y}" style="fill:${color}" ${extra}>${text}</text>`;
  const HOT = "#e07b2e", BLUE = "#2f63b5", RED = "#d0574b", MUTE = "#6b7280";

  const defs = id => `<defs>
  <linearGradient id="${id}metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset=".45" stop-color="#c5ccd4"/><stop offset="1" stop-color="#929ca8"/></linearGradient>
  <radialGradient id="${id}ball" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fafbfc"/><stop offset=".45" stop-color="#c9d0d8"/><stop offset="1" stop-color="#7f8a97"/></radialGradient>
  <linearGradient id="${id}gel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f7fc"/><stop offset=".55" stop-color="#e6eef8"/><stop offset="1" stop-color="#d6e3f3"/></linearGradient>
  <linearGradient id="${id}bath" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf4fb"/><stop offset="1" stop-color="#cfe4f4"/></linearGradient>
  <radialGradient id="${id}heat"><stop offset="0" stop-color="${HOT}" stop-opacity=".5"/><stop offset="1" stop-color="${HOT}" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}hotplate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4a661"/><stop offset="1" stop-color="#d9692a"/></linearGradient>
  <marker id="${id}ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M1 1L8 5L1 9" fill="none" stroke="context-stroke" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></marker>
 </defs>`;

  const scenes = {};

  /* 1. Gao et al., Matter 2025: DNA written on a metal foam, sealed by melting, released by electrocapillary flow */
  scenes["lm-dna"] = {
    T: 10.4, still: 8.4,
    alt: "Animation: DNA is synthesized on a metal foam, sealed inside as the foam melts into a capsule, and carried back to the surface by electrocapillary flow",
    captions: [
      [0, "Enzymes synthesize data-encoding DNA on the pore walls of a solid InSnBi foam, which melts at 47 °C."],
      [2.7, "At 60 °C the foam melts and collapses into a dense capsule. The DNA is sealed inside without being transferred to another medium."],
      [5.3, "The capsule is liquefied in buffer and held at −3 V. A surface-tension gradient drives electrocapillary flow, which carries the DNA from the interior to the surface."],
      [8, "The DNA stays bound to the metal surface, where it can be read repeatedly."]
    ],
    body: id => `<g class="all">
  <g class="bath"><path d="M130 120V440H694V120" fill="none" stroke="#9fb0c4" stroke-width="1.6"/><rect x="131" y="146" width="562" height="293" fill="url(#${id}bath)"/>
   <rect x="640" y="96" width="13" height="250" rx="3" fill="url(#${id}metal)" stroke="#929ca8"/><path d="M646 96V66H100V429H190" fill="none" stroke="#9aa3ad" stroke-width="1.6"/>
   <circle cx="100" cy="240" r="15" fill="#fff" stroke="${BLUE}" stroke-width="1.8"/><path d="M93 240H107" stroke="${BLUE}" stroke-width="2.4"/></g>
  <ellipse class="heat" cx="412" cy="408" rx="300" ry="58" fill="url(#${id}heat)"/>
  <rect x="190" y="420" width="444" height="16" rx="4" fill="url(#${id}metal)"/><rect class="hot" x="190" y="420" width="444" height="16" rx="4" fill="url(#${id}hotplate)"/>
  <clipPath id="${id}out"><path class="shape"/></clipPath>
  <path class="shape" fill="url(#${id}ball)" stroke="#8b96a3" stroke-width="1.4"/>
  <g class="pores" clip-path="url(#${id}out)" fill="#f7f9fb" stroke="#7f8a97" stroke-width="2"></g>
  <g class="flow" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="16 12"><ellipse cx="346" cy="302" rx="44" ry="74"/><ellipse cx="478" cy="302" rx="44" ry="74"/></g>
  <g class="dna" fill="none" stroke-width="3.2" stroke-linecap="round"></g>
  <g class="l1">${label(222, 124, "InSnBi foam")}${label(222, 142, "enzymatic DNA synthesis, 37 °C")}</g>
  <g class="l2">${key(650, 432, "60 °C", HOT)}</g>
  <g class="l3">${key(122, 246, "−3 V", BLUE)}${label(150, 134, "Electrocapillary flow")}</g>
 </g>`,
    setup(q) {
      const r = random(11), pores = [], dna = [];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) {
        const p = { u: -0.8 + i * 0.4 + (r() - 0.5) * 0.12 + (j % 2 ? 0.07 : -0.05), v: -0.66 + j * 0.66 + (r() - 0.5) * 0.12, r: 24 + r() * 9 };
        p.e = mk(q(".pores"), "circle");
        pores.push(p);
        for (let k = 0; k < 2; k++) {
          const a = r() * 1.6 + k * 3.1;
          dna.push({ p, a, du: (r() - 0.5) * 0.34, dv: (r() - 0.5) * 0.4, delay: r() * 0.9, e: mk(q(".dna"), "path", { d: "M0 0c3-7 7-7 9 0s6 7 9 0s6-7 9 0", pathLength: 1, stroke: k ? RED : BLUE }) });
        }
      }
      [...dna].sort((m, n) => (m.p.u + m.du) - (n.p.u + n.du)).forEach((d, i, all) => { d.end = -Math.PI * (1.06 - 1.12 * i / (all.length - 1)); });
      return { pores, dna, shapes: q.all(".shape"), all: q(".all"), bath: q(".bath"), heat: q(".heat"), hot: q(".hot"), flow: q(".flow"), l1: q(".l1"), l2: q(".l2"), l3: q(".l3") };
    },
    draw(s, t) {
      show(s.all, Math.min(ramp(t, 0, 0.5), 1 - ramp(t, 9.8, 10.35)));
      const c = step(t, 2.9, 4.6), a = mix(190, 138, c), b = mix(130, 124, c), n = mix(9, 2.15, c), cx = 412, cy = 421 - b;
      let d = "";
      for (let i = 0; i < 72; i++) {
        const w = i / 72 * 2 * Math.PI, x = Math.cos(w), y = Math.sin(w);
        d += (i ? "L" : "M") + f1(cx + a * Math.sign(x) * Math.abs(x) ** (2 / n)) + " " + f1(cy + b * Math.sign(y) * Math.abs(y) ** (2 / n));
      }
      s.shapes.forEach(e => e.setAttribute("d", d + "Z"));
      const close = 1 - step(t, 3, 4.35), squeeze = mix(1, 0.72, c);
      for (const p of s.pores) {
        p.x = cx + p.u * a * squeeze; p.y = cy + p.v * b * squeeze; p.now = p.r * close;
        set(p.e, { cx: f1(p.x), cy: f1(p.y), r: f1(Math.max(0, p.now)), opacity: clamp(close * 5).toFixed(2) });
      }
      for (const m of s.dna) {
        const grow = step(t, 0.6 + m.delay, 1.6 + m.delay), k = step(t, 5.9 + m.delay * 1.1, 7.2 + m.delay * 1.1);
        let x = m.p.x + Math.cos(m.a) * m.p.now + m.du * a * c, y = m.p.y + Math.sin(m.a) * m.p.now + m.dv * b * c;
        let rot = m.a + Math.PI + 0.12 * Math.sin(t * 2 + m.a * 3);
        if (k > 0) {
          const ux = (x - cx) / a, uy = (y - cy) / b, r0 = Math.hypot(ux, uy);
          let a0 = Math.atan2(uy, ux); if (a0 > Math.PI / 2) a0 -= 2 * Math.PI;
          const w = mix(a0, m.end, k), R = mix(r0, 1, k) - 0.22 * Math.sin(Math.PI * k) * r0;
          x = cx + a * R * Math.cos(w); y = cy + b * R * Math.sin(w);
          const turn = Math.atan2(Math.sin(w - rot), Math.cos(w - rot));
          rot += turn * k;
        }
        set(m.e, { transform: `translate(${f1(x)} ${f1(y)}) rotate(${f1(rot * 57.3)}) scale(${mix(1, 0.9, c).toFixed(2)})`, "stroke-dasharray": `${grow.toFixed(3)} 2`, opacity: grow > 0.01 ? 1 : 0 });
      }
      const heat = Math.min(step(t, 2.6, 3.1), 1 - step(t, 4.7, 5.2)), bath = step(t, 5.1, 5.7), flow = Math.min(step(t, 5.7, 6.1), 1 - step(t, 8, 8.5));
      show(s.heat, heat); show(s.hot, heat); show(s.bath, bath); show(s.flow, flow * 0.85);
      set(s.flow.children[0], { "stroke-dashoffset": f1(t * 60) }); set(s.flow.children[1], { "stroke-dashoffset": f1(-t * 60) });
      show(s.l1, 1 - step(t, 2.5, 2.9)); show(s.l2, heat); show(s.l3, bath);
    }
  };

  /* 2. Chen et al., IJEM 2026: pressure-gated self-pinch and self-healing */
  const X0 = 490, X1 = 780, ON = 176, OFF = 290;
  scenes["lm-switch"] = (() => {
    const P = t => step(t, 1.8, 2.6) - step(t, 5, 5.8);
    const pinch = t => ramp(t, 2.5, 2.58) - ramp(t, 5.42, 5.52);
    const t0 = 0.5, t1 = 7.8, tx = t => X0 + (t - t0) / (t1 - t0) * (X1 - X0);
    const level = t => mix(ON, OFF, ramp(t, 2.54, 2.6) - ramp(t, 5.46, 5.54));
    const cx = 240, top = x => p => 222 + 33 * p * bell(x, cx, 44);
    return {
      T: 9, still: 3.8, hold: 7.8,
      alt: "Animation: pressing an elastomer narrows its liquid-metal line until the current pinches it off; on release the line reconnects and the current returns",
      captions: [
        [0, "A liquid-metal line in an elastomer carries 1.0 A as a stretchable conductor."],
        [1.8, "Pressing narrows the line. Current density rises at the neck, and its magnetic field exerts a Lorentz force that squeezes the metal inward."],
        [2.55, "Contraction and force reinforce each other until the line breaks. This self-pinch switches the current off, and resistance rises about 10⁹-fold."],
        [5, "When the pressure is released, the elastic channel recovers, the liquid metal reconnects and the switch turns on again."]
      ],
      body: id => `<path d="M60 244H46V400H222M258 400H434V244H420" fill="none" stroke="#9aa3ad" stroke-width="2"/>
 <circle class="halo" cx="240" cy="400" r="46" fill="url(#${id}heat)"/><circle cx="240" cy="400" r="18" fill="#fff" stroke="#9aa3ad" stroke-width="2"/><circle class="lamp" cx="240" cy="400" r="17" fill="#f6b04e"/><path d="M228 388L252 412M252 388L228 412" stroke="#7f8a97" stroke-width="1.6"/>
 <path class="body" fill="url(#${id}gel)" stroke="#9fb0c4" stroke-width="1.4" stroke-linejoin="round"/>
 <path class="chan" fill="#fff" stroke="#b4c3d6" stroke-width="1"/>
 <path class="metal" fill="url(#${id}metal)" stroke="#8b96a3" stroke-width="1.2" stroke-linejoin="round"/>
 <g class="cur" fill="none" stroke="${BLUE}" stroke-width="2.6" stroke-dasharray="11 9" stroke-linecap="round"><path/><path/><path/></g>
 <g class="rings" fill="none" stroke="${HOT}"></g>
 <g class="force" stroke="${RED}" stroke-width="3.4" stroke-linecap="round"><path marker-end="url(#${id}ar)"/><path marker-end="url(#${id}ar)"/></g>
 <g class="probe"><rect x="212" y="-64" width="56" height="74" rx="26" fill="#f0c8b6" stroke="#e2a993" stroke-width="1.4"/><path d="M240 -52V-14" stroke="${HOT}" stroke-width="4" stroke-linecap="round" marker-end="url(#${id}ar)"/></g>
 <path d="M${X0} 130V318H${X1}" fill="none" stroke="#c9ced5" stroke-width="1.2"/><path d="M${X0} ${ON}H${X1}M${X0} ${OFF}H${X1}" stroke="#e4e6ea" stroke-dasharray="2 5"/>
 <g class="trace"><path class="trg tr" fill="none" stroke="${BLUE}" stroke-width="8" opacity=".1" stroke-linejoin="round"/><path class="tr" fill="none" stroke="${BLUE}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle class="pen" r="4.4" fill="${BLUE}"/></g>
 ${key(498, 164, "ON", BLUE)}${key(618, 280, "OFF", HOT)}${label(490, 118, "Current")}${label(752, 338, "Time")}${label(68, 312, "Elastomer")}${label(68, 192, "Liquid metal")}<g class="lf">${label(286, 120, "0.3 MPa")}</g>`,
      setup(q) {
        const rings = [110, 175, 240, 305, 370].map(x => ({ x, e: mk(q(".rings"), "ellipse", { cx: x }) }));
        return { rings, halo: q(".halo"), lamp: q(".lamp"), body: q(".body"), chan: q(".chan"), metal: q(".metal"), cur: [...q(".cur").children], curg: q(".cur"), force: q(".force"), probe: q(".probe"), tr: q.all(".tr"), trace: q(".trace"), pen: q(".pen"), lf: q(".lf") };
      },
      draw(s, t, held) {
        const p = P(t), k = pinch(t), on = 1 - (ramp(t, 2.54, 2.6) - ramp(t, 5.46, 5.54)), bot = 266;
        const xs = range(73).map(i => 60 + i * 5), up = xs.map(x => [x, 160 + 74 * p * bell(x, cx, 38)]);
        s.body.setAttribute("d", line(up) + "L420 322L60 322Z");
        const ct = x => top(x)(p);
        s.chan.setAttribute("d", line([...xs.map(x => [x, ct(x)]), [420, bot], [60, bot]]) + "Z");
        const half = x => (bot - ct(x)) / 2 * Math.max(0, 1 - 1.5 * k * bell(x, cx, 17)), mid = x => (bot + ct(x)) / 2;
        const fine = range(181).map(i => 60 + i * 2);
        s.metal.setAttribute("d", line([...fine.map(x => [x, mid(x) - half(x)]), ...fine.reverse().map(x => [x, mid(x) + half(x)])]) + "Z");
        s.cur.forEach((e, i) => { set(e, { d: line(xs.slice(1, -1).map(x => [x, mid(x) + (i - 1) * half(x) * 0.6])), "stroke-dashoffset": f1(-t * 90) }); });
        show(s.curg, on);
        for (const g of s.rings) {
          const near = bell(g.x, cx, 30), h = (bot - ct(g.x)) / 2;
          set(g.e, { cy: f1(mid(g.x)), rx: 9, ry: f1(h + 15), "stroke-width": f1(1.6 + 2.2 * p * near), opacity: (on * (0.6 + 0.4 * near * p)).toFixed(2) });
        }
        const y = mid(cx), h = half(cx), force = step(t, 2.05, 2.4) - step(t, 2.75, 3);
        s.force.children[0].setAttribute("d", `M240 ${f1(y - h - 34)}V${f1(y - h - 7)}`); s.force.children[1].setAttribute("d", `M240 ${f1(y + h + 34)}V${f1(y + h + 7)}`);
        show(s.force, force);
        const away = 46 * (1 - step(t, 1.2, 1.8) + step(t, 5.8, 6.5));
        s.probe.setAttribute("transform", `translate(0 ${f1(150 + 74 * p - away)})`);
        show(s.lamp, on); show(s.halo, on); show(s.lf, p);
        const te = Math.min(held ?? t, t1), pts = [];
        for (let u = t0; u < te; u += 0.03) pts.push([tx(u), level(u)]);
        const d = pts.length > 1 ? line(pts) : "";
        s.tr.forEach(e => e.setAttribute("d", d));
        set(s.pen, { cx: f1(tx(Math.max(te, t0))), cy: f1(level(te)), fill: level(te) > 240 ? HOT : BLUE });
        show(s.trace, Math.min(ramp(t, 0.4, 0.6), 1 - ramp(t, 8.2, 8.9)));
      }
    };
  })();

  /* 3. Hou et al., SCTS 2026: directional dewetting inside the oxide skin leaves oxide-Ga-oxide */
  scenes["ga-dewetting"] = {
    T: 9.8, still: 4.2,
    alt: "Animation: a solid gallium film on a tilted substrate melts from the top; the liquid retracts downhill and leaves a transparent oxide-gallium-oxide film",
    captions: [
      [0, "A solid gallium film about 50 μm thick is placed on a tilted substrate and heated from the top edge."],
      [1.4, "As the film melts, high surface tension and gravity pull the liquid gallium downhill inside its own oxide skin."],
      [3.8, "The inner oxide surface binds gallium strongly, so a continuous metallic layer remains between the two oxide skins after the liquid retracts."],
      [6.6, "The film left behind is 4.8 nm thick, encapsulated by its own oxide, conductive and more than 80% transparent."]
    ],
    body: id => `<clipPath id="${id}lens"><circle cx="610" cy="236" r="140"/></clipPath><g class="all">
 <g transform="matrix(2.6 -.3 -.75 3 165 98)">
  <path d="M0 0H100V100H0Z" fill="#dcebf5" stroke="#9fb0c4" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
  <text x="50" y="62" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="38" fill="#7fa6c9">2D</text>
  <path d="M8 6H92V94H8Z" fill="none" stroke="#a9bfd3" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
  <rect class="thin" x="8" y="6" width="84" fill="#8fb9c4" fill-opacity=".34" stroke="#5f9aa8" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
  <ellipse class="heat" cx="50" rx="62" ry="24" fill="url(#${id}heat)"/>
  <rect class="solid" x="8" width="84" fill="#b9c1ca" stroke="#8b96a3" stroke-width="1.2" vector-effect="non-scaling-stroke"/>
  <g class="pud"><path fill="url(#${id}metal)" stroke="#7f8a97" stroke-width="1.6" vector-effect="non-scaling-stroke"/><path class="shine" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85" vector-effect="non-scaling-stroke"/></g>
 </g>
 <path class="harrow" d="M118 96L60 330" stroke="${HOT}" stroke-width="5" stroke-linecap="round" marker-end="url(#${id}ar)" pathLength="1"/>
 <path class="lead" fill="none" stroke="#9aa3ad" stroke-width="1.4" stroke-dasharray="4 4"/>
 <circle cx="610" cy="236" r="140" fill="#fbfcfe"/><g clip-path="url(#${id}lens)">
  <rect x="460" y="306" width="300" height="80" fill="#dcebf5"/><path class="liq" fill="url(#${id}metal)"/>
  <rect x="460" y="292" width="300" height="14" fill="#5d86c0"/><path class="skin" fill="none" stroke="#5d86c0" stroke-width="14"/>
  <g class="ga" fill="#4d5866"></g><g fill="#f0a79d">${range(21).map(i => `<circle cx="${466 + i * 14.5}" cy="299" r="3.6"/>`).join("")}</g><g class="ox" fill="#f0a79d"></g>
  <g class="pull" stroke="${BLUE}"><path d="M0 0H62" stroke-width="5" stroke-linecap="round" marker-end="url(#${id}ar)"/></g>
 </g><circle cx="610" cy="236" r="140" fill="none" stroke="#9fb0c4" stroke-width="1.8"/>
 <g class="hl">${label(60, 60, "Heating", `style="fill:${HOT}"`)}</g>${label(342, 416, "Tilted substrate")}<g class="tri">${label(530, 202, "oxide")}${key(530, 226, "2D Ga, 4.8 nm", "#1b1e22")}${label(530, 246, "oxide")}</g><g class="liql">${label(655, 262, "liquid Ga")}</g></g>`,
    setup(q) {
      const dots = (sel, r) => range(21).map(i => ({ x: 466 + i * 14.5, e: mk(q(sel), "circle", { r }) }));
      return { all: q(".all"), thin: q(".thin"), heat: q(".heat"), solid: q(".solid"), pud: q(".pud"), harrow: q(".harrow"), hl: q(".hl"), lead: q(".lead"), liq: q(".liq"), skin: q(".skin"), pull: q(".pull"), tri: q(".tri"), liql: q(".liql"), ga: dots(".ga", 4.4), ox: dots(".ox", 3.6) };
    },
    draw(s, t) {
      show(s.all, Math.min(ramp(t, 0, 0.5), 1 - ramp(t, 9.2, 9.75)));
      const k = ramp(t, 1, 6.2), f = 6 + 88 * (0.9 * k + 0.1 * k * k), melt = step(t, 0.8, 1.6), w = melt * (6 + 11 * k), off = step(t, 6.2, 6.9);
      set(s.thin, { height: f1(Math.max(0, f - 6)) }); show(s.thin, k > 0.01 ? 1 : 0);
      const y0 = Math.min(94, f + w * 0.55); set(s.solid, { y: f1(y0), height: f1(94 - y0) }); show(s.solid, y0 < 93.9 ? 1 : 0);
      const e = f - 2, bow = w * 0.85;
      s.pud.children[0].setAttribute("d", `M8 ${f1(e)}Q50 ${f1(e + bow * 0.5)} 92 ${f1(e)}Q95 ${f1(e + w * 0.5)} 89 ${f1(e + w * 0.75)}Q50 ${f1(e + w + bow)} 11 ${f1(e + w * 0.75)}Q5 ${f1(e + w * 0.5)} 8 ${f1(e)}Z`);
      s.pud.children[1].setAttribute("d", `M20 ${f1(e + w * 0.42)}Q42 ${f1(e + w * 0.75)} 64 ${f1(e + w * 0.62)}`);
      s.pud.setAttribute("transform", `translate(0 ${f1(off * 22)})`); show(s.pud, melt * (1 - off));
      const heat = step(t, 0.5, 1) * (1 - step(t, 6.2, 6.9));
      set(s.heat, { cy: f1(f - 8) }); show(s.heat, heat);
      set(s.harrow, { d: `M118 96L${f1(118 - 58 * mix(0.25, 1, k))} ${f1(96 + 234 * mix(0.25, 1, k))}` }); show(s.harrow, heat); show(s.hl, heat);
      const fx = 165 + 92 * 2.6 - 0.75 * f, fy = 98 - 92 * 0.3 + 3 * f;
      s.lead.setAttribute("d", `M${f1(fx)} ${f1(fy)}L${f1(610 - 140 * Math.cos(Math.atan2(fy - 236, 610 - fx)))} ${f1(236 + 140 * Math.sin(Math.atan2(fy - 236, 610 - fx)))}`);
      const xc = mix(mix(100, 440, step(t, 1, 2)), 800, step(t, 1.8, 6.2)), top = x => 272 - 0.62 * 14 * Math.log(1 + Math.exp((x - xc) / 14)), xs = range(31).map(i => 460 + i * 10), pts = xs.map(x => [x, Math.max(80, top(x))]);
      s.skin.setAttribute("d", line(pts)); s.liq.setAttribute("d", line(pts) + "L760 292L460 292Z");
      for (const g of s.ox) set(g.e, { cx: g.x, cy: f1(top(g.x)) });
      for (const g of s.ga) { set(g.e, { cx: g.x, cy: 285.5 }); show(g.e, ramp(g.x, xc + 24, xc - 10)); }
      s.pull.setAttribute("transform", `translate(${f1(xc + 62)} 272)`); show(s.pull, step(t, 2, 2.5) * (1 - step(t, 4.4, 5)));
      show(s.tri, step(t, 6, 6.6)); show(s.liql, (1 - step(t, 3.6, 4.1)) * step(t, 1.5, 1.9));
    }
  };

  /* 4. Ma et al., Small Structures 2025: adhesive wear embeds gallium in paper, then a groove holds the liquid */
  scenes["shear-printing"] = {
    T: 10.6, still: 9.4,
    alt: "Animation: a ball-point pen shears a solid gallium film into paper fibers and forms a groove; after heating, liquid gallium fills the groove and survives an eraser",
    captions: [
      [0, "A solid gallium film, covered by a protective PET film, is laid on paper. The view is a cross-section of the line being printed."],
      [1.1, "A ball-point pen applies shear force. The soft gallium wears off into the fiber network, while the pressure leaves a microgroove in the paper."],
      [4.1, "Heating melts the film. The excess liquid retracts and is wiped away, but the embedded gallium stays in the fibers."],
      [6, "The embedded gallium acts as a metallophilic anchor, so liquid gallium wets and fills the microgroove."],
      [7.4, "Embedded in both the fibers and the groove, the circuit remains conductive after rubbing with an eraser."]
    ],
    body: id => `<clipPath id="${id}pap"><path class="paper"/></clipPath><radialGradient id="${id}pen" cx=".38" cy=".6" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#ccd3da"/><stop offset="1" stop-color="#8b96a3"/></radialGradient><g class="all">
 <ellipse class="heat" cx="412" cy="290" rx="380" ry="150" fill="url(#${id}heat)"/>
 <path class="paper" fill="#fbf5e8" stroke="#d9c9a8" stroke-width="1.4"/>
 <g clip-path="url(#${id}pap)"><g class="fib" fill="none" stroke-linecap="round"></g><g class="deb" fill="url(#${id}ball)" stroke="#6f7a87" stroke-width=".9"></g></g>
 <path class="fill" fill="url(#${id}metal)" stroke="#7f8a97" stroke-width="1.4"/>
 <path class="film" fill="none" stroke="#a7b0bb" stroke-width="17"/><path class="film2" fill="none" stroke="#dfe4e9" stroke-width="3"/>
 <path class="pet" fill="none" stroke="#f0c874" stroke-width="10" stroke-opacity=".85"/>
 <g class="pen"><path d="M344 -112L364 -28H460L480 -112V-260H344Z" fill="#53647a"/><path d="M356 -44L364 -28H460L468 -44Z" fill="#c99b46"/><circle cx="412" cy="0" r="58" fill="url(#${id}pen)" stroke="#7f8a97" stroke-width="1.4"/><g class="roll" fill="none" stroke="#8b96a3" stroke-width="2" opacity=".7"></g></g>
 <g class="eras"><rect x="-62" y="-84" width="124" height="84" rx="12" fill="#6fa8dc"/><rect x="-62" y="-30" width="124" height="30" rx="8" fill="#f7f9fb" stroke="#c9d3de"/></g>
 <g class="l1">${label(64, 204, "PET film")}${label(64, 224, "Solid Ga film")}</g>${label(64, 440, "Paper fiber network")}<g class="l2">${key(610, 170, "Shear force", BLUE)}</g><g class="l3">${key(610, 170, "Heating", HOT)}</g><g class="l4">${label(490, 226, "Embedded liquid Ga")}</g></g>`,
    setup(q) {
      const r = random(23), fib = [], deb = [];
      for (let i = 0; i < 62; i++) {
        const x = 30 + r() * 730, y = 262 + r() * 150, L = 90 + r() * 130, a = (r() - 0.5) * 0.9, b = (r() - 0.5) * 34;
        const pts = range(9).map(k => { const u = k / 8 - 0.5; return [x + u * L * Math.cos(a), y + u * L * Math.sin(a) + b * (0.25 - u * u) * 2]; });
        fib.push({ pts, e: mk(q(".fib"), "path", { stroke: ["#d8c39a", "#c9b083", "#e3d3b1"][i % 3], "stroke-width": 3 + r() * 2.4 }) });
      }
      for (let i = 0; i < 52; i++) deb.push({ x: 412 + (r() + r() - 1) * 84, d: 3 + r() * r() * 42, at: 1.9 + r() * 1.7, e: mk(q(".deb"), "circle", { r: 2.8 + r() * 3.6 }) });
      return { fib, deb, paper: q.all(".paper"), all: q(".all"), heat: q(".heat"), fill: q(".fill"), film: q(".film"), film2: q(".film2"), pet: q(".pet"), pen: q(".pen"), roll: range(3).map(() => mk(q(".roll"), "path")), eras: q(".eras"), l1: q(".l1"), l2: q(".l2"), l3: q(".l3"), l4: q(".l4") };
    },
    draw(s, t) {
      show(s.all, Math.min(ramp(t, 0, 0.5), 1 - ramp(t, 10, 10.55)));
      const S = 262, D = 40 * (0.55 * step(t, 1.5, 1.9) + 0.25 * step(t, 2.3, 2.6) + 0.2 * step(t, 3, 3.3));
      const shape = x => { const u = Math.abs(x - 412) / 74; return u < 1 ? (1 - u * u) ** 1.4 : 0; }, g = x => S + D * shape(x);
      const xs = range(74).map(i => 47 + i * 10), base = xs.map(x => [x, g(x)]);
      s.paper.forEach(e => e.setAttribute("d", line(base) + "L777 418L47 418Z"));
      for (const f of s.fib) f.e.setAttribute("d", line(f.pts.map(([x, y]) => [x, y + D * shape(x) * clamp(1 - (y - S) / 120)])));
      for (const d of s.deb) { const on = step(t, d.at, d.at + 0.35); set(d.e, { cx: f1(d.x), cy: f1(g(d.x) + d.d * on) }); show(d.e, on); }
      const peel = step(t, 4.9, 5.6), shrink = step(t, 4.6, 5.9), ex = mix(365, 40, shrink), near = xs.filter(x => Math.abs(x - 412) <= ex);
      const film = near.length > 1 ? near : [402, 412, 422];
      s.film.setAttribute("d", line(film.map(x => [x, g(x) - 8.5]))); s.film2.setAttribute("d", line(film.map(x => [x, g(x) - 14])));
      const gone = 1 - step(t, 5.7, 6.1); show(s.film, gone); show(s.film2, gone);
      s.pet.setAttribute("d", line(xs.map(x => [x, g(x) - 22 - peel * (50 + (x - 47) * 0.16)]))); show(s.pet, 1 - peel);
      const down = step(t, 0.7, 1.5) * (1 - step(t, 3.9, 4.6)), py = g(412) - 27 - 58 - 235 * (1 - down);
      s.pen.setAttribute("transform", `translate(0 ${f1(py)})`); show(s.pen, step(t, 0.5, 0.9) * (1 - step(t, 4.3, 4.6)));
      const rolling = clamp(t - 1.6, 0, 2.2);
      s.roll.forEach((e, i) => { const y = -52 + ((rolling * 46 + i * 35) % 104), w = Math.sqrt(Math.max(0, 57 * 57 - y * y)); e.setAttribute("d", `M${f1(412 - w)} ${f1(y)}Q412 ${f1(y + 16)} ${f1(412 + w)} ${f1(y)}`); });
      const wet = step(t, 6, 7), rub = step(t, 7.7, 9.3), crown = mix(15, 4, rub), hw = 68 * wet, ys = range(29).map(i => 412 - hw + i * hw / 14);
      s.fill.setAttribute("d", wet > 0.02 ? line([...ys.map(x => [x, g(x)]), ...[...ys].reverse().map(x => [x, Math.min(g(x), mix(S + D, S, wet) - crown * wet * (1 - ((x - 412) / hw) ** 2))])]) + "Z" : "");
      const e = step(t, 7.4, 7.8) * (1 - step(t, 9.3, 9.7)), ex2 = 412 - 250 * Math.cos(clamp((t - 7.7) / 1.6) * Math.PI * 3);
      s.eras.setAttribute("transform", `translate(${f1(ex2)} ${f1(S - 4 - 60 * (1 - e))}) rotate(-4)`); show(s.eras, e);
      const heat = step(t, 4.3, 4.8) * (1 - step(t, 5.8, 6.3)); show(s.heat, heat); show(s.l3, heat);
      show(s.l1, 1 - step(t, 4.2, 4.6)); show(s.l2, step(t, 1.5, 1.8) * (1 - step(t, 3.7, 4))); show(s.l4, step(t, 6.8, 7.2));
    }
  };

  /* 5. Lu et al., ACHM 2025: oxidized LM coats salt, solidifies, salt dissolves, polymer fills, composite stretches */
  scenes["lm-skeleton"] = {
    T: 11.4, still: 5.9,
    alt: "Animation: liquid metal coats salt crystals, solidifies and stays as a hollow skeleton when the salt dissolves; polymer fills it and the composite conducts while stretched",
    captions: [
      [0, "Stirring in air keeps renewing the oxide on the liquid metal. The oxidized metal adheres to the salt microparticles and coats them."],
      [2.6, "The mixture is pressed into shape and cooled to −25 °C. Solidification stiffens the thin metal walls."],
      [4, "Ice water dissolves the salt and leaves a hollow metal skeleton with a density of 0.2 g/cm³."],
      [6.2, "Liquid polymer precursor fills the pores by capillarity and is then cured."],
      [8, "The connected skeleton conducts without sintering at only 3.7 vol% metal, and it stays connected when the composite is stretched."]
    ],
    body: id => `<clipPath id="${id}rise"><path class="rise"/></clipPath><g class="all"><rect class="water" x="150" y="110" width="524" height="290" rx="14" fill="url(#${id}bath)"/>
 <g class="circ"><path class="wire" fill="none" stroke="#9aa3ad" stroke-width="2"/><circle class="halo" cx="412" cy="84" r="50" fill="url(#${id}heat)"/><circle class="led" cx="412" cy="84" r="15" fill="#f6b04e" stroke="#c98a2f" stroke-width="1.6"/></g>
 <g class="blk"><g clip-path="url(#${id}rise)"><rect x="-146" y="-102" width="292" height="204" rx="8" fill="#8dbbe8" fill-opacity=".6" stroke="#4f8fcb" stroke-width="1.6" vector-effect="non-scaling-stroke"/></g><g class="cells" stroke="#8a95a2"></g></g>
 <g class="ions"></g><circle class="drop" cx="412" fill="url(#${id}ball)" stroke="#8b96a3"/>
 <g class="grips" fill="#53647a"><rect y="-74" width="26" height="148" rx="5"/><rect y="-74" width="26" height="148" rx="5"/></g>
 <g class="l1">${label(150, 80, "Liquid metal + salt microparticles, stirred in air")}</g><g class="l2">${key(360, 90, "−25 °C", BLUE)}</g><g class="l3">${label(168, 136, "Ice water")}</g><g class="l4">${label(324, 418, "Capillary filling of polymer")}</g></g>`,
    setup(q) {
      const r = random(5), cells = [], ions = [];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
        const x = -115 + i * 46, y = -69 + j * 46, a = r() * 6.28, R = 60 + r() * 130;
        const e = mk(q(".cells"), "g");
        cells.push({ x, y, sx: Math.cos(a) * R * 1.35, sy: Math.sin(a) * R * 0.72 + 24, rot: (r() - 0.5) * 9, spin: (r() - 0.5) * 240, delay: r() * 0.8, e,
          coat: mk(e, "rect", { x: -22, y: -22, width: 44, height: 44, rx: 5, fill: "none", "vector-effect": "non-scaling-stroke" }),
          lite: mk(e, "path", { d: "M-20 -23H20M-23 -20V20", stroke: "#e9edf1", "stroke-width": 1.8, fill: "none", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }),
          salt: mk(e, "g") });
        const c = cells.at(-1); mk(c.salt, "rect", { x: -19, y: -19, width: 38, height: 38, rx: 3, fill: "#f3efda", stroke: "#cfc69a", "stroke-width": 1.2 }); mk(c.salt, "path", { d: "M-13 -13H9L13 -9V13", fill: "none", stroke: "#fff", "stroke-width": 2.4 });
        for (let k = 0; k < 2; k++) ions.push({ x: 412 + x, y: 258 + y, a: r() * 6.28, d: 60 + r() * 110, at: 4.3 + r() * 1.1, e: mk(q(".ions"), "circle", { r: 3.4, fill: k ? "#6aa67a" : "#b48bd0" }) });
      }
      return { cells, ions, all: q(".all"), water: q(".water"), circ: q(".circ"), wire: q(".wire"), halo: q(".halo"), led: q(".led"), blk: q(".blk"), rise: q(".rise"), drop: q(".drop"), grips: q(".grips"), l1: q(".l1"), l2: q(".l2"), l3: q(".l3"), l4: q(".l4") };
    },
    draw(s, t) {
      show(s.all, Math.min(ramp(t, 0, 0.5), 1 - ramp(t, 10.8, 11.35)));
      const pack = step(t, 2, 3), dis = step(t, 4.2, 5.6), pull = step(t, 8.4, 9.3) - 0.55 * step(t, 9.4, 9.9) + 0.55 * step(t, 9.9, 10.4), sx = 1 + 0.95 * pull, sy = 1 / Math.sqrt(sx);
      s.blk.setAttribute("transform", `translate(412 258) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
      const stir = ramp(t, 0.2, 2.4) * 3.4;
      for (const c of s.cells) {
        const coat = step(t, 0.5 + c.delay, 1.5 + c.delay), x = c.sx * Math.cos(stir) - c.sy * 1.5 * Math.sin(stir), y = c.sx * 0.6 * Math.sin(stir) + c.sy * Math.cos(stir);
        c.e.setAttribute("transform", `translate(${f1(mix(x, c.x, pack))} ${f1(mix(y, c.y, pack))}) rotate(${f1(mix(c.spin * ramp(t, 0, 2.6) - c.spin, 0, pack) + c.rot * (1 - pack * 0.5))})`);
        set(c.coat, { "stroke-width": f1(6.2 * coat) }); show(c.coat, coat); show(c.lite, coat);
        c.salt.setAttribute("transform", `scale(${(1 - 0.55 * dis).toFixed(3)})`); show(c.salt, 1 - dis);
      }
      for (const i of s.ions) { const k = ramp(t, i.at, i.at + 1.5); set(i.e, { cx: f1(i.x + Math.cos(i.a) * i.d * k), cy: f1(i.y + Math.sin(i.a) * i.d * 0.7 * k) }); show(i.e, Math.sin(Math.PI * k)); }
      const used = step(t, 0.4, 2.1); set(s.drop, { cy: f1(mix(150, 220, used)), r: f1(48 * (1 - used)) }); show(s.drop, used < 0.99 ? 1 : 0);
      const h = mix(128, -114, step(t, 6.3, 7.8)), wave = xs => xs.map(x => [x, h + 5 * Math.sin(x / 23 + t * 3) - 6 * Math.cos(x / 7.3)]);
      s.rise.setAttribute("d", line([...wave(range(31).map(i => -150 + i * 10)), [150, 130], [-150, 130]]) + "Z");
      const water = step(t, 3.8, 4.3) * (1 - step(t, 5.7, 6.2)); show(s.water, water); show(s.l3, water);
      const on = step(t, 8, 8.4), hw = 146 * sx - 8; show(s.circ, on); show(s.grips, on);
      s.grips.children[0].setAttribute("transform", `translate(${f1(412 - hw - 26)} 258)`); s.grips.children[1].setAttribute("transform", `translate(${f1(412 + hw)} 258)`);
      s.wire.setAttribute("d", `M${f1(412 - hw - 13)} 184V84H397M427 84H${f1(412 + hw + 13)}V184`); show(s.halo, on);
      show(s.l1, 1 - step(t, 2.2, 2.6)); show(s.l2, step(t, 2.8, 3.2) * (1 - step(t, 3.7, 4))); show(s.l4, step(t, 6.3, 6.7) * (1 - step(t, 7.7, 8)));
    }
  };

  /* 6. Chen et al., Advanced Science 2024: tilt moves LM, resistance and Joule heat rise, LCE bends until its tip is level */
  scenes["gravitropism"] = (() => {
    const MAX = 70, tilt = t => MAX * (step(t, 1, 1.9) - step(t, 7, 9)), bend = t => MAX * (step(t, 2.4, 5) - step(t, 7.4, 9.5));
    const L = 300, N = 50, ox = 104, oy = 158, rad = Math.PI / 180;
    return {
      T: 10.4, still: 5.8,
      alt: "Animation: when a soft actuator is tilted, liquid metal flows out of its heater line, the line heats up and the actuator bends until its tip is level, as a tilted plant shoot bends upright",
      captions: [
        [0, "The heater is a liquid-metal line with a reservoir at its tip, printed on a liquid crystal elastomer. When level, the full line has low resistance and gives little heat."],
        [1, "On tilting, gravity drains liquid metal from the line into the reservoir. The line thins, so resistance and Joule heat rise at constant current."],
        [2.6, "Heat contracts the liquid crystal elastomer and the actuator bends upward, much as a tilted plant shoot does."],
        [4.8, "Bending lets metal flow back and limits the heating. At 0.8 A this negative feedback stops the actuator when its tip is level."],
        [7, "Tilting back refills the line. The actuator cools and flattens."]
      ],
      body: id => `<path d="M${ox} ${oy}H440" stroke="#c9ced5" stroke-width="1.4" stroke-dasharray="4 5"/><path class="level" stroke="#c9ced5" stroke-width="1.4" stroke-dasharray="4 5"/>
 <path class="hglow" fill="none" stroke="${HOT}" stroke-width="44" stroke-linecap="round"/>
 <path class="sil" fill="none" stroke="#f0b560" stroke-width="9"/><path class="lce" fill="none" stroke="#6ea6dc" stroke-width="11"/><path class="lceh" fill="none" stroke="#df6a4c" stroke-width="11"/>
 <path class="lm" fill="url(#${id}metal)" stroke="#6f7a87" stroke-width="1.3" stroke-linejoin="round"/>
 <g class="clampg"><rect x="-44" y="-26" width="54" height="52" rx="7" fill="#53647a"/><circle cx="-17" cy="0" r="5" fill="#dfe4e9"/></g>
 <path d="M412 330V392" stroke="${BLUE}" stroke-width="3.4" stroke-linecap="round" marker-end="url(#${id}ar)"/><text class="mi-lbl mi-keep" x="426" y="368" style="fill:${BLUE};font-style:italic">g</text>
 <g class="plant"><g class="roots" stroke="#e9d9b4" stroke-width="2.6" fill="none" stroke-linecap="round"></g><path class="stemo" fill="none" stroke="#9fb665" stroke-width="15" stroke-linecap="round"/><path class="stem" fill="none" stroke="#d9e3a5" stroke-width="11" stroke-linecap="round"/><g class="aux" fill="#4d9a3c"></g><g class="leaf"><path d="M0 0C14 -30 54 -38 74 -20C58 6 24 14 0 0ZM0 0C-14 -30 -54 -38 -74 -20C-58 6 -24 14 0 0Z" fill="#69b04c" stroke="#4c8a35" stroke-width="1.4"/><path d="M4 -2C24 -14 44 -20 64 -19M-4 -2C-24 -14 -44 -20 -64 -19" fill="none" stroke="#cfe5b8" stroke-width="1.6"/></g>
  <g class="pot"><path d="M-46 0H46L34 76H-34Z" fill="#b0704a" stroke="#8c5434" stroke-width="1.4"/><rect x="-52" y="-12" width="104" height="20" rx="4" fill="#c3845b" stroke="#8c5434" stroke-width="1.4"/></g></g>
 ${label(60, 82, "LM heater on liquid crystal elastomer")}${label(524, 456, "Plant shoot")}<g class="lt">${label(250, 450, "LM drains to the reservoir")}</g><g class="lb">${key(178, 456, "tip stays level", BLUE)}</g>`,
      setup(q) {
        return { hglow: q(".hglow"), sil: q(".sil"), lce: q(".lce"), lceh: q(".lceh"), lm: q(".lm"), clampg: q(".clampg"), level: q(".level"), stem: q.all(".stem, .stemo"), leaf: q(".leaf"), pot: q(".pot"), lt: q(".lt"), lb: q(".lb"), aux: range(11).map(i => ({ s: 0.12 + i * 0.075, o: (i % 3 - 1) * 3.2, e: mk(q(".aux"), "circle", { r: 2.4 }) })) };
      },
      draw(s, t) {
        const a = tilt(t), b = bend(t), pts = [], at = [];
        let x = ox, y = oy;
        for (let i = 0; i <= N; i++) { const w = (a - b * i / N) * rad; pts.push([x, y]); at.push(w); x += Math.cos(w) * L / N; y += Math.sin(w) * L / N; }
        const side = d => pts.map(([px, py], i) => [px + Math.sin(at[i]) * d, py - Math.cos(at[i]) * d]);
        s.lce.setAttribute("d", line(pts)); s.lceh.setAttribute("d", line(pts)); s.hglow.setAttribute("d", line(pts)); s.sil.setAttribute("d", line(side(-10)));
        const thick = at.map((w, i) => i > 41 ? 13 : 13 * (1 - 0.8 * Math.sin(clamp(w, 0, 1.5)))), lost = thick.reduce((m, h) => m + 13 - h, 0) / (13 * 42);
        const edge = pts.map(([px, py], i) => { if (i < 3) return null; const bulge = i > 40 ? 34 * lost * Math.sin(Math.PI * clamp((i - 40) / 9.5)) : 0, h = 6 + thick[i] * (i > 49 ? 0.3 : 1) + bulge; return [px + Math.sin(at[i]) * h, py - Math.cos(at[i]) * h]; }).filter(Boolean);
        s.lm.setAttribute("d", line([...edge, ...side(6).slice(3).reverse()]) + "Z");
        const heat = clamp(Math.max(b / MAX, lost * 1.1 * step(t, 1.2, 2.6) * (1 - step(t, 7, 9.2))));
        show(s.lceh, heat * 0.85); show(s.hglow, heat * 0.17);
        s.clampg.setAttribute("transform", `translate(${ox} ${oy}) rotate(${f1(a)})`);
        const tip = pts[N]; s.level.setAttribute("d", `M${f1(tip[0] - 60)} ${f1(tip[1])}h110`); show(s.level, b / MAX);
        const px = 560, py = 350, sp = [], pa = [], ap = a * 0.93, bp = b * 0.93; let u = px, v = py;
        for (let i = 0; i <= 30; i++) { const w = (-90 + ap - bp * clamp(i / 24)) * rad; sp.push([u, v]); pa.push(w); u += Math.cos(w) * 5; v += Math.sin(w) * 5; }
        s.stem.forEach(e => e.setAttribute("d", line(sp)));
        s.leaf.setAttribute("transform", `translate(${f1(sp[30][0])} ${f1(sp[30][1])}) rotate(${f1(ap - bp)}) scale(.86)`);
        s.pot.setAttribute("transform", `translate(${px} ${py}) rotate(${f1(ap)})`);
        const settle = step(t, 1.4, 2.6) * (1 - step(t, 7.6, 9.4));
        for (const c of s.aux) { const i = Math.round(c.s * 30), o = mix(c.o, 3.6 + c.o * 0.25, settle); set(c.e, { cx: f1(sp[i][0] - Math.sin(pa[i]) * o), cy: f1(sp[i][1] + Math.cos(pa[i]) * o) }); }
        show(s.lt, step(t, 1.6, 2) * (1 - step(t, 3.6, 4))); show(s.lb, step(t, 4.8, 5.2) * (1 - step(t, 7, 7.3)));
      }
    };
  })();

  /* 7. Chen et al., ACS AMI 2023: anodic oxidation keeps a molten gallium film intact and colors it */
  scenes["ga-oxidation"] = (() => {
    const heart = "M0 92C-34 62 -108 18 -108 -38C-108 -78 -78 -100 -50 -100C-26 -100 -8 -86 0 -66C8 -86 26 -100 50 -100C78 -100 108 -78 108 -38C108 18 34 62 0 92Z";
    return {
      T: 10.2, still: 8.4,
      alt: "Animation: of two heart-shaped gallium films, the one oxidized electrochemically gains structural color and stays whole when melted, while the untreated one breaks up",
      captions: [
        [0, "Two solid gallium films. The right one is the anode in a sodium sulfate solution at 10 V, facing a platinum cathode."],
        [1.4, "Anodic oxidation thickens the gallium oxide layer from about 5 nm to about 30 nm in 2 minutes and strengthens its adhesion to the gallium."],
        [3, "Further oxidation to about 150 nm in 10 minutes makes the oxide nanoporous, which gives the film a structural color."],
        [5.2, "On heating, high surface tension breaks up the untreated film as it melts. The oxidized film keeps its shape."]
      ],
      body: id => `<linearGradient id="${id}iri" gradientUnits="userSpaceOnUse" x1="-110" y1="-100" x2="110" y2="90" spreadMethod="reflect"><stop offset="0" stop-color="#f2a7c3"/><stop offset=".3" stop-color="#f3d98b"/><stop offset=".55" stop-color="#8fd6b4"/><stop offset=".8" stop-color="#86b6ee"/><stop offset="1" stop-color="#c3a2e6"/></linearGradient>
 <mask id="${id}brk" maskUnits="userSpaceOnUse" x="-130" y="-120" width="260" height="230"><path d="${heart}" fill="#fff"/><path class="shr" d="${heart}" fill="none" stroke="#000"/><g class="holes" fill="#000"></g></mask><g class="all">
 <g class="cell"><path d="M428 108V416H776V108" fill="none" stroke="#9fb0c4" stroke-width="1.8"/><rect x="429" y="140" width="346" height="275" fill="url(#${id}bath)"/><path d="M570 150V72H640M664 72H738V160" fill="none" stroke="#9aa3ad" stroke-width="2"/><path d="M640 56V88M664 63V81" stroke="#4d5866" stroke-width="3"/><rect x="730" y="160" width="16" height="200" rx="3" fill="url(#${id}metal)" stroke="#8b96a3"/><g class="bub" fill="#fff" stroke="#8fb4d4" stroke-width="1.4"></g><g class="ion" fill="#3a63ad"></g>${label(618, 50, "+")}${label(678, 50, "−")}${label(712, 382, "Pt")}${key(560, 60, "10 V", BLUE, 'text-anchor="end"')}</g>
 <ellipse class="heat" cx="210" cy="330" rx="180" ry="120" fill="url(#${id}heat)"/><ellipse class="heat" cx="570" cy="330" rx="180" ry="120" fill="url(#${id}heat)"/>
 <g transform="translate(210 262)"><g mask="url(#${id}brk)"><path d="${heart}" fill="url(#${id}metal)"/><g class="rims" fill="none" stroke="#7f8a97" stroke-width="7"></g><path class="melt" d="${heart}" fill="none" stroke="#7f8a97" stroke-width="2"/></g></g>
 <g transform="translate(570 262)"><path d="${heart}" fill="url(#${id}metal)"/><path class="col" d="${heart}" fill="url(#${id}iri)"/><path class="shell" d="${heart}" fill="none" stroke="#51708f" stroke-linejoin="round"/><g class="pore" fill="#40566f"></g><path d="M-82 -44C-80 -66 -66 -78 -48 -80" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></g>
 ${label(158, 130, "Untreated film")}<g class="lo">${label(504, 130, "Oxidized film")}</g><g class="lh">${key(390, 440, "Heating", HOT, 'text-anchor="middle"')}</g><g class="lr">${label(178, 400, "Breakup")}${label(530, 400, "Breakup-free")}</g></g>`,
      setup(q) {
        const r = random(31), spots = [[-62, -52, 40], [34, -62, 34], [-8, 8, 43], [68, -8, 34], [-72, 4, 25], [22, 52, 26], [-34, 48, 21], [80, -62, 21], [-22, -74, 20]];
        const holes = spots.map(([x, y, R], i) => ({ R, at: 5.9 + i * 0.13, m: mk(q(".holes"), "ellipse", { cx: x, cy: y, transform: `rotate(${i * 40} ${x} ${y})` }), rim: mk(q(".rims"), "ellipse", { cx: x, cy: y, transform: `rotate(${i * 40} ${x} ${y})` }) }));
        const pore = range(46).map(() => { const x = (r() - 0.5) * 172, y = -78 + r() * 130; return { ok: y < 78 - Math.abs(x) * 0.95 && y > -86 + Math.max(0, 26 - Math.abs(x)), at: 2.6 + r() * 1.6, e: mk(q(".pore"), "circle", { cx: f1(x), cy: f1(y), r: f1(1.4 + r() * 1.5) }) }; });
        return { holes, pore, bub: range(16).map(i => ({ p: r(), x: 726 - (i % 2 ? r() * 14 : -24 - r() * 10), R: 2.4 + r() * 3.4, e: mk(q(".bub"), "circle") })), ion: range(16).map(() => ({ p: r(), y: r(), e: mk(q(".ion"), "circle", { r: 3.6 }) })), all: q(".all"), cell: q(".cell"), heat: q.all(".heat"), shr: q(".shr"), col: q(".col"), iri: q("linearGradient[id$=iri]"), shell: q(".shell"), lo: q(".lo"), lh: q(".lh"), lr: q(".lr") };
      },
      draw(s, t) {
        show(s.all, Math.min(ramp(t, 0, 0.5), 1 - ramp(t, 9.6, 10.15)));
        const cell = 1 - step(t, 4.5, 5), on = step(t, 0.7, 1.1) * (1 - step(t, 4.2, 4.6)); show(s.cell, cell); show(s.lo, 1 - cell);
        for (const b of s.bub) { const k = (t * 0.55 + b.p) % 1; set(b.e, { cx: f1(b.x + 3 * Math.sin(k * 9 + b.p * 6)), cy: f1(mix(350, 146, k)), r: f1(b.R * (0.5 + k * 0.6)) }); show(b.e, on * Math.min(1, k * 6, (1 - k) * 8)); }
        for (const i of s.ion) { const k = (t * 0.4 + i.p) % 1, y = 200 + i.y * 130; set(i.e, { cx: f1(mix(724, 640 - Math.abs(i.y - 0.3) * 50, k)), cy: f1(mix(y, 262 + (y - 262) * 0.7, k)) }); show(i.e, on * Math.min(1, k * 6, (1 - k) * 6)); }
        const ox = step(t, 1.1, 2.6), color = step(t, 2.7, 4.3), heat = step(t, 5, 5.6);
        set(s.shell, { "stroke-width": f1(1.4 + 3.4 * ox + 1.6 * color) }); show(s.col, 0.92 * color);
        s.iri.setAttribute("gradientTransform", `translate(${f1(26 * Math.sin(t * 0.9))} ${f1(14 * Math.cos(t * 0.9))})`);
        for (const p of s.pore) show(p.e, p.ok ? 0.42 * step(t, p.at, p.at + 0.4) : 0);
        s.heat.forEach(e => show(e, heat)); show(s.lh, heat); show(s.lr, step(t, 7.2, 7.7));
        s.shr.setAttribute("stroke-width", f1(9 * step(t, 5.9, 7.6)));
        for (const h of s.holes) { const k = step(t, h.at, h.at + 1.5), R = h.R * 0.8 * k; for (const e of [h.m, h.rim]) set(e, { rx: f1(R * 1.12), ry: f1(R * 0.86) }); show(h.rim, k > 0.01 ? 1 : 0); }
      }
    };
  })();

  /* 8. Chen et al., Advanced Intelligent Systems 2023: melt, realign NdFeB, solidify, then actuate */
  scenes["magnetic-reprogramming"] = (() => {
    const H = 6, blob = "M-8 -122C52 -132 112 -92 120 -30C128 34 92 104 26 120C-40 134 -112 96 -122 28C-130 -34 -92 -110 -8 -122Z";
    const seeds = [[-62, -66], [-14, -80], [38, -70], [80, -34], [-88, -18], [-38, -28], [12, -30], [54, 4], [-64, 28], [-14, 20], [30, 48], [80, 48], [-38, 72], [8, 88]];
    return {
      T: 2 * H, still: 4.4,
      alt: "Animation: heating melts the alloy shell so magnetic particles turn to a new field direction; cooling locks them, and the soft strip then bends the opposite way beside the same magnet",
      captions: [
        [0, "NdFeB microparticles sit in a shell of low-melting InSnBi alloy inside an elastomer. Above 62 °C the alloy melts and frees them to rotate."],
        [1.2, "A magnetic field turns the particles, and cooling solidifies the alloy and locks the new magnetization."],
        [3.3, "Beside a magnet, the programmed strip bends according to its magnetization."],
        [H, "Heating again under the opposite field reverses the particles."],
        [H + 3.3, "Beside the same magnet, the strip now bends the other way. Its magnetic flux density was stable over 50 reprogramming cycles."]
      ],
      body: id => `<radialGradient id="${id}sol" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#d5dae0"/><stop offset="1" stop-color="#939daa"/></radialGradient><radialGradient id="${id}mol" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#fbd3bd"/><stop offset="1" stop-color="#ec8f6c"/></radialGradient>
 <g class="field" fill="none" stroke="#6b4fa0" stroke-width="3" stroke-dasharray="12 9" stroke-linecap="round">${[-150, -78, 0, 78, 150].map(d => `<path d="M${230 + d * 1.12} 58Q${230 + d * 0.82} 252 ${230 + d * 1.12} 446"/>`).join("")}</g><g class="heads" fill="none" stroke="#6b4fa0" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">${[-150, -78, 0, 78, 150].map(d => `<path d="M-8 10L0 0L8 10" data-x="${230 + d * 1.12}"/>`).join("")}</g>
 <circle class="heat" cx="230" cy="252" r="190" fill="url(#${id}heat)"/>
 <g transform="translate(230 252)"><path d="${blob}" fill="url(#${id}sol)" stroke="#7f8a97" stroke-width="1.8"/><path class="mol" d="${blob}" fill="url(#${id}mol)" stroke="#d9704a" stroke-width="1.8"/><g class="parts"></g></g>
 <path d="M340 180L548 176M344 300L560 200" stroke="#9aa3ad" stroke-width="1.4" stroke-dasharray="4 4"/>
 <path class="strip" fill="none" stroke="#3d454f" stroke-width="17" stroke-linecap="round"/><g class="dots"></g><rect x="528" y="58" width="72" height="26" rx="5" fill="#b9dcd6" stroke="#8fbdb5"/>
 <g class="mag"><rect x="0" y="-30" width="104" height="60" rx="8" fill="url(#${id}metal)" stroke="#8b96a3"/><path d="M12 -30H34V30H12Z" fill="#3f86d8"/><path d="M70 -30H92V30H70Z" fill="${RED}"/><g fill="#fff" font-family="system-ui,sans-serif" font-size="18" font-weight="700" text-anchor="middle"><text x="23" y="6">S</text><text x="81" y="6">N</text></g></g>
 ${label(612, 76, "Composite strip")}${label(424, 458, "NdFeB particles in InSnBi alloy")}<g class="lh">${key(424, 432, "&gt; 62 °C, liquid", HOT)}</g><g class="ls">${key(424, 432, "solid, locked", MUTE)}</g>`,
      setup(q) {
        const r = random(77), parts = seeds.map(([x, y]) => {
          const e = mk(q(".parts"), "g"); mk(e, "path", { d: "M-9 0L0 -23L9 0Z", fill: "#d9483b", stroke: "#8f2c23", "stroke-width": 0.8 }); mk(e, "path", { d: "M-9 0L0 23L9 0Z", fill: "#2f63b5", stroke: "#1f437c", "stroke-width": 0.8 }); mk(e, "path", { d: "M0 -23L-9 0L0 23Z", fill: "#fff", opacity: 0.22 });
          return { x, y, lag: r() * 0.45, off: (r() - 0.5) * 16, dir: r() > 0.5 ? 1 : -1, e };
        });
        const dots = range(4).map(() => { const e = mk(q(".dots"), "g"); mk(e, "path", { d: "M-5 0L0 -13L5 0Z", fill: "#ef7466" }); mk(e, "path", { d: "M-5 0L0 13L5 0Z", fill: "#6fa3ea" }); return e; });
        return { parts, dots, field: q(".field"), heads: [...q(".heads").children], headg: q(".heads"), heat: q(".heat"), mol: q(".mol"), strip: q(".strip"), mag: q(".mag"), lh: q(".lh"), ls: q(".ls") };
      },
      draw(s, t) {
        const second = t >= H, u = t % H, melt = step(u, 0.4, 1.1) * (1 - step(u, 2.5, 3.1)), field = step(u, 0.9, 1.3) * (1 - step(u, 2.9, 3.3)), up = second ? -1 : 1;
        show(s.mol, melt); show(s.heat, melt); show(s.lh, melt); show(s.ls, step(u, 3, 3.4) * (1 - step(u, 5.6, 6)));
        show(s.field, field * 0.8); show(s.headg, field); s.field.setAttribute("stroke-dashoffset", f1(up * t * 46));
        s.heads.forEach(e => e.setAttribute("transform", `translate(${e.dataset.x} ${up > 0 ? 54 : 450}) rotate(${up > 0 ? 0 : 180})`));
        const turn = lag => step(u, 1.2 + lag, 2 + lag);
        for (const p of s.parts) { const k = turn(p.lag), wob = melt * 3 * Math.sin(t * 5 + p.lag * 20); p.e.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${f1((second ? 0 : 180) + 180 * k * p.dir + p.off + wob)})`); }
        const act = step(u, 3.4, 4.2) * (1 - step(u, 5.2, 5.9)), curl = (second ? 0.8 : -1) * act * (58 + 2 * Math.sin(u * 6)), pts = [], at = [];
        let x = 564, y = 82;
        for (let i = 0; i <= 40; i++) { const w = (90 - curl * (i / 40)) * Math.PI / 180; pts.push([x, y]); at.push(w); x += Math.cos(w) * 6.2; y += Math.sin(w) * 6.2; }
        s.strip.setAttribute("d", line(pts));
        s.dots.forEach((e, i) => { const j = 8 + i * 9; e.setAttribute("transform", `translate(${f1(pts[j][0])} ${f1(pts[j][1])}) rotate(${f1(at[j] * 57.3 - 90 + (second ? 0 : 180) + 180 * turn(0.2))})`); });
        const near = step(u, 3, 3.6) * (1 - step(u, 5.3, 5.9)); s.mag.setAttribute("transform", `translate(${f1(mix(700, 688, near))} 322)`); show(s.mag, near);
      }
    };
  })();

  let count = 0;
  function build(host, name, big) {
    const scene = scenes[name], id = "mx" + count++;
    host.innerHTML = `<svg class="mi-svg" viewBox="30 36 765 432" role="img" text-rendering="geometricPrecision" aria-label="${scene.alt}">${defs(id)}${scene.body(id)}</svg>`;
    const q = selector => host.querySelector(selector);
    q.all = selector => host.querySelectorAll(selector);
    return { scene, big, host, state: scene.setup(q), caption: -1, onCaption: null };
  }

  const captionAt = (scene, t) => { let k = 0; scene.captions.forEach(([at], i) => { if (t >= at) k = i; }); return k; };
  function draw(v, t) {
    v.scene.draw(v.state, t);
    if (!v.onCaption) return;
    const k = captionAt(v.scene, t);
    if (k !== v.caption) { v.caption = k; v.onCaption(v.scene.captions[k][1]); }
  }

  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const views = new Set();
  let running = false;
  // A still frame shows the key moment; `hold` completes a trace that would otherwise be cut short.
  const still = v => v.scene.draw(v.state, v.scene.still, v.scene.hold);
  const frame = now => {
    if (reduce.matches || !views.size) { running = false; return; }
    for (const v of views) {
      if (!v.host.isConnected && !v.big) { views.delete(v); seen?.unobserve(v.host); continue; }
      if (v.visible) draw(v, Math.max(0, (now - v.start) / 1000) % v.scene.T);
    }
    requestAnimationFrame(frame);
  };
  const run = () => {
    if (reduce.matches) { views.forEach(still); return; }
    if (!running) { running = true; requestAnimationFrame(frame); }
  };
  reduce.addEventListener?.("change", run);
  const seen = "IntersectionObserver" in window
    ? new IntersectionObserver(entries => { for (const e of entries) if (e.target.__mechanism) e.target.__mechanism.visible = e.isIntersecting; })
    : null;

  function mount(name, host, options = {}) {
    const v = build(host, name, Boolean(options.big));
    v.start = performance.now();
    v.visible = !seen;
    host.__mechanism = v;
    seen?.observe(host);
    v.onCaption = options.onCaption || null;
    still(v);
    views.add(v);
    run();
    return {
      restart() { v.start = performance.now(); v.caption = -1; if (reduce.matches) { still(v); v.onCaption?.(v.scene.captions.map(c => c[1]).join(" ")); } },
      stop() { views.delete(v); seen?.unobserve(host); },
      seek(t) { views.delete(v); draw(v, t); }
    };
  }

  window.MechanismAnimations = Object.fromEntries(Object.keys(scenes).map(name => [name, {
    mount: (host, options) => mount(name, host, options), captions: scenes[name].captions.map(c => c[1]), duration: scenes[name].T
  }]));
})();

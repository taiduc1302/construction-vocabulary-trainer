// Construction English Academy — Duct Bank reference figures
// Parametric SVG generator. Every figure is drawn from ONE model (duct-bank.model.json),
// so geometry can be checked and regenerated. No hand-nudged coordinates.
//
//   node tools/build-figures.mjs
//
// Output: 05-duct-bank/svg/*.svg, 05-duct-bank/figures.js (inline strings for file:// use),
//         05-duct-bank/geometry-report.json (derived dimensions, for verification)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'figures', 'duct-bank');
const model = JSON.parse(readFileSync(join(OUT, 'duct-bank.model.json'), 'utf8'));
const parts = JSON.parse(readFileSync(join(OUT, 'parts.json'), 'utf8'));
mkdirSync(join(OUT, 'svg'), { recursive: true });

// ---------- derived geometry (mm) ----------
const m = model.example;
const S = m.ductOD + m.clearBetweenDucts;                         // centre-to-centre
const W = 2 * m.concreteCover + m.cols * m.ductOD + (m.cols - 1) * m.clearBetweenDucts;
const H = 2 * m.concreteCover + m.rows * m.ductOD + (m.rows - 1) * m.clearBetweenDucts;
const TW = W + 2 * m.sideClearance;                               // trench width (formed bank)
const R = m.ductOD / 2, RI = m.ductID / 2;
const dBankTop = m.coverToTopOfBank, dBankBot = dBankTop + H, dTrenchBot = dBankBot + m.bedding;
const dTape = dBankTop - m.tapeAboveBank;
const dPavBot = m.pavement, dBaseBot = m.pavement + m.granularBase;
const ductX = i => (i - (m.cols - 1) / 2) * S;                    // from bank centreline
const ductD = j => dBankTop + m.concreteCover + R + j * S;        // depth of centre, j=0 top tier
const areaBank = W * H, areaDucts = m.cols * m.rows * Math.PI * R * R;
const report = {
  note: 'Derived from duct-bank.model.json. Example configuration for illustration only - not a standard.',
  config: `${m.cols} wide x ${m.rows} high`, centreToCentre_mm: S, bankWidth_mm: W, bankHeight_mm: H, trenchWidth_mm: TW,
  depthTopOfBank_mm: dBankTop, depthBottomOfBank_mm: dBankBot, depthTrenchBottom_mm: dTrenchBot,
  bankArea_m2: +(areaBank / 1e6).toFixed(4), ductDisplacementArea_m2: +(areaDucts / 1e6).toFixed(4),
  netConcrete_m3_per_m: +((areaBank - areaDucts) / 1e6).toFixed(4),
  trenchExcavation_m3_per_m: +((TW * dTrenchBot) / 1e6).toFixed(4),
};
writeFileSync(join(OUT, 'geometry-report.json'), JSON.stringify(report, null, 2));

// ---------- helpers ----------
const f = n => (Math.round(n * 10) / 10).toString();
const P = pts => pts.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('') + 'Z';
const PL = pts => pts.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('');
const circ = (cx, cy, r, n = 56, a0 = 0, a1 = 2 * Math.PI) =>
  Array.from({ length: n + (a1 - a0 < 6.28 ? 1 : 0) }, (_, i) => [cx + r * Math.cos(a0 + (a1 - a0) * i / n), cy + r * Math.sin(a0 + (a1 - a0) * i / n)]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const part = id => parts.parts.find(p => p.id === id);
const num = id => part(id).n;

// ---------- shared style + material hatches ----------
const THEME = `
.cea-fig{--paper:#fbfaf7;--ink:#17202b;--ink2:#4a5563;--hair:#8b95a1;--hatch:#17202b;
--m-native:#cdbb9c;--m-backfill:#e6dabf;--m-bedding:#f1e6b9;--m-concrete:#cfd3d6;--m-base:#b3ad9d;--m-pave:#3b4047;
--m-duct:#1f6f78;--m-ductin:#f6f7f7;--m-spacer:#e2702a;--m-spacer2:#f0a35c;--m-coupling:#0f4a52;--m-tape:#d7263d;--m-tape2:#ffd23f;
--m-string:#b5179e;--m-tie:#56606c;--m-wall:#9aa1a8;--accent:#e2702a;--dim:#17202b;
font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif;color:var(--ink)}
.cea-fig.theme-dark{--paper:#0f161c;--ink:#e9eef2;--ink2:#a7b3bf;--hair:#64717e;--hatch:#dfe6ec;
--m-native:#4a4234;--m-backfill:#5e5646;--m-bedding:#6e6744;--m-concrete:#67707a;--m-base:#57534a;--m-pave:#1d2228;
--m-duct:#4fc3cf;--m-ductin:#0b1116;--m-spacer:#ff8a3d;--m-spacer2:#c9631f;--m-coupling:#8fe3ec;--m-tape:#ff5468;--m-tape2:#ffd23f;
--m-string:#f06fe0;--m-tie:#aab4be;--m-wall:#8a939c;--accent:#ff8a3d;--dim:#e9eef2}
.cea-fig .bg{fill:var(--paper)}
.cea-fig .ol{fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linejoin:round}
.cea-fig .ol-thin{fill:none;stroke:var(--ink);stroke-width:.9;stroke-linejoin:round}
.cea-fig .ol-heavy{fill:none;stroke:var(--ink);stroke-width:2.6;stroke-linejoin:round}
.cea-fig .hid{fill:none;stroke:var(--ink);stroke-width:1.1;stroke-dasharray:6 4}
.cea-fig .lbl{font-size:19px;font-weight:500;fill:var(--ink);letter-spacing:.01em}
.cea-fig .lbl-sub{font-size:14px;fill:var(--ink2)}
.cea-fig .halo{paint-order:stroke;stroke:var(--paper);stroke-width:5px;stroke-linejoin:round}
.cea-fig .cap{font-size:15px;font-weight:600;fill:var(--ink2);letter-spacing:.12em;text-transform:uppercase}
.cea-fig .ttl{font-size:22px;font-weight:600;fill:var(--ink);letter-spacing:.02em}
.cea-fig .dimt{font-family:"IBM Plex Mono","Cascadia Mono",Consolas,monospace;font-size:17px;font-weight:500;fill:var(--dim)}
.cea-fig .dim{fill:none;stroke:var(--dim);stroke-width:1}
.cea-fig .lead{fill:none;stroke:var(--ink);stroke-width:1}
.cea-fig .dot{fill:var(--ink)}
.cea-fig .bal circle{fill:var(--paper);stroke:var(--ink);stroke-width:1.5}
.cea-fig .bal text{font-family:"IBM Plex Mono","Cascadia Mono",Consolas,monospace;font-size:16px;font-weight:600;fill:var(--ink);text-anchor:middle;dominant-baseline:central}
.cea-fig .shade-x{fill:#000;opacity:.14;pointer-events:none}
.cea-fig .shade-t{fill:#fff;opacity:.16;pointer-events:none}
.cea-fig.theme-dark .shade-x{opacity:.3}.cea-fig.theme-dark .shade-t{opacity:.07}
.cea-fig [data-part]{transition:opacity .18s ease}
.cea-fig .callout{cursor:pointer}
`;
const MATS = ['native', 'backfill', 'bedding', 'concrete', 'base', 'pave', 'wall'];
function patterns(pre, isoKinds = false) {
  const r = rng(7);
  const dots = (n, t, rr, op = .55) => Array.from({ length: n }, () => `<circle cx="${f(r() * t)}" cy="${f(r() * t)}" r="${rr}" fill="var(--hatch)" opacity="${op}"/>`).join('');
  const tri = (n, t) => Array.from({ length: n }, () => { const x = 4 + r() * (t - 8), y = 4 + r() * (t - 8), a = r() * 6.28, q = 3.2; const p = [0, 1, 2].map(i => [x + q * Math.cos(a + i * 2.094), y + q * Math.sin(a + i * 2.094)]); return `<path d="${P(p)}" fill="none" stroke="var(--hatch)" stroke-width=".8" opacity=".65"/>`; }).join('');
  const earth = (t) => { let o = ''; const g = (x, y, a) => { for (let i = 0; i < 3; i++) { const dx = Math.cos(a) * 9, dy = Math.sin(a) * 9, ox = -Math.sin(a) * i * 4, oy = Math.cos(a) * i * 4; o += `<path d="M${f(x + ox)} ${f(y + oy)}l${f(dx)} ${f(dy)}" stroke="var(--hatch)" stroke-width=".9" opacity=".3"/>`; } }; g(8, 14, .785); g(46, 44, -.785 + Math.PI); g(52, 10, 2.356); return o; };
  const pebbles = (n, t) => Array.from({ length: n }, () => `<ellipse cx="${f(3 + r() * (t - 6))}" cy="${f(3 + r() * (t - 6))}" rx="${f(2 + r() * 2.2)}" ry="${f(1.6 + r() * 1.6)}" transform="rotate(${f(r() * 180)})" fill="none" stroke="var(--hatch)" stroke-width=".8" opacity=".6"/>`).join('');
  const def = {
    native: [72, earth(72)], backfill: [40, dots(9, 40, .9, .5) + `<path d="M8 30l5 -2M28 12l5 2" stroke="var(--hatch)" stroke-width=".8" opacity=".45"/>`],
    bedding: [18, dots(9, 18, .7, .5)], concrete: [64, dots(26, 64, .85, .5) + tri(6, 64)],
    base: [44, pebbles(13, 44)], pave: [30, dots(5, 30, .8, .0)], wall: [14, `<path d="M-2 16L16 -2M5 16L16 5M-2 9L9 -2" stroke="var(--hatch)" stroke-width=".9" opacity=".55"/>`],
  };
  const c = Math.cos(Math.PI / 6), s = .5;
  let o = '';
  for (const k of MATS) {
    const [t, marks] = def[k];
    o += `<pattern id="${pre}-${k}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="var(--m-${k})"/>${marks}</pattern>`;
    if (isoKinds) {
      o += `<pattern id="${pre}-${k}-y" href="#${pre}-${k}" patternTransform="matrix(${f(c)} ${s} 0 1 0 0)"/>`;
      o += `<pattern id="${pre}-${k}-x" href="#${pre}-${k}" patternTransform="matrix(${f(-c)} ${s} 0 1 0 0)"/>`;
      o += `<pattern id="${pre}-${k}-t" href="#${pre}-${k}" patternTransform="matrix(${f(c)} ${s} ${f(-c)} ${s} 0 0)"/>`;
    }
  }
  o += `<marker id="${pre}-tick" viewBox="-6 -6 12 12" markerWidth="12" markerHeight="12" orient="auto"><path d="M-4 4L4 -4" stroke="var(--dim)" stroke-width="1.6"/></marker>`;
  o += `<marker id="${pre}-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="var(--ink)"/></marker>`;
  return o;
}
const svgOpen = (pre, w, h, title, desc, theme, iso) =>
  `<svg xmlns="http://www.w3.org/2000/svg" class="cea-fig${theme === 'dark' ? ' theme-dark' : ''}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="${pre}-t ${pre}-d" data-fig="${pre}"><title id="${pre}-t">${esc(title)}</title><desc id="${pre}-d">${esc(desc)}</desc><style>${THEME.replace(/\n/g, '')}</style><defs>${patterns(pre, iso)}</defs><rect class="bg" width="${w}" height="${h}"/>`;

// callout: balloon + leader + label. side 'L' or 'R'. anchors in screen px.
function callouts(items, { xL, xR, y0, y1, labels = true }) {
  let o = '';
  for (const side of ['L', 'R']) {
    const list = items.filter(i => i.side === side).sort((a, b) => a.at[1] - b.at[1]);
    const n = list.length; if (!n) continue;
    const step = n > 1 ? (y1 - y0) / (n - 1) : 0;
    list.forEach((it, i) => {
      const y = it.y ?? (n > 1 ? y0 + i * step : (y0 + y1) / 2), bx = side === 'L' ? xL : xR, dir = side === 'L' ? -1 : 1;
      const p = part(it.part), elbow = bx - dir * 34;
      o += `<g class="callout" data-part="${p.id}" data-callout="${p.n}" tabindex="0" role="button" aria-label="${p.n}. ${esc(p.en)}">`;
      o += `<path class="lead" d="M${f(it.at[0])} ${f(it.at[1])}L${f(elbow)} ${f(y)}L${f(bx - dir * 17)} ${f(y)}"/><circle class="dot" cx="${f(it.at[0])}" cy="${f(it.at[1])}" r="3.2"/>`;
      o += `<g class="bal"><circle cx="${f(bx)}" cy="${f(y)}" r="16"/><text x="${f(bx)}" y="${f(y)}">${p.n}</text></g>`;
      if (labels) o += `<g class="name"><text class="lbl" x="${f(bx + dir * 26)}" y="${f(y + 1)}" text-anchor="${side === 'L' ? 'end' : 'start'}" dominant-baseline="central" data-i18n="${p.id}">${esc(p.en)}</text></g>`;
      o += `</g>`;
    });
  }
  return o;
}
function dimH(pre, x0, x1, y, label, { ext = 14, above = true } = {}) {
  return `<g class="dimg"><path class="dim" d="M${f(x0)} ${f(y - ext)}V${f(y + ext)}M${f(x1)} ${f(y - ext)}V${f(y + ext)}"/><path class="dim" d="M${f(x0)} ${f(y)}H${f(x1)}" marker-start="url(#${pre}-tick)" marker-end="url(#${pre}-tick)"/><text class="dimt" x="${f((x0 + x1) / 2)}" y="${f(y + (above ? -8 : 20))}" text-anchor="middle">${label}</text></g>`;
}
function dimV(pre, x, y0, y1, label, { ext = 14, left = true } = {}) {
  const tx = x + (left ? -9 : 9), ty = (y0 + y1) / 2;
  if (label.length <= 2) return `<g class="dimg"><path class="dim" d="M${f(x - ext)} ${f(y0)}H${f(x + ext)}M${f(x - ext)} ${f(y1)}H${f(x + ext)}"/><path class="dim" d="M${f(x)} ${f(y0)}V${f(y1)}" marker-start="url(#${pre}-tick)" marker-end="url(#${pre}-tick)"/><text class="dimt halo" x="${f(x + (left ? -12 : 12))}" y="${f(ty + 6)}" text-anchor="${left ? 'end' : 'start'}">${label}</text></g>`;
  return `<g class="dimg"><path class="dim" d="M${f(x - ext)} ${f(y0)}H${f(x + ext)}M${f(x - ext)} ${f(y1)}H${f(x + ext)}"/><path class="dim" d="M${f(x)} ${f(y0)}V${f(y1)}" marker-start="url(#${pre}-tick)" marker-end="url(#${pre}-tick)"/><text class="dimt" x="${f(tx)}" y="${f(ty)}" text-anchor="middle" transform="rotate(-90 ${f(tx)} ${f(ty)})">${label}</text></g>`;
}

// ---------- spacer outlines in section coords (x from CL, d depth) ----------
const WS = (m.cols - 1) * S + m.ductOD + 2 * m.spacerWeb;
function baseSpacerPoly() {
  const dc = ductD(m.rows - 1), pts = [[-WS / 2, dc]];
  for (let i = 0; i < m.cols; i++) pts.push(...circ(ductX(i), dc, R, 20, Math.PI, 0));
  pts.push([WS / 2, dc], [WS / 2, dBankBot]);
  for (let i = m.cols - 1; i > 0; i--) { const xm = (ductX(i) + ductX(i - 1)) / 2, hw = (S - 70) / 2; pts.push([xm + hw, dBankBot], [xm + hw, dBankBot - 34], [xm - hw, dBankBot - 34], [xm - hw, dBankBot]); }
  pts.push([-WS / 2, dBankBot]);
  return pts;
}
function interSpacerPoly(j /* upper tier index */) {
  const du = ductD(j), dl = ductD(j + 1), pts = [[-WS / 2, du]];
  for (let i = 0; i < m.cols; i++) pts.push(...circ(ductX(i), du, R, 20, Math.PI, 0));
  pts.push([WS / 2, du], [WS / 2, dl]);
  for (let i = m.cols - 1; i >= 0; i--) pts.push(...circ(ductX(i), dl, R, 20, 0, -Math.PI));
  pts.push([-WS / 2, dl]);
  return pts;
}

// =====================================================================
// FIG 1 — transverse cross-section (also used, staged, for the sequence)
// =====================================================================
function crossSection({ pre = 'cs', theme = 'light', stage = 9, mini = false, labels = true } = {}) {
  const k = mini ? 0.30 : 0.56, halfShown = TW / 2 + (mini ? 240 : 330), below = mini ? 130 : 150;
  const VW = mini ? 520 : 1500, VH = mini ? 560 : 1250;
  const cx = mini ? VW / 2 : 545, top = mini ? 52 : 124;
  const X = x => cx + k * x, Y = d => top + k * d;
  const R2 = (x0, d0, x1, d1) => P(rect(X(x0), Y(d0), X(x1), Y(d1)));
  const dBot = dTrenchBot + below, xl = -halfShown, xr = halfShown, tl = -TW / 2, tr = TW / 2;
  const st = { excav: stage >= 1, bed: stage >= 2, tier1: stage >= 3, tier2: stage >= 4, pour: stage >= 5, cured: stage >= 6, backfill: stage >= 7, surface: stage >= 8 };
  let o = svgOpen(pre, VW, VH, mini ? `Duct bank construction, stage ${stage}` : 'Duct bank — transverse cross-section',
    mini ? 'Staged cross-section of a concrete-encased duct bank trench.' : `Example ${m.cols} wide by ${m.rows} high concrete-encased duct bank in a trench: surface restoration, granular base, compacted backfill, warning tape, concrete encasement, ducts held by base and intermediate spacers, bedding, native soil. Illustrative, not a standard.`, theme, false);
  // native soil with existing pavement structure
  o += `<g data-part="native"><path d="${R2(xl, 0, xr, dBot)}" fill="url(#${pre}-native)"/></g>`;
  o += `<g class="existing" opacity=".7"><path d="${R2(xl, dPavBot, xr, dBaseBot)}" fill="url(#${pre}-base)"/><path d="${R2(xl, 0, xr, dPavBot)}" fill="var(--m-pave)"/></g>`;
  // trench void
  if (st.excav) o += `<path d="${R2(tl, 0, tr, dTrenchBot)}" fill="var(--paper)"/>`;
  if (st.bed) o += `<g data-part="bedding"><path d="${R2(tl, dBankBot, tr, dTrenchBot)}" fill="url(#${pre}-bedding)"/><path class="ol-thin" d="M${f(X(tl))} ${f(Y(dBankBot))}H${f(X(tr))}"/></g>`;
  if (st.backfill) {
    o += `<g data-part="backfill"><path d="${R2(tl, dBaseBot, tr, dBankBot)}" fill="url(#${pre}-backfill)"/>`;
    for (const d of [dBankTop - 10, dTape + 0, (dTape + dBaseBot) / 2]) o += `<path class="hid" opacity=".45" d="M${f(X(tl))} ${f(Y(d))}H${f(X(tr))}"/>`;
    o += `</g>`;
  }
  // concrete
  const pourTo = st.cured ? dBankTop : dBankBot - 0.55 * H;
  if (st.pour) o += `<g data-part="concrete"><path d="${R2(-W / 2, pourTo, W / 2, dBankBot)}" fill="url(#${pre}-concrete)"/><path class="${st.cured ? 'ol-heavy' : 'ol'}" d="${st.cured ? R2(-W / 2, dBankTop, W / 2, dBankBot) : PL([[X(-W / 2), Y(pourTo)], [X(-W / 2), Y(dBankBot)], [X(W / 2), Y(dBankBot)], [X(W / 2), Y(pourTo)]])}"/></g>`;
  if (st.tier1 && !st.cured) o += `<g class="forms"><path d="${R2(-W / 2 - 22, dBankTop - 20, -W / 2, dBankBot)}${R2(W / 2, dBankTop - 20, W / 2 + 22, dBankBot)}" fill="var(--m-tie)" opacity=".55"/></g>`;
  // spacers
  const sp = (poly, id, fill) => `<g data-part="${id}"><path d="${P(poly.map(p => [X(p[0]), Y(p[1])]))}" fill="var(--m-${fill})" fill-opacity="${st.pour ? .42 : 1}" stroke="var(--ink)" stroke-width="1.1" stroke-linejoin="round"${st.pour ? ' stroke-dasharray="5 3"' : ''}/></g>`;
  if (st.tier1) o += sp(baseSpacerPoly(), 'base-spacer', 'spacer');
  if (st.tier2) for (let j = m.rows - 2; j >= 0; j--) o += sp(interSpacerPoly(j), 'intermediate-spacer', 'spacer2');
  // ducts
  for (let j = m.rows - 1; j >= 0; j--) {
    if (j === m.rows - 1 ? !st.tier1 : !st.tier2) continue;
    for (let i = 0; i < m.cols; i++) {
      const x = X(ductX(i)), y = Y(ductD(j));
      o += `<g data-part="duct"><circle cx="${f(x)}" cy="${f(y)}" r="${f(k * R)}" fill="var(--m-duct)" stroke="var(--ink)" stroke-width="1.3"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(k * RI)}" fill="var(--m-ductin)" stroke="var(--ink)" stroke-width=".9"/></g>`;
      if (st.surface && !mini) o += `<g data-part="pull-string"><circle cx="${f(x - k * RI * .35)}" cy="${f(y + k * RI * .72)}" r="3.4" fill="var(--m-string)"/></g>`;
    }
  }
  // tie-down (anti-flotation), shown from tier-2 placement onward
  if (st.tier2) {
    const yt = Y(ductD(0) - R) - 2.5, xa = X(-WS / 2 - 12), xb = X(WS / 2 + 12), yb = Y(dBankBot) + k * 45;
    o += `<g data-part="tie-down"><path d="M${f(xa)} ${f(yb)}V${f(yt + 8)}Q${f(xa)} ${f(yt)} ${f(xa + 8)} ${f(yt)}H${f(xb - 8)}Q${f(xb)} ${f(yt)} ${f(xb)} ${f(yt + 8)}V${f(yb)}" fill="none" stroke="var(--m-tie)" stroke-width="${mini ? 1.6 : 2.2}"${st.pour ? ' stroke-dasharray="7 3"' : ''}/><path d="M${f(xa - 7)} ${f(yb)}h14M${f(xb - 7)} ${f(yb)}h14" stroke="var(--m-tie)" stroke-width="3"/></g>`;
  }
  if (st.backfill) o += `<g data-part="warning-tape"><path d="M${f(X(-W / 2 + 30))} ${f(Y(dTape))}H${f(X(W / 2 - 30))}" stroke="var(--m-tape)" stroke-width="5"/><path d="M${f(X(-W / 2 + 30))} ${f(Y(dTape))}H${f(X(W / 2 - 30))}" stroke="var(--m-tape2)" stroke-width="5" stroke-dasharray="12 12"/></g>`;
  if (st.surface) {
    o += `<g data-part="granular-base"><path d="${R2(tl, dPavBot, tr, dBaseBot)}" fill="url(#${pre}-base)"/><path class="ol-thin" d="M${f(X(tl))} ${f(Y(dBaseBot))}H${f(X(tr))}"/></g>`;
    o += `<g data-part="surface"><path d="${R2(tl, 0, tr, dPavBot)}" fill="var(--m-pave)"/><path d="M${f(X(tl))} ${f(Y(0))}V${f(Y(dPavBot))}M${f(X(tr))} ${f(Y(0))}V${f(Y(dPavBot))}" stroke="var(--paper)" stroke-width="1.6"/></g>`;
  } else if (st.backfill) o += `<path d="${R2(tl, 0, tr, dBaseBot)}" fill="var(--paper)"/>`;
  // trench outline + grade line
  if (st.excav) o += `<g data-part="trench"><path class="ol" d="${PL([[X(tl), Y(st.surface ? dBaseBot : 0)], [X(tl), Y(dTrenchBot)], [X(tr), Y(dTrenchBot)], [X(tr), Y(st.surface ? dBaseBot : 0)]])}"/></g>`;
  o += `<path class="ol-heavy" d="M${f(X(xl))} ${f(Y(0))}H${f(X(tl))}M${f(X(tr))} ${f(Y(0))}H${f(X(xr))}${st.surface ? `M${f(X(tl))} ${f(Y(0))}H${f(X(tr))}` : ''}"/>`;
  if (stage === 5) o += `<path d="M${f(X(40))} ${f(Y(dBankTop - 330))}V${f(Y(pourTo) - 14)}" stroke="var(--ink)" stroke-width="2" marker-end="url(#${pre}-arr)"/>`;
  if (mini) return o + `</svg>`;

  // ---- title block, dimensions, callouts ----
  o += `<text class="cap" x="60" y="52">Fig. 1 · Transverse section</text><text class="ttl" x="60" y="82" data-i18n="fig1.title">Concrete-encased duct bank — ${m.cols} wide × ${m.rows} high example</text>`;
  const dx = X(xl) - 40, dx2 = X(-W / 2) - 30;
  o += `<g class="dims">`;
  o += dimV(pre, dx, Y(0), Y(ductD(0) - R), 'COVER');
  o += `<path class="lead" stroke-dasharray="3 3" d="M${f(dx + 14)} ${f(Y(ductD(0) - R))}H${f(X(ductX(0)))}"/>`;
  o += dimV(pre, dx, Y(dBankBot), Y(dTrenchBot), 'B', { ext: 8 });
  o += `<path class="lead" stroke-dasharray="3 3" d="M${f(dx + 8)} ${f(Y(dBankBot))}H${f(X(tl))}M${f(dx + 8)} ${f(Y(dTrenchBot))}H${f(X(tl))}"/>`;
  o += dimV(pre, X(tl) - 34, Y(dBankTop), Y(dBankBot), 'H', { ext: 8 });
  o += `<path class="lead" stroke-dasharray="3 3" d="M${f(X(tl) - 26)} ${f(Y(dBankTop))}H${f(X(-W / 2))}M${f(X(tl) - 26)} ${f(Y(dBankBot))}H${f(X(-W / 2))}"/>`;
  o += dimV(pre, dx2, Y(dTape), Y(dBankTop), 'T', { ext: 7 });
  o += dimV(pre, dx2, Y(ductD(0)), Y(ductD(1)), 'S', { ext: 7 });
  o += `<path class="lead" stroke-dasharray="3 3" d="M${f(dx2 + 7)} ${f(Y(ductD(0)))}H${f(X(ductX(0)))}M${f(dx2 + 7)} ${f(Y(ductD(1)))}H${f(X(ductX(0)))}"/>`;
  { const yS = Y(dBankTop) - 22; o += dimH(pre, X(ductX(0)), X(ductX(1)), yS, 'S', { ext: 7 }) + `<path class="lead" stroke-dasharray="3 3" d="M${f(X(ductX(0)))} ${f(yS + 7)}V${f(Y(ductD(0)))}M${f(X(ductX(1)))} ${f(yS + 7)}V${f(Y(ductD(0)))}"/>`; }
  o += dimV(pre, X(ductX(m.cols - 1)), Y(dBankTop), Y(ductD(0) - R), 'C', { left: false, ext: 6 });
  o += dimH(pre, X(-W / 2), X(W / 2), Y(dTrenchBot) + 52, 'W', { above: false });
  o += `<path class="lead" stroke-dasharray="3 3" d="M${f(X(-W / 2))} ${f(Y(dBankBot))}V${f(Y(dTrenchBot) + 40)}M${f(X(W / 2))} ${f(Y(dBankBot))}V${f(Y(dTrenchBot) + 40)}"/>`;
  o += dimH(pre, X(tl), X(tr), Y(dTrenchBot) + 104, 'TRENCH WIDTH', { above: false });
  o += `</g>`;
  const A = (x, d) => [X(x), Y(d)];
  const items = [
    { part: 'surface', at: A(tr - 110, dPavBot / 2) }, { part: 'granular-base', at: A(tr - 70, (dPavBot + dBaseBot) / 2) },
    { part: 'backfill', at: A(tr - 80, dBaseBot + 150) }, { part: 'trench', at: A(tr, dTape - 110) }, { part: 'warning-tape', at: A(W / 2 - 60, dTape) },
    { part: 'concrete', at: A(W / 2 - 12, dBankTop + 22) }, { part: 'tie-down', at: A(WS / 2 + 12, ductD(0) - 30) }, { part: 'duct', at: A(ductX(m.cols - 1) + R * .72, ductD(0) + R * .72) },
    { part: 'intermediate-spacer', at: A(WS / 2 - 5, (ductD(0) + ductD(1)) / 2 + 12) }, { part: 'pull-string', at: [X(ductX(m.cols - 1)) - k * RI * .35, Y(ductD(1)) + k * RI * .72] },
    { part: 'base-spacer', at: A(WS / 2 - 6, dBankBot - 18) }, { part: 'bedding', at: A(tr - 60, dBankBot + m.bedding / 2) }, { part: 'native', at: A(xr - 70, dTrenchBot + 60) },
  ].map(i => ({ ...i, side: 'R' }));
  o += callouts(items, { xL: 0, xR: 1112, y0: 196, y1: 1020, labels });
  o += `<g class="scalebar" transform="translate(60 ${VH - 44})"><path class="dim" d="M0 0h${f(k * 500)}M0 -6v12M${f(k * 250)} -4v8M${f(k * 500)} -6v12"/><text class="dimt" x="${f(k * 500 + 12)}" y="5" style="font-size:14px">500 mm</text></g>`;
  o += `<text class="lbl-sub" x="${VW - 60}" y="${VH - 39}" text-anchor="end" data-i18n="fig.disclaimer">Example for learning the vocabulary — not a design. Sizes, spacing, cover and concrete come from the owner's standard and the project drawings.</text>`;
  return o + `</svg>`;
}

// =====================================================================
// FIG 2 — isometric cutaway
// =====================================================================
function axonometric({ pre = 'ax', theme = 'light', labels = true } = {}) {
  const VW = 1740, VH = 1150, k = 0.268, c = Math.cos(Math.PI / 6), s = .5, OX = 1050, OY = 540;
  const iso = (x, y, z) => [OX + k * (c * x - c * y), OY + k * (s * x + s * y - z)];
  // world (mm): X across, Y along run (toward viewer), Z up
  const xL = 300, xR = xL + TW, XT = xR + 250, bxL = xL + m.sideClearance, bxR = bxL + W;
  const zTB = 170, zBed = zTB + m.bedding, zBankT = zBed + H, zTape = zBankT + m.tapeAboveBank, G = zBankT + m.coverToTopOfBank, zPav = G - m.pavement, zBase = zPav - m.granularBase;
  const Yq = 300, Yp = 600, Yg = 900, Yb2 = 1200, Yb1 = 1640, Yc = 2120, Yd = 2940, Yn = 3100;
  const top = (x0, x1, y0, y1, z) => [iso(x0, y0, z), iso(x1, y0, z), iso(x1, y1, z), iso(x0, y1, z)];
  const fy = (x0, x1, z0, z1, y) => [iso(x0, y, z0), iso(x1, y, z0), iso(x1, y, z1), iso(x0, y, z1)];
  const fx = (y0, y1, z0, z1, x) => [iso(x, y0, z0), iso(x, y1, z0), iso(x, y1, z1), iso(x, y0, z1)];
  const face = (pts, mat, kind, cls = 'ol-thin') => `<path d="${P(pts)}" fill="${mat.startsWith('var') ? mat : `url(#${pre}-${mat}-${kind})`}"/>${kind === 'x' ? `<path class="shade-x" d="${P(pts)}"/>` : kind === 't' ? `<path class="shade-t" d="${P(pts)}"/>` : ''}<path class="${cls}" d="${P(pts)}"/>`;
  const g = (id, inner) => `<g data-part="${id}">${inner}</g>`;
  let o = svgOpen(pre, VW, VH, 'Duct bank — cutaway isometric', `Isometric cutaway of the same ${m.cols} wide by ${m.rows} high duct bank. Layers are peeled back toward the viewer: pavement, granular base, backfill, warning tape, concrete encasement, then the bare ducts on spacers in the open trench. Illustrative, not a standard.`, theme, true);
  // 1 bottom native mass
  o += g('native', face(fx(0, Yn, 0, zTB, XT), 'native', 'x') + face(fy(0, XT, 0, zTB, Yn), 'native', 'y') + face(top(xR, XT, Yq, Yn, zTB), 'native', 't'));
  // 2 left native mass (+ existing pavement bands)
  o += g('trench', face(fx(Yq, Yn, zTB, G, xL), 'native', 'x'));
  o += g('native', face(fy(0, xL, zTB, G, Yn), 'native', 'y') + `<g opacity=".6">${face(fy(0, xL, zBase, zPav, Yn), 'base', 'y')}${face(fy(0, xL, zPav, G, Yn), 'var(--m-pave)', 'y')}${face(fx(Yq, Yn, zBase, zPav, xL), 'base', 'x')}${face(fx(Yq, Yn, zPav, G, xL), 'var(--m-pave)', 'x')}</g>` + `<g opacity=".7">${face(top(0, xL, 0, Yn, G), 'var(--m-pave)', 't')}</g>`);
  // 3 right far mass
  o += g('native', face(fy(xR, XT, zTB, G, Yq), 'native', 'y') + face(fx(0, Yq, zTB, G, XT), 'native', 'x') + `<g opacity=".6">${face(fy(xR, XT, zBase, zPav, Yq), 'base', 'y')}${face(fy(xR, XT, zPav, G, Yq), 'var(--m-pave)', 'y')}${face(fx(0, Yq, zBase, zPav, XT), 'base', 'x')}${face(fx(0, Yq, zPav, G, XT), 'var(--m-pave)', 'x')}</g>` + `<g opacity=".7">${face(top(xR, XT, 0, Yq, G), 'var(--m-pave)', 't')}</g>`);
  // 4 bedding
  o += g('bedding', face(top(xL, xR, Yq, Yn, zBed), 'bedding', 't') + face(fy(xL, xR, zTB, zBed, Yn), 'bedding', 'y') + face(fx(Yq, Yn, zTB, zBed, xR), 'bedding', 'x'));
  // 5 lower backfill (to tape level)
  o += g('backfill', face(top(xL, xR, Yq, Yb1, zTape), 'backfill', 't') + face(fy(xL, xR, zBed, zTape, Yb1), 'backfill', 'y') + face(fx(Yq, Yb1, zBed, zTape, xR), 'backfill', 'x'));
  // 6 concrete bank protruding
  o += g('concrete', face(top(bxL, bxR, Yb1, Yc, zBankT), 'concrete', 't', 'ol') + face(fx(Yb1, Yc, zBed, zBankT, bxR), 'concrete', 'x', 'ol') + face(fy(bxL, bxR, zBed, zBankT, Yc), 'concrete', 'y', 'ol'));
  // 7 ducts + spacers, far -> near slices
  const dz = j => zBankT - m.concreteCover - R - j * S, dxw = i => bxL + m.concreteCover + R + i * S;
  const ringY = (x, z, r, y, n = 40) => circ(0, 0, r, n).map(p => iso(x + p[0], y, z + p[1]));
  const cyl = (x, z, r, ya, yb, fill, shadeId) => {
    const q7 = r * Math.SQRT1_2, a = [x + q7, z - q7], b = [x - q7, z + q7];
    const body = [iso(a[0], ya, a[1]), iso(a[0], yb, a[1]), iso(b[0], yb, b[1]), iso(b[0], ya, b[1])];
    return `<path d="${P(ringY(x, z, r, ya))}" fill="${fill}"/><path d="${P(body)}" fill="${fill}"/><path d="${P(body)}" fill="url(#${shadeId})"/><path class="ol-thin" d="${PL([body[0], body[1]])}${PL([body[3], body[2]])}"/>`;
  };
  const SH = `${pre}-cylshade`;
  { const a = iso(0, 0, 0), b0 = iso(R * .7071, 0, R * .7071), b1 = iso(-R * .7071, 0, -R * .7071);
    o += `<defs><linearGradient id="${SH}" gradientUnits="objectBoundingBox" x1="0" y1="0" x2="1" y2="1" gradientTransform="rotate(-8)"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient></defs>`; void a; void b0; void b1; }
  const ySp = Yc + 380, tSp = 46, yTop = ySp + tSp + 70, couplings = [{ i: 0, j: 0, y0: Yc + 130, y1: Yc + 290 }, { i: 2, j: 1, y0: Yc + 520, y1: Yc + 680 }];
  const yEnd = j => (j === 0 ? yTop : Yd);
  const cuts = [...new Set([Yc, ySp, ySp + tSp, yTop, Yd, ...couplings.flatMap(q => [q.y0, q.y1])])].sort((a, b) => a - b);
  const order = []; for (let j = m.rows - 1; j >= 0; j--) for (let i = 0; i < m.cols; i++) order.push([i, j]);
  order.sort((p, q) => (dxw(p[0]) + dz(p[1])) - (dxw(q[0]) + dz(q[1])));
  const spPoly = (poly, y) => poly.map(p => iso(bxL + W / 2 + p[0], y, (zBankT + dBankTop) - p[1]));
  for (let q = 0; q < cuts.length - 1; q++) {
    const ya = cuts[q], yb = cuts[q + 1];
    if (ya === ySp) { // spacer plates: back face then front face
      for (const [poly, id, fill] of [[baseSpacerPoly(), 'base-spacer', 'spacer'], [interSpacerPoly(0), 'intermediate-spacer', 'spacer2']]) {
        o += g(id, `<path d="${P(spPoly(poly, ySp))}" fill="var(--m-${fill})" stroke="var(--ink)" stroke-width="1"/><path class="shade-x" d="${P(spPoly(poly, ySp))}"/>`);
      }
    }
    for (const [i, j] of order) {
      if (ya >= yEnd(j)) continue;
      const cp = couplings.find(u => u.i === i && u.j === j && u.y0 === ya);
      o += cp ? g('coupling', cyl(dxw(i), dz(j), R + 9, ya, yb, 'var(--m-coupling)', SH) + `<path class="ol-thin" d="${P(ringY(dxw(i), dz(j), R + 9, yb))}" fill="var(--m-coupling)"/>`)
        : g('duct', cyl(dxw(i), dz(j), R, ya, yb, 'var(--m-duct)', SH));
    }
    if (yb === ySp + tSp) for (const [poly, id, fill] of [[baseSpacerPoly(), 'base-spacer', 'spacer'], [interSpacerPoly(0), 'intermediate-spacer', 'spacer2']])
      o += g(id, `<path d="${P(spPoly(poly, ySp + tSp))}" fill="var(--m-${fill})" stroke="var(--ink)" stroke-width="1.2" stroke-linejoin="round"/>`);
    if (yb === ySp + tSp) for (const [i, j] of order) o += g('duct', `<path d="${P(ringY(dxw(i), dz(j), R, yb))}" fill="var(--m-duct)" stroke="var(--ink)" stroke-width=".8"/>`);
    for (const [i, j] of order) if (yb === yEnd(j)) o += g('duct', `<path d="${P(ringY(dxw(i), dz(j), R, yb))}" fill="var(--m-duct)" stroke="var(--ink)" stroke-width="1.3"/><path d="${P(ringY(dxw(i), dz(j), RI, yb))}" fill="var(--m-ductin)" stroke="var(--ink)" stroke-width=".9"/>`);
  }
  { const p0 = iso(dxw(1), Yd, dz(1) - RI * .7), p1 = iso(dxw(1) + 40, Yd + 170, zBed + 6), p2 = iso(dxw(1) + 210, Yd + 120, zBed + 4);
    o += g('pull-string', `<path d="M${f(p0[0])} ${f(p0[1])}Q${f(p0[0] - 6)} ${f(p1[1] - 20)} ${f(p1[0])} ${f(p1[1])}T${f(p2[0])} ${f(p2[1])}" fill="none" stroke="var(--m-string)" stroke-width="2.6" stroke-linecap="round"/>`); }
  // 8 warning tape on the lower-backfill tread
  { const xc = (bxL + bxR) / 2, t = top(xc - 75, xc + 75, Yq, Yb1 - 40, zTape + 2);
    o += g('warning-tape', `<path d="${P(t)}" fill="var(--m-tape)"/>` + Array.from({ length: 7 }, (_, n) => { const y0 = Yb2 + 30 + n * 60; return y0 + 30 < Yb1 - 40 ? `<path d="${P(top(xc - 75, xc + 75, y0, y0 + 30, zTape + 2))}" fill="var(--m-tape2)"/>` : ''; }).join('') + `<path class="ol-thin" d="${P(t)}"/>`); }
  // 9-11 upper layers
  o += g('backfill', face(top(xL, xR, Yq, Yb2, zBase), 'backfill', 't') + face(fy(xL, xR, zTape, zBase, Yb2), 'backfill', 'y') + face(fx(Yq, Yb2, zTape, zBase, xR), 'backfill', 'x'));
  o += g('granular-base', face(top(xL, xR, Yq, Yg, zPav), 'base', 't') + face(fy(xL, xR, zBase, zPav, Yg), 'base', 'y') + face(fx(Yq, Yg, zBase, zPav, xR), 'base', 'x'));
  o += g('surface', face(top(xL, xR, 0, Yp, G), 'var(--m-pave)', 't', 'ol') + face(fy(xL, xR, zPav, G, Yp), 'var(--m-pave)', 'y') + face(fx(Yq, Yp, zPav, G, xR), 'var(--m-pave)', 'x'));
  o += `<path class="ol-heavy" d="${PL([iso(0, 0, G), iso(0, Yn, G), iso(xL, Yn, G)])}${PL([iso(xR, 0, G), iso(XT, 0, G), iso(XT, Yq, G), iso(xR, Yq, G)])}"/>`;
  // title + callouts
  o += `<text class="cap" x="60" y="52">Fig. 2 · Cutaway isometric</text><text class="ttl" x="60" y="82" data-i18n="fig2.title">Layers peeled back along the run</text>`;
  const items = [
    { part: 'surface', side: 'L', at: iso((xL + xR) / 2 - 150, 300, G) }, { part: 'granular-base', side: 'L', at: iso(xL + 200, Yg, (zBase + zPav) / 2) },
    { part: 'backfill', side: 'L', at: iso(xL + 160, Yb2, (zTape + zBase) / 2) }, { part: 'warning-tape', side: 'R', at: iso((bxL + bxR) / 2 + 40, Yb2 + 160, zTape) },
    { part: 'concrete', side: 'R', at: iso(bxR, Yb1 + 300, zBankT - 120) }, { part: 'trench', side: 'L', at: iso(xL, Yc + 200, zBankT + 420) },
    { part: 'duct', side: 'L', at: iso(dxw(0) - R * .5, Yd - 90, dz(1) + R * .8) }, { part: 'coupling', side: 'R', at: iso(dxw(2) + R + 6, Yc + 600, dz(1)) },
    { part: 'intermediate-spacer', side: 'L', at: iso(bxL + W / 2 - WS / 2 + 8, ySp + tSp, dz(0) - 20) }, { part: 'base-spacer', side: 'R', at: iso(bxL + W / 2 + WS / 2 - 8, ySp + tSp, zBed + 30) },
    { part: 'pull-string', side: 'R', at: iso(dxw(1) + 150, Yd + 140, zBed + 6) }, { part: 'bedding', side: 'L', at: iso(xL + 110, Yn, zTB + m.bedding / 2) },
    { part: 'native', side: 'R', at: iso(XT, Yn - 500, zTB / 2) },
  ];
  o += callouts(items, { xL: 312, xR: 1432, y0: 190, y1: 980, labels });
  o += `<text class="lbl-sub" x="${VW - 60}" y="${VH - 44}" text-anchor="end" data-i18n="fig.disclaimer">Example for learning the vocabulary — not a design. Sizes, spacing, cover and concrete come from the owner's standard and the project drawings.</text>`;
  return o + `</svg>`;
}

// =====================================================================
// FIG 3 — longitudinal section (profile along the run)
// =====================================================================
function longitudinal({ pre = 'lg', theme = 'light', labels = true } = {}) {
  const VW = 1700, VH = 900, k = 0.3, X0 = 452, top = 196;
  const X = x => X0 + k * x, Y = d => top + k * d;
  const wall = 250, L = 2750, xEnd = wall + L, spI = m.spacerIntervalExample, cham = -400;
  const R2 = (x0, d0, x1, d1) => P(rect(X(x0), Y(d0), X(x1), Y(d1)));
  let o = svgOpen(pre, VW, VH, 'Duct bank — longitudinal section', 'Section along the run of a duct bank entering a manhole wall: two tiers of ducts on spacers at regular intervals, staggered couplings, concrete encasement, warning tape, backfill and surface. Example for learning vocabulary, not a design.', theme, false);
  const dBot = dTrenchBot + 150;
  o += `<g data-part="native"><path d="${R2(wall, 0, xEnd, dBot)}" fill="url(#${pre}-native)"/></g>`;
  o += `<g data-part="backfill"><path d="${R2(wall, dBaseBot, xEnd, dBankTop)}" fill="url(#${pre}-backfill)"/></g>`;
  o += `<g data-part="bedding"><path d="${R2(wall, dBankBot, xEnd, dTrenchBot)}" fill="url(#${pre}-bedding)"/><path class="ol-thin" d="M${f(X(wall))} ${f(Y(dTrenchBot))}H${f(X(xEnd))}"/></g>`;
  o += `<g data-part="granular-base"><path d="${R2(wall, dPavBot, xEnd, dBaseBot)}" fill="url(#${pre}-base)"/><path class="ol-thin" d="M${f(X(wall))} ${f(Y(dBaseBot))}H${f(X(xEnd))}"/></g>`;
  o += `<g data-part="surface"><path d="${R2(cham, 0, xEnd, dPavBot)}" fill="var(--m-pave)"/></g>`;
  o += `<g data-part="concrete"><path d="${R2(wall, dBankTop, xEnd, dBankBot)}" fill="url(#${pre}-concrete)"/><path class="ol" d="M${f(X(wall))} ${f(Y(dBankTop))}H${f(X(xEnd))}M${f(X(wall))} ${f(Y(dBankBot))}H${f(X(xEnd))}"/></g>`;
  // chamber + wall
  o += `<g data-part="manhole"><path d="${R2(cham, dPavBot, 0, dBot + 60)}" fill="var(--paper)"/><path d="${R2(0, dPavBot, wall, dBot + 60)}" fill="url(#${pre}-wall)"/><path class="ol-heavy" d="${R2(0, dPavBot, wall, dBot + 60)}"/><path class="ol" d="M${f(X(cham))} ${f(Y(dBot + 60))}H${f(X(0))}"/><text class="lbl-sub" x="${f(X(cham / 2))}" y="${f(Y(dBankTop - 120))}" text-anchor="middle" data-i18n="fig3.chamber">manhole</text><text class="lbl-sub" x="${f(X(cham / 2))}" y="${f(Y(dBankTop - 60))}" text-anchor="middle">(inside)</text></g>`;
  // spacers
  const spX = []; for (let x = wall + 520; x < xEnd - 150; x += spI) spX.push(x);
  for (const x of spX) o += `<g data-part="base-spacer"><path d="${R2(x - 26, ductD(1), x + 26, dBankBot)}" fill="var(--m-spacer)" stroke="var(--ink)" stroke-width="1"/></g><g data-part="intermediate-spacer"><path d="${R2(x - 26, ductD(0), x + 26, ductD(1))}" fill="var(--m-spacer2)" stroke="var(--ink)" stroke-width="1"/></g>`;
  // ducts
  const jx = [wall + 1050, wall + 1900];
  for (let j = 0; j < m.rows; j++) {
    const d = ductD(j), x0 = -30;
    o += `<g data-part="duct"><path d="${R2(x0, d - R, xEnd, d + R)}" fill="var(--m-ductin)"/><path d="M${f(X(x0))} ${f(Y(d - R))}H${f(X(xEnd))}M${f(X(x0))} ${f(Y(d + R))}H${f(X(xEnd))}" stroke="var(--m-duct)" stroke-width="3.4" fill="none"/><path d="M${f(X(x0 - 60))} ${f(Y(d))}H${f(X(xEnd))}" stroke="var(--hair)" stroke-width=".8" stroke-dasharray="14 4 3 4" fill="none"/></g>`;
    o += `<g data-part="pull-string"><path d="M${f(X(cham + 150))} ${f(Y(d + RI + 260))}Q${f(X(cham + 190))} ${f(Y(d + RI - 4))} ${f(X(x0))} ${f(Y(d + RI - 8))}H${f(X(xEnd))}" fill="none" stroke="var(--m-string)" stroke-width="1.8" stroke-dasharray="7 4"/></g>`;
    // bell end at the wall face
    const bell = (xa, xb, flare) => `<path d="${P([[X(xa), Y(d - R - flare)], [X(xb), Y(d - R - 4)], [X(xb), Y(d - R + 5)], [X(xa), Y(d - R + 5)]])}${P([[X(xa), Y(d + R + flare)], [X(xb), Y(d + R + 4)], [X(xb), Y(d + R - 5)], [X(xa), Y(d + R - 5)]])}" fill="var(--m-coupling)" stroke="var(--ink)" stroke-width=".9"/>`;
    o += `<g data-part="coupling">${bell(-30, 70, 26)}</g>`;
    const x = jx[j];
    o += `<g data-part="coupling"><path d="${R2(x - 85, d - R - 13, x + 85, d - R + 5)}${R2(x - 85, d + R - 5, x + 85, d + R + 13)}" fill="var(--m-coupling)" stroke="var(--ink)" stroke-width=".9"/><path class="ol-thin" d="M${f(X(x))} ${f(Y(d - R))}V${f(Y(d + R))}"/></g>`;
  }
  o += `<g data-part="warning-tape"><path d="M${f(X(wall))} ${f(Y(dTape))}H${f(X(xEnd))}" stroke="var(--m-tape)" stroke-width="4.5"/><path d="M${f(X(wall))} ${f(Y(dTape))}H${f(X(xEnd))}" stroke="var(--m-tape2)" stroke-width="4.5" stroke-dasharray="12 12"/></g>`;
  o += `<path class="ol-heavy" d="M${f(X(cham))} ${f(Y(0))}H${f(X(xEnd))}"/>`;
  { const x = X(xEnd), y0 = Y(-30), y1 = Y(dBot + 30), ym = (y0 + y1) / 2;
    o += `<path d="M${f(x)} ${f(y0)}H${f(x + 40)}V${f(y1)}H${f(x)}z" fill="var(--paper)"/><path class="ol-thin" d="M${f(x)} ${f(y0)}V${f(ym - 16)}l-10 8l20 16l-10 8V${f(y1)}"/>`; }
  o += `<text class="cap" x="60" y="52">Fig. 3 · Longitudinal section</text><text class="ttl" x="60" y="82" data-i18n="fig3.title">Along the run, entering a manhole</text>`;
  o += `<g class="dims">`;
  if (spX.length > 1) o += dimH(pre, X(spX[0]), X(spX[1]), Y(dBot) + 44, 'SPACER INTERVAL', { above: false }) + `<path class="lead" stroke-dasharray="3 3" d="M${f(X(spX[0]))} ${f(Y(dBankBot))}V${f(Y(dBot) + 32)}M${f(X(spX[1]))} ${f(Y(dBankBot))}V${f(Y(dBot) + 32)}"/>`;
  o += dimH(pre, X(jx[0]), X(jx[1]), Y(dBot) + 98, 'JOINT STAGGER', { above: false }) + `<path class="lead" stroke-dasharray="3 3" d="M${f(X(jx[0]))} ${f(Y(ductD(0) + R))}V${f(Y(dBot) + 86)}M${f(X(jx[1]))} ${f(Y(ductD(1) + R))}V${f(Y(dBot) + 86)}"/>`;
  o += `</g>`;
  o += `<path d="M${f(X(wall + 1650))} ${f(Y(dBankTop) - 18)}H${f(X(wall + 500))}" stroke="var(--ink)" stroke-width="1.4" marker-end="url(#${pre}-arr)"/><text class="lbl-sub halo" x="${f(X(wall + 1075))}" y="${f(Y(dBankTop) - 28)}" text-anchor="middle" data-i18n="fig3.slope">graded to drain toward the manhole — where specified</text>`;
  const xa = xEnd - 120, A = (x, d) => [X(x), Y(d)];
  const items = [
    { part: 'surface', side: 'R', at: A(xa, dPavBot / 2) }, { part: 'granular-base', side: 'R', at: A(xa - 50, (dPavBot + dBaseBot) / 2) }, { part: 'backfill', side: 'R', at: A(xa - 100, dBaseBot + 130) },
    { part: 'warning-tape', side: 'R', at: A(xa - 150, dTape) }, { part: 'concrete', side: 'R', at: A(xa - 60, dBankTop + 22) }, { part: 'duct', side: 'R', at: A(xa - 110, ductD(0) - R) },
    { part: 'intermediate-spacer', side: 'R', at: A(spX[spX.length - 1] + 20, (ductD(0) + ductD(1)) / 2) }, { part: 'base-spacer', side: 'R', at: A(spX[spX.length - 1] + 20, dBankBot - 30) },
    { part: 'bedding', side: 'R', at: A(xa - 40, dBankBot + m.bedding / 2) }, { part: 'native', side: 'R', at: A(xa, dTrenchBot + 80) },
    { part: 'manhole', side: 'L', at: A(wall / 2, dPavBot + 170) }, { part: 'coupling', side: 'L', at: A(10, ductD(0) - R - 14) }, { part: 'pull-string', side: 'L', at: A(cham + 175, ductD(1) + RI + 120) },
  ];
  o += callouts(items, { xL: 300, xR: 1404, y0: 214, y1: 700, labels });
  o += `<text class="lbl-sub" x="${VW - 60}" y="${VH - 30}" text-anchor="end" data-i18n="fig.disclaimer">Example for learning the vocabulary — not a design. Sizes, spacing, cover and concrete come from the owner's standard and the project drawings.</text>`;
  return o + `</svg>`;
}

// =====================================================================
// FIG 4 — detail: spacers and couplings
// =====================================================================
function detail({ pre = 'dt', theme = 'light' } = {}) {
  const VW = 1500, VH = 860;
  let o = svgOpen(pre, VW, VH, 'Duct spacers and couplings — detail', 'Left: base spacer and intermediate spacer shown apart, front elevation, with duct positions dashed. Right: longitudinal sections through a bell-and-spigot joint and a sleeve coupling, wall thickness exaggerated. Generic forms; real products differ by manufacturer.', theme, false);
  o += `<text class="cap" x="60" y="52">Fig. 4 · Detail</text><text class="ttl" x="60" y="82" data-i18n="fig4.title">Spacers and couplings</text>`;
  const k = 0.74, cx = 300, baseY = 720, lift = 130;
  const mapE = (poly, up) => poly.map(p => [cx + k * p[0], baseY - k * (dBankBot - p[1]) - up]);
  const ghost = (j, up) => Array.from({ length: m.cols }, (_, i) => { const p = mapE([[ductX(i), ductD(j)]], up)[0]; return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(k * R)}" fill="var(--m-ductin)" fill-opacity=".55" stroke="var(--m-duct)" stroke-width="2.2" stroke-dasharray="7 5"/>`; }).join('');
  o += `<text class="lbl-sub" x="60" y="140" data-i18n="fig4.left">Front elevation · pieces lifted apart</text>`;
  o += `<g data-part="base-spacer"><path d="${P(mapE(baseSpacerPoly(), 0))}" fill="var(--m-spacer)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/></g>`;
  o += `<g data-part="intermediate-spacer"><path d="${P(mapE(interSpacerPoly(0), lift))}" fill="var(--m-spacer2)" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/></g>`;
  o += `<g data-part="duct">${ghost(1, 0)}${ghost(0, lift)}</g>`;
  const ax = cx + k * (WS / 2) + 30, y1 = baseY - k * (dBankBot - ductD(1)) - 8, y0 = y1 - lift + 22;
  o += `<path d="M${f(ax)} ${f(y0)}V${f(y1)}" stroke="var(--ink)" stroke-width="1.4" marker-end="url(#${pre}-arr)"/><path d="M${f(2 * cx - ax)} ${f(y0)}V${f(y1)}" stroke="var(--ink)" stroke-width="1.4" marker-end="url(#${pre}-arr)"/>`;
  o += `<path class="ol" d="M${f(cx - k * WS / 2 - 50)} ${f(baseY)}H${f(cx + k * WS / 2 + 50)}"/><text class="lbl-sub" x="${f(cx)}" y="${f(baseY + 26)}" text-anchor="middle" data-i18n="fig4.floor">trench bottom</text>`;
  { const yS = baseY - k * (dBankBot - ductD(0)) - lift - k * R - 26; o += dimH(pre, cx + k * ductX(0), cx + k * ductX(1), yS, 'S', { ext: 7 }) + `<path class="lead" stroke-dasharray="3 3" d="M${f(cx + k * ductX(0))} ${f(yS + 7)}V${f(yS + 26 + k * R)}M${f(cx + k * ductX(1))} ${f(yS + 7)}V${f(yS + 26 + k * R)}"/>`; }
  const lab = (id, x, y, tx, ty) => { const p = part(id); return `<g class="callout" data-part="${id}" data-callout="${p.n}" tabindex="0" role="button" aria-label="${p.n}. ${esc(p.en)}"><path class="lead" d="M${f(x)} ${f(y)}L${f(tx - 17)} ${f(ty)}"/><circle class="dot" cx="${f(x)}" cy="${f(y)}" r="3.2"/><g class="bal"><circle cx="${f(tx)}" cy="${f(ty)}" r="16"/><text x="${f(tx)}" y="${f(ty)}">${p.n}</text></g><g class="name"><text class="lbl" x="${f(tx + 26)}" y="${f(ty + 1)}" dominant-baseline="central" data-i18n="${id}">${esc(p.en)}</text></g></g>`; };
  o += lab('intermediate-spacer', cx + k * WS / 2 - 8, baseY - k * (dBankBot - ductD(0)) - lift + 46, 560, 330);
  o += lab('duct', cx + k * (ductX(2) + R * .72), baseY - k * (dBankBot - ductD(1)) - k * R * .72, 560, 490);
  o += lab('base-spacer', cx + k * WS / 2 - 8, baseY - 36, 560, 650);
  o += `<path class="ol-thin" d="M800 130V790" stroke-dasharray="2 6"/>`;
  // couplings: longitudinal sections, wall exaggerated for legibility
  const r = 74, t = 9, ri = r - t, cl = (x0, x1, yc) => `<path d="M${x0} ${yc}H${x1}" stroke="var(--hair)" stroke-width=".9" stroke-dasharray="16 4 3 4"/>`;
  const tube = (x0, x1, yc) => `<path d="${P(rect(x0, yc - ri, x1, yc + ri))}" fill="var(--m-ductin)"/><path d="${P(rect(x0, yc - r, x1, yc - ri))}${P(rect(x0, yc + ri, x1, yc + r))}" fill="var(--m-duct)" stroke="var(--ink)" stroke-width="1.1"/>`;
  o += `<text class="lbl-sub" x="860" y="140" data-i18n="fig4.right">Sections along the duct · wall thickness exaggerated</text>`;
  { const yc = 320, x0 = 860, xj = 1070, xb = 1250, x1 = 1440, rb = r + t + 2;
    o += `<text class="lbl" x="860" y="186" style="font-weight:600" data-i18n="fig4.a">A · Bell end: one duct pushes into the next</text>`;
    o += `<g data-part="duct">${tube(x0, xb - 12, yc)}${tube(xb + 46, x1, yc)}</g>`;
    o += `<g data-part="coupling"><path d="${P(rect(xb - 12, yc - ri, xb + 46, yc + ri))}" fill="var(--m-ductin)"/><path d="${P([[xj, yc - rb], [xb, yc - rb], [xb + 46, yc - r], [xb + 46, yc - ri], [xb, yc - r - 2], [xj, yc - r - 2]])}${P([[xj, yc + rb], [xb, yc + rb], [xb + 46, yc + r], [xb + 46, yc + ri], [xb, yc + r + 2], [xj, yc + r + 2]])}" fill="var(--m-coupling)" stroke="var(--ink)" stroke-width="1.1"/></g>`;
    o += cl(x0 - 10, x1 + 10, yc);
    o += `<path d="M${xj} ${yc - r - 1}H${xb - 12}M${xj} ${yc + r + 1}H${xb - 12}" stroke="var(--accent)" stroke-width="3.2"/>`;
    o += `<text class="lbl-sub" x="${(x0 + xj) / 2}" y="${yc - r - 14}" text-anchor="middle" data-i18n="fig4.spigot">spigot (plain end)</text><text class="lbl-sub" x="${(xj + xb) / 2}" y="${yc - rb - 12}" text-anchor="middle" data-i18n="fig4.bell">bell (socket)</text><text class="lbl-sub" x="${(xj + xb) / 2}" y="${yc + rb + 24}" text-anchor="middle" style="fill:var(--accent)" data-i18n="fig4.joint">joint — made as the manufacturer directs</text>`;
    o += `<path d="M${x0 + 26} ${yc + 24}H${xb - 50}" stroke="var(--ink)" stroke-width="1.3" marker-end="url(#${pre}-arr)"/><text class="lbl-sub" x="${x0 + 30}" y="${yc + 16}" data-i18n="fig4.insert">push in to the stop</text>`; }
  { const yc = 630, x0 = 860, xm = 1150, x1 = 1440, rb = r + t + 2, hl = 120;
    o += `<text class="lbl" x="860" y="496" style="font-weight:600" data-i18n="fig4.b">B · Sleeve coupling: joins two plain ends</text>`;
    o += `<g data-part="duct">${tube(x0, xm - 6, yc)}${tube(xm + 6, x1, yc)}</g>`;
    o += `<g data-part="coupling"><path d="${P(rect(xm - 6, yc - ri, xm + 6, yc + ri))}" fill="var(--m-ductin)"/><path d="${P(rect(xm - hl, yc - rb, xm + hl, yc - r - 2))}${P(rect(xm - hl, yc + r + 2, xm + hl, yc + rb))}${P(rect(xm - 6, yc - r - 2, xm + 6, yc - ri + 3))}${P(rect(xm - 6, yc + ri - 3, xm + 6, yc + r + 2))}" fill="var(--m-coupling)" stroke="var(--ink)" stroke-width="1.1"/></g>`;
    o += cl(x0 - 10, x1 + 10, yc);
    o += `<text class="lbl-sub" x="${xm}" y="${yc - rb - 12}" text-anchor="middle" data-i18n="fig4.sleeve">coupling body with a centre stop</text>`;
    o += lab('coupling', xm + hl - 26, yc + rb - 5, 1300, 790); }
  o += `<text class="lbl-sub" x="60" y="${VH - 30}" data-i18n="fig4.note">Generic forms for learning the words. Real spacers and fittings differ by manufacturer and by the owner's approved-products list.</text>`;
  return o + `</svg>`;
}

// ---------- write files ----------
// The app always shows figures in the light drawing style (also in dark mode), so only light variants are bundled.
const figs = { crossSection: crossSection({}), axonometric: axonometric({}), longitudinal: longitudinal({}), detail: detail({}) };
const seq = Array.from({ length: 8 }, (_, i) => crossSection({ stage: i + 1, mini: true, pre: 'sq' + (i + 1) }));
const names = { crossSection: 'duct-bank-cross-section', axonometric: 'duct-bank-axonometric', longitudinal: 'duct-bank-longitudinal', detail: 'duct-bank-spacer-coupling-detail' };
for (const [k2, v] of Object.entries(figs)) writeFileSync(join(OUT, 'svg', names[k2] + '.svg'), v);
seq.forEach((v, i) => writeFileSync(join(OUT, 'svg', `duct-bank-sequence-${String(i + 1).padStart(2, '0')}.svg`), v));
const crops = { crossSection: '30 96 1110 1060', axonometric: '286 70 1180 1070', longitudinal: '276 170 1160 660', detail: '40 110 1420 720' };
const data = { figures: { ...figs, sequence: seq }, parts, geometry: { model, report }, crops };
writeFileSync(join(OUT, 'figures.js'), `// GENERATED by tools/build-figures.mjs - do not edit by hand.\nwindow.CEA_FIGURES=${JSON.stringify(data.figures)};\nwindow.CEA_PARTS=${JSON.stringify(parts)};\nwindow.CEA_GEOMETRY=${JSON.stringify(data.geometry)};\nwindow.CEA_CROPS=${JSON.stringify(crops)};\n`);
writeFileSync(join(OUT, 'figures.mjs'), `// GENERATED by tools/build-figures.mjs - do not edit by hand.\nexport const FIGURES=${JSON.stringify(data.figures)};\nexport const PARTS=${JSON.stringify(parts.parts)};\nexport const CROPS=${JSON.stringify(crops)};\nexport const GEOMETRY=${JSON.stringify(data.geometry)};\n`);
console.log(JSON.stringify(report));

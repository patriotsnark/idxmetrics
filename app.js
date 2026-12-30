'use strict';
const D = window.IM, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let lang = 'id'; try { lang = localStorage.getItem('im-lang') || 'id' } catch (e) { }
const L = (id, en) => lang === 'id' ? id : en, T = a => a[lang === 'id' ? 0 : 1];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v, d = 0) => v.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const ok = v => v !== undefined && v !== null && isFinite(v);
/* billions of rupiah to a short label */
const bn = v => { if (!ok(v)) return null; const a = Math.abs(v), s = v < 0 ? '-' : ''; return a >= 1e3 ? `${s}Rp${nf(a / 1e3, a >= 1e5 ? 0 : 1)} ${L('T', 'tn')}` : `${s}Rp${nf(a, a >= 100 ? 0 : 1)} ${L('M', 'bn')}` };
const pct = (v, d = 1) => Math.abs(v) >= 1000 ? (v > 0 ? '>' : '<-') + nf(1000) + '%' : nf(v, Math.abs(v) >= 100 ? 0 : d) + '%', spct = v => (v > 0 ? '+' : '') + pct(v), tms = v => v >= 1000 ? '>' + nf(1000) + 'x' : nf(v, Math.abs(v) >= 100 ? 0 : v < 1 && v > -1 ? 2 : 1) + 'x', rp = v => 'Rp' + nf(v, v % 1 && v < 1000 ? 1 : 0);
const MON = { id: 'Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des', en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec' }, mon = i => MON[lang].split(' ')[i];
const mlab = s => mon(+s.slice(5, 7) - 1) + ' ' + s.slice(0, 4);
const wib = t => { const d = new Date(t * 1000 + 7 * 36e5); return { d: d.getUTCDate() + ' ' + mon(d.getUTCMonth()) + ' ' + d.getUTCFullYear(), h: String(d.getUTCHours()).padStart(2, '0') + (lang === 'id' ? '.' : ':') + String(d.getUTCMinutes()).padStart(2, '0'), iso: d.toISOString().slice(0, 10) } };

/* sectors, logos */
const SEC = {}; D.sec.forEach(([k, en, id]) => SEC[k] = { k, n: [id, en], co: [] });
const by = {}; D.co.forEach(e => { by[e.c] = e; e.x = SEC[e.s].co.length; SEC[e.s].co.push(e) });
const secN = k => T(SEC[k].n), indN = i => T([D.ind[i][1], D.ind[i][0]]), subN = i => T([D.sub[i][1], D.sub[i][0]]);
const INDS = D.ind.map((_, i) => { const co = D.co.filter(e => e.i === i); return { i, s: co[0]?.s, co } });
const W = 14, logo = (e, px = 36) => { const n = SEC[e.s].co.length, r = Math.ceil(n / W); return `<span class="lg" aria-hidden="true" style="background-image:url(logos/${e.s}.webp);background-size:${W * 100}% ${r * 100}%;background-position:${(e.x % W) / (W - 1) * 100}% ${r > 1 ? Math.floor(e.x / W) / (r - 1) * 100 : 0}%"></span>` };
const BO = [['Utama', 'Main'], ['Pengembangan', 'Development'], ['Akselerasi', 'Acceleration'], ['Pemantauan Khusus', 'Special Monitoring']];
const full = e => `PT ${e.n} Tbk`;
const idc = (e, sub) => `<a class="id" href="#${e.c}">${logo(e)}<span><b>${e.c}</b><small>${esc(sub ?? e.n)}</small></span></a>`;

/* prices joined to the reports */
let P = null, H = null;
function join() {
  const m = H.m, n = m.length, now = P.index[2];
  for (const e of D.co) {
    for (const k of ['px', 'ch', 'pt', 'mc', 'per', 'pbv', 'dy', 'r1', 'ry', 'r12', 'r36', 'old', 'late']) delete e[k];
    e.late = !e.q || e.q < P.stale;
    const p = P.rows[e.c], h = H[e.c]; if (!p) continue;
    e.px = p[0]; e.ch = p[1]; e.pt = p[2]; e.old = now - p[2] > 20 * 864e2;
    /* a split after the last report changes the share count, seen as a gap in the adjusted price history */
    const ref = h?.[m.indexOf(D.rm)]; let f = ref && e.rp ? e.rp / ref : 1; if (Math.abs(f - 1) < .12) f = 1;
    const sh = e.sh ? e.sh * f : null;
    if (sh) { e.mc = e.px * sh / 1e9; if (e.P > 0) e.per = e.mc / e.P; if (e.E > 0) e.pbv = e.mc / e.E }
    if (ok(e.dv)) e.dy = e.dv / f / e.px * 100;
    const ago = k => { const v = h?.[n - 1 - k]; return v ? (e.px / v - 1) * 100 : undefined };
    if (!e.old) { e.r1 = ago(1); e.r12 = ago(12); e.r36 = ago(36); const y = m[n - 1].slice(0, 4), i = m.indexOf((y - 1) + '-12'); if (i >= 0 && h?.[i]) e.ry = (e.px / h[i] - 1) * 100 }
  }
  cache.clear();
}

/* metrics: k key, d +1 higher is better, -1 lower is better, 0 neutral */
const FIN = e => e.s === 'G';
const M = {
  per: { g: 'val', d: -1, f: tms, n: ['PER', 'P/E'], t: ['Harga dibanding laba setahun', 'Price against a year of profit'] },
  pbv: { g: 'val', d: -1, f: tms, n: ['PBV', 'P/B'], t: ['Harga dibanding modal bersih', 'Price against net assets'] },
  roe: { g: 'pro', d: 1, f: pct, n: ['ROE', 'ROE'], t: ['Laba dari setiap Rp100 modal', 'Profit per Rp100 of equity'] },
  roa: { g: 'pro', d: 1, f: pct, n: ['ROA', 'ROA'], t: ['Laba dari setiap Rp100 aset', 'Profit per Rp100 of assets'] },
  nm: { g: 'pro', d: 1, f: pct, n: ['Margin laba bersih', 'Net margin'], t: ['Sisa laba dari setiap Rp100 pendapatan', 'Profit kept from Rp100 of revenue'] },
  gm: { g: 'pro', d: 1, f: pct, n: ['Margin laba kotor', 'Gross margin'], t: ['Pendapatan dikurangi biaya pokok', 'Revenue less direct costs'], nf: 1 },
  om: { g: 'pro', d: 1, f: pct, n: ['Margin usaha', 'Operating margin'], t: ['Laba dari kegiatan utama', 'Profit from the core business'], nf: 1 },
  gs: { g: 'gro', d: 1, f: spct, n: ['Pertumbuhan pendapatan', 'Revenue growth'], t: ['Periode berjalan dibanding tahun lalu', 'Year to date against last year'] },
  gp: { g: 'gro', d: 1, f: spct, n: ['Pertumbuhan laba', 'Profit growth'], t: ['Periode berjalan dibanding tahun lalu', 'Year to date against last year'] },
  cs: { g: 'gro', d: 1, f: spct, n: ['Pendapatan 2022 ke 2025', 'Revenue 2022 to 2025'], t: ['Rata-rata pertumbuhan per tahun', 'Average growth a year'] },
  dar: { g: 'hea', d: -1, f: pct, n: ['Utang terhadap aset', 'Liabilities to assets'], t: ['Bagian aset yang dibiayai kewajiban', 'Share of assets funded by liabilities'], nf: 1 },
  cr: { g: 'hea', d: 1, f: tms, n: ['Rasio lancar', 'Current ratio'], t: ['Aset lancar dibanding tagihan setahun', 'Short-term assets against bills due in a year'], nf: 1 },
  nd: { g: 'hea', d: -1, f: tms, n: ['Utang bersih / EBITDA', 'Net debt / EBITDA'], t: ['Berapa tahun laba kotor kas untuk melunasi utang. Minus berarti kas lebih besar dari utang', 'Years of cash earnings to clear debt. Negative means more cash than debt'], nf: 1 },
  fcm: { g: 'hea', d: 1, f: pct, n: ['Arus kas bebas / pendapatan', 'Free cash flow / revenue'], t: ['Kas yang tersisa setelah belanja modal', 'Cash left after capital spending'], nf: 1 },
  dy: { g: 'ret', d: 1, f: pct, n: ['Imbal hasil dividen', 'Dividend yield'], t: ['Dividen 12 bulan terakhir dibanding harga', 'Last 12 months of dividends against price'] },
  r12: { g: 'ret', d: 1, f: spct, n: ['Harga setahun', 'One-year price'], t: ['Perubahan harga, belum termasuk dividen', 'Price change, dividends not included'] },
  r36: { g: 'ret', d: 1, f: spct, n: ['Harga tiga tahun', 'Three-year price'], t: ['Perubahan harga, belum termasuk dividen', 'Price change, dividends not included'] },
  ry: { g: '', d: 1, f: spct, n: ['Harga sejak awal tahun', 'Year to date'], t: ['', ''] }, r1: { g: '', d: 1, f: spct, n: ['Harga sebulan', 'One month'], t: ['', ''] }, ch: { g: '', d: 1, f: v => (v > 0 ? '+' : '') + nf(v, 2) + '%', n: ['Harian', 'Daily'], t: ['', ''] },
  der: { g: '', d: -1, f: tms, n: ['DER', 'D/E'], t: ['', ''] }, mc: { g: '', d: 0, f: bn, n: ['Kapitalisasi pasar', 'Market value'], t: ['', ''] }, px: { g: '', d: 0, f: rp, n: ['Harga', 'Price'], t: ['', ''] }, S: { g: '', d: 0, f: bn, n: ['Pendapatan 12 bulan', 'Revenue, 12 months'], t: ['', ''] }, P: { g: '', d: 0, f: bn, n: ['Laba 12 bulan', 'Profit, 12 months'], t: ['', ''] }, A: { g: '', d: 0, f: bn, n: ['Total aset', 'Total assets'], t: ['', ''] }, E: { g: '', d: 0, f: bn, n: ['Modal (ekuitas)', 'Equity'], t: ['', ''] }, sc: { g: '', d: 1, f: v => nf(v), n: ['Skor', 'Score'], t: ['', ''] }
};
const G = { val: [['Harga murah atau mahal', 'Cheap or expensive'], ['per', 'pbv']], pro: [['Kemampuan mencetak laba', 'Making a profit'], ['roe', 'roa', 'nm', 'gm', 'om']], gro: [['Pertumbuhan', 'Growth'], ['gs', 'gp', 'cs']], hea: [['Utang dan kas', 'Debt and cash'], ['dar', 'cr', 'nd', 'fcm']], ret: [['Dividen dan harga saham', 'Dividends and share price'], ['dy', 'r12', 'r36']] };
/* pillars use fewer, steadier measures than the page shows */
const SCO = { val: ['per', 'pbv'], pro: ['roe', 'roa', 'nm'], gro: ['gs', 'gp', 'cs'], hea: ['dar', 'cr', 'nd', 'fcm'], ret: ['dy', 'r12'] };
const val = (e, k) => { const v = e[k]; return ok(v) && !(M[k]?.nf && FIN(e)) ? v : undefined };
const show = (e, k) => { const v = k === 'sc' ? score(e, 'all')?.t : val(e, k); return ok(v) ? M[k].f(v) : null };
const cell = (e, k) => show(e, k) ?? (k === 'per' && e.P < 0 ? `<span class="na">${L('rugi', 'loss')}</span>` : k === 'gp' && e.gt ? `<span class="up">${L('rugi jadi laba', 'loss to profit')}</span>` : `<span class="na">${L('t/a', 'n/a')}</span>`);

/* peer groups: all, s:G, i:12 */
const cache = new Map(), memo = (k, f) => cache.has(k) ? cache.get(k) : (cache.set(k, f()), cache.get(k));
const grp = g => memo('g' + g, () => (g === 'all' ? D.co : g[0] === 's' ? SEC[g.slice(2)].co : INDS[+g.slice(2)].co).filter(e => !e.late));
const gname = g => g === 'all' ? L('seluruh pasar', 'the whole market') : g[0] === 's' ? L('sektor ', '') + secN(g.slice(2)) + L('', ' sector') : L('industri ', '') + indN(+g.slice(2)) + L('', ' industry');
const arr = (g, k) => memo(g + '|' + k, () => grp(g).map(e => val(e, k)).filter(ok).sort((a, b) => a - b));
const med = (g, k) => { const a = arr(g, k), n = a.length; return n ? n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2 : undefined };
const cnt = (a, v) => { let l = 0, h = a.length; while (l < h) { const m = l + h >> 1; a[m] < v ? l = m + 1 : h = m } const lo = l; h = a.length; while (l < h) { const m = l + h >> 1; a[m] <= v ? l = m + 1 : h = m } return [lo, l - lo] };
/* share of peers this one beats, 0 to 100. A loss counts as the most expensive P/E. */
function beat(e, g, k) {
  const a = arr(g, k), v = val(e, k); if (a.length < 4) return;
  if (!ok(v)) { if (k === 'per' && e.P <= 0) return 0; if ((k === 'pbv' || k === 'roe') && e.E <= 0) return 0; if (k === 'gp' && e.gt) return 75; return }
  const [lo, eq] = cnt(a, v), b = (lo + Math.max(0, eq - 1) / 2) / Math.max(1, a.length - 1); let r = Math.min(1, M[k].d < 0 ? 1 - b : b) * 100;
  if (k === 'per') r = r * a.length / Math.max(a.length, grp(g).filter(x => ok(x.per) || x.P <= 0).length) + 100 * (1 - a.length / Math.max(a.length, grp(g).filter(x => ok(x.per) || x.P <= 0).length));
  return r;
}
const rank = (e, g, k) => { const v = val(e, k), a = arr(g, k); if (!ok(v)) return; const [lo, eq] = cnt(a, v); return [M[k].d < 0 ? lo + 1 : a.length - lo - eq + 1, a.length] };
const score = (e, g) => memo('sc' + g + e.c, () => {
  if (e.late || !P) return null; const o = {}; let s = 0, n = 0;
  for (const q in SCO) { const v = SCO[q].map(k => M[k].nf && FIN(e) ? undefined : beat(e, g, k)).filter(ok); if (v.length && (v.length > 1 || q === 'ret' && ok(e.r12))) { o[q] = v.reduce((a, b) => a + b, 0) / v.length; s += o[q]; n++ } }
  return n >= 3 ? { t: Math.round(s / n), p: o, n } : null;
});

/* search box, used in the header, the hero and the compare page */
function search(box, { big, ph, pick, id }) {
  box.innerHTML = `<label class="vh" for="${id}">${L('Cari emiten', 'Find a company')}</label><input id="${id}" type="search" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="${id}l" placeholder="${esc(ph)}"><ul id="${id}l" role="listbox" hidden></ul>`;
  const i = $('input', box), u = $('ul', box); let r = [], at = 0;
  const draw = () => { u.hidden = !r.length; i.setAttribute('aria-expanded', !!r.length); u.innerHTML = r.map((e, n) => `<li role="option" id="${id}o${n}" data-c="${e.c}" aria-selected="${n === at}">${logo(e)}<span><b>${e.c}</b><small>${esc(e.n)}, ${esc(secN(e.s))}</small></span></li>`).join(''); r.length ? i.setAttribute('aria-activedescendant', id + 'o' + at) : i.removeAttribute('aria-activedescendant'); $('[aria-selected=true]', u)?.scrollIntoView({ block: 'nearest' }) };
  const find = () => { const q = i.value.trim().toLowerCase(); at = 0; r = !q ? [] : D.co.map(e => { const c = e.c.toLowerCase(), n = (e.n + ' ' + (e.f || '')).toLowerCase(); return [c === q ? 0 : c.startsWith(q) ? 1 : n.startsWith(q) ? 2 : n.includes(' ' + q) ? 3 : n.includes(q) ? 4 : 9, -(e.mc || 0), e] }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 8).map(x => x[2]); draw() };
  const go = e => { i.value = ''; r = []; draw(); pick(e) };
  i.oninput = find; i.onfocus = () => i.value && find(); i.onblur = () => setTimeout(() => { u.hidden = true }, 160);
  i.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : r.length - 1)) % (r.length || 1); draw() } else if (e.key === 'Enter' && r[at]) { e.preventDefault(); go(r[at]) } else if (e.key === 'Escape') { r = []; draw() } };
  u.onmousedown = e => { const l = e.target.closest('li'); if (l) { e.preventDefault(); go(by[l.dataset.c]) } };
}

/* charts */
const nice = (lo, hi, n = 4) => { if (lo === hi) { hi += Math.abs(hi) || 1 } const s0 = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(s0)), s = [1, 2, 2.5, 5, 10].map(x => x * p).find(x => x >= s0 * .999); const a = []; for (let v = Math.floor(lo / s) * s; v <= hi + s * .999; v += s)a.push(+v.toPrecision(12)); return a };
const COL = ['light-dark(#1456c8,#7fb0ff)', 'light-dark(#d9480f,#ff9a5c)', 'light-dark(#0b7a75,#56d3cb)', 'light-dark(#7a3fb0,#c9a0f2)', 'light-dark(#8a6a00,#e6c65a)'], PCOL = ['#1456c8', '#d9480f', '#0b7a75', '#7a3fb0', '#8a6a00'];
let ch = 0; const charts = {};
/* s: [{n, v:[...], c}] over x labels */
function line(xs, s, { f, h = 300, base }) {
  const id = 'c' + ++ch, w = innerWidth < 760 ? 420 : 1000, l = 6, r = 58, t = 12, b = 28, all = s.flatMap(q => q.v.filter(ok)); if (!all.length) return '';
  const tk = nice(Math.min(...all), Math.max(...all)), y0 = tk[0], y1 = tk.at(-1), X = i => l + i * (w - l - r) / Math.max(1, xs.length - 1), Y = v => t + (y1 - v) / (y1 - y0) * (h - t - b);
  charts[id] = { xs, s, X, Y, w, f };
  const step = Math.ceil(xs.length / 6), path = v => { let o = '', on = 0; v.forEach((q, i) => { if (ok(q)) { o += (on ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(q).toFixed(1); on = 1 } }); return o };
  return `<div class="cht" data-ch="${id}"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(s.map(q => q.n).join(', '))}">${tk.map(v => `<path class="gl" d="M${l} ${Y(v)}H${w - r}"/><text x="${w - r + 7}" y="${Y(v) + 4}">${f(v, 1)}</text>`).join('')}${ok(base) ? `<path d="M${l} ${Y(base)}H${w - r}" stroke="var(--mut)"/>` : ''}${xs.map((x, i) => (xs.lab ? !xs.lab[i] : i % step) ? '' : `<text x="${X(i)}" y="${h - 6}" text-anchor="${i ? 'middle' : 'start'}">${x}</text>`).join('')}${s.map(q => `<path d="${path(q.v)}" fill="none" style="stroke:${q.c}" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}<path class="xh" stroke="var(--ink)" d=""/></svg><div class="tip" hidden></div></div>`;
}
function bars(xs, v, { f, h = 220 }) {
  const w = 520, t = 24, b = 28, all = [0, ...v.filter(ok)], hi = Math.max(...all), lo = Math.min(...all), k = (h - t - b - (lo < 0 ? 18 : 0)) / ((hi - lo) || 1), Y = q => t + (hi - q) * k, bw = Math.min(64, w / xs.length - 14);
  return `<div class="cht"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(xs.map((x, i) => x + ' ' + (ok(v[i]) ? f(v[i]) : '')).join(', '))}">${xs.map((x, i) => { const c = (i + .5) * w / xs.length, q = v[i]; return `<text x="${c}" y="${h - 6}" text-anchor="middle">${x}</text>` + (ok(q) ? `<rect x="${c - bw / 2}" width="${bw}" y="${Math.min(Y(q), Y(0))}" height="${Math.max(1.5, Math.abs(Y(q) - Y(0)))}" style="fill:${q < 0 ? 'light-dark(#d98a78,#c4614b)' : i === xs.length - 1 ? 'var(--fill)' : 'light-dark(#8fb3ea,#3d68ad)'}"/><text x="${c}" y="${q < 0 ? Y(q) + 15 : Y(q) - 6}" text-anchor="middle" style="fill:var(--ink);font-weight:650">${f(q)}</text>` : `<text x="${c}" y="${Y(0) - 6}" text-anchor="middle">${L('t/a', 'n/a')}</text>`) }).join('')}<path d="M0 ${Y(0)}H${w}" stroke="var(--mut)"/></svg></div>`;
}
document.addEventListener('pointermove', e => {
  const b = e.target.closest?.('[data-ch]'); $$('.tip:not([hidden])').forEach(t => { if (!b || !b.contains(t)) { t.hidden = true; const x = $('.xh', t.parentNode); x && x.setAttribute('d', '') } }); if (!b) return;
  const c = charts[b.dataset.ch], tip = $('.tip', b), r = b.getBoundingClientRect(), k = r.width / c.w;
  if (c.pts) { const m = c.pts.map(p => [Math.hypot(p.x * k - (e.clientX - r.left), p.y * k - (e.clientY - r.top)), p]).sort((a, b) => a[0] - b[0])[0]; if (!m || m[0] > 26) { tip.hidden = true; return } tip.innerHTML = m[1].h; tip.hidden = false; tip.style.left = Math.min(r.width - tip.offsetWidth, Math.max(0, m[1].x * k + 12)) + 'px'; tip.style.top = Math.max(0, m[1].y * k - tip.offsetHeight - 8) + 'px'; return }
  const i = Math.max(0, Math.min(c.xs.length - 1, Math.round((e.clientX - r.left) / k / (c.X(1) - c.X(0)) - c.X(0) / (c.X(1) - c.X(0))))); $('.xh', b).setAttribute('d', `M${c.X(i)} 8V${b.offsetHeight / k - 26}`);
  tip.innerHTML = `<b>${c.full ? c.full[i] : c.xs[i]}</b>` + c.s.filter(q => ok(q.v[i])).map(q => `<br>${esc(q.n)} ${(q.f || c.f)(q.raw ? q.raw[i] : q.v[i])}`).join(''); tip.hidden = false; const x = c.X(i) * k; tip.style.left = (x > r.width / 2 ? x - tip.offsetWidth - 10 : x + 10) + 'px'; tip.style.top = '4px';
});

/* the ruler: every peer is a tick, the company is the dot */
const clampR = (g, k) => { const a = arr(g, k), q = p => a[Math.min(a.length - 1, Math.max(0, Math.round(p * (a.length - 1))))]; let lo = q(.04), hi = q(.96); if (hi <= lo) { lo = a[0]; hi = a.at(-1) } if (hi <= lo) hi = lo + 1; return [lo, hi] };
const posR = (g, k, v) => { const [lo, hi] = clampR(g, k), x = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return (M[k].d < 0 ? 1 - x : x) * 96 + 2 };
function ruler(g, k, dots) {
  const a = arr(g, k), m = med(g, k);
  return `<div class="ln"><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="${[...new Set(a.map(v => posR(g, k, v).toFixed(2)))].map(x => `M${x} 9V25`).join('')}" style="stroke:var(--tick)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>${ok(m) ? `<i class="md" style="left:calc(${posR(g, k, m)}% - 1px)" title="median"></i>` : ''}${dots.map((d, i) => !ok(d.v) ? '' : `<i class="d" style="left:${posR(g, k, d.v)}%${dots.length > 1 ? `;top:calc(50% + ${(i - (dots.length - 1) / 2) * 5}px)` : ''}${d.c ? `;background:${d.c};box-shadow:0 0 0 1.5px ${d.c}` : ''}"></i>`).join('')}</div>`;
}

/* plain sentences */
function story(e, g) {
  const o = [], n = e.c, W_ = (k, hi, lo, same) => { const v = val(e, k), m = med(g, k); if (!ok(v) || !ok(m) || arr(g, k).length < 5) return; const near = Math.abs(v - m) <= Math.max(.06 * Math.abs(m), M[k].f === tms ? .05 : 1), up = (v - m) * M[k].d > 0; return `<b>${near ? same : up ? hi : lo}</b> (${T(M[k].n)} ${M[k].f(v)}, ${L('nilai tengah', 'middle value')} ${M[k].f(m)})` };
  if (e.late) return L(`Laporan keuangan terakhir ${n} di data BEI sudah lama (${e.q ? mlab(e.q) : 'belum ada'}), jadi emiten ini tidak diberi peringkat.`, `The latest financial report for ${n} in the exchange data is old (${e.q ? mlab(e.q) : 'none yet'}), so it is not ranked.`);
  if (e.P < 0) o.push(L(`${n} <b>rugi ${bn(-e.P)}</b> dalam 12 bulan terakhir`, `${n} <b>lost ${bn(-e.P)}</b> over the last 12 months`)); else { const a = W_('roe', L('lebih menguntungkan', 'is more profitable'), L('kurang menguntungkan', 'is less profitable'), L('setara dalam mencetak laba', 'is about as profitable')); if (a) o.push(`${n} ${a}`) }
  const c = e.P > 0 ? W_('per', L('sahamnya lebih murah', 'its shares are cheaper'), L('sahamnya lebih mahal', 'its shares are more expensive'), L('harga sahamnya setara dengan yang lain', 'its shares are priced in line with others')) : W_('pbv', L('harganya rendah dibanding modalnya', 'its price is low against net assets'), L('harganya tinggi dibanding modalnya', 'its price is high against net assets'), L('harganya setara dengan yang lain', 'its price is in line with others')); if (c) o.push(c);
  const b = W_('gp', L('labanya tumbuh lebih cepat', 'its profit is growing faster'), L('labanya tumbuh lebih lambat atau turun', 'its profit is growing more slowly or falling'), L('pertumbuhan labanya setara', 'its profit growth is in line')); if (b) o.push(b); else if (e.gt) o.push(L('<b>berbalik dari rugi menjadi laba</b>', '<b>it swung from loss to profit</b>'));
  const d = !FIN(e) && W_('dar', L('kewajibannya lebih ringan', 'it carries fewer liabilities'), L('kewajibannya lebih berat', 'it carries more liabilities'), L('kewajibannya setara', 'its liabilities are in line')); if (d) o.push(d);
  return o.length ? L(`Dibanding ${gname(g)}: `, `Against ${gname(g)}: `) + o.join(', ') + '.' : '';
}

const when = () => { const w = wib(P.index[2]); return P.session === 'close' ? L(`Harga penutupan ${w.d}`, `Closing prices, ${w.d}`) : L(`Harga ${w.d}, ${w.h} WIB`, `Prices ${w.d}, ${w.h} WIB`) };
const chg = v => ok(v) ? `<span class="${v > 0 ? 'up' : v < 0 ? 'dn' : ''}">${M.ch.f(v)}</span>` : '';
const btnR = (what, label) => `<button class="btn${what[0] === 'x' ? ' o' : ''}" data-rep="${what}">${label}</button>`;

/* compare selection */
let sel = []; const maxSel = 5;
const cmpLink = a => '#banding=' + a.join(',');

const pages = {
  home() {
    const m = H.m.map(x => mlab(x)), ih = H['^JKSE'], big = [['Bank besar', 'Big banks', 'BBCA,BBRI,BMRI,BBNI'], ['Telekomunikasi', 'Telecoms', 'TLKM,ISAT,EXCL'], ['Batu bara', 'Coal', 'BYAN,AADI,ITMG,PTBA'], ['Mi instan sampai susu', 'Food makers', 'ICBP,MYOR,ULTJ,CMRY'], ['Rokok', 'Cigarettes', 'HMSP,GGRM,WIIM'], ['Minimarket dan ritel', 'Retailers', 'AMRT,MIDI,MAPI,ACES'], ['Rumah sakit', 'Hospitals', 'MIKA,HEAL,SILO,SIDO'.replace(',SIDO', '')], ['Semen', 'Cement', 'SMGR,INTP,SMBR'], ['Teknologi', 'Technology', 'GOTO,BUKA,EMTK,DCII']].filter(x => x[2].split(',').every(c => by[c]));
    const y = ih.filter(ok), lo = Math.min(...y), hi = Math.max(...y), pt = ih.map((v, i) => ok(v) ? `${(i / (ih.length - 1) * 300).toFixed(1)} ${(80 - (v - lo) / (hi - lo) * 74).toFixed(1)}` : null).filter(Boolean).join('L');
    const yr = ih.at(-13);
    return `<section class="in hero"><div class="hg"><div><h1>${L(`${nf(D.co.length)} emiten, satu alat ukur.`, `${nf(D.co.length)} companies, one yardstick.`)}</h1><p>${L('Ketik satu nama. Kamu langsung melihat posisinya terhadap seluruh pasar, sektornya, atau pesaing terdekatnya di Bursa Efek Indonesia.', 'Type a name. See at once where it stands against the whole market, its sector or its closest rivals on the Indonesia Stock Exchange.')}</p><div class="sr big" id="bs"></div><div class="ex"><span class="mut">${L('Coba:', 'Try:')}</span>${['BBCA', 'TLKM', 'GOTO', 'UNVR'].map(c => `<a href="#${c}">${esc(by[c].n.replace(' (Persero)', ''))}</a>`).join('')}</div></div>
<div class="ih"><span class="mut sm">IHSG</span><strong>${nf(P.index[0], 0)}</strong><span>${chg(P.index[1])} <span class="mut">${L('harian', 'on the day')}${yr ? `, ${spct((P.index[0] / yr - 1) * 100)} ${L('setahun', 'in a year')}` : ''}</span></span><svg viewBox="0 0 300 84" preserveAspectRatio="none" aria-hidden="true"><path d="M${pt}" fill="none" style="stroke:var(--blue)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><p class="sm" style="font-size:14px;margin:4px 0 0">${m[0]} ${L('sampai', 'to')} ${m.at(-1)}. ${when()}.</p></div></div></section>
<section class="in" style="padding-bottom:52px"><div class="mh"><div><h2>${L('Peta pasar', 'Market map')}</h2><p class="sub">${L('Makin besar kotaknya, makin besar nilai perusahaannya. Klik untuk membuka emitennya.', 'The bigger the box, the more the company is worth. Click one to open it.')}</p></div><div class="seg" id="mk" role="group">${[['ch', L('Harian', 'Daily')], ['r12', L('Setahun', 'One year')], ['roe', 'ROE']].map(([k, n], i) => `<button data-k="${k}" aria-pressed="${!i}">${n}</button>`).join('')}</div></div><div class="map" id="map"></div><div class="key" id="key" style="margin-top:10px"></div></section>
<section class="in sec"><h2>${L('Langsung bandingkan', 'Compare right away')}</h2><div class="pairs">${big.map(([a, b, c]) => `<a href="${cmpLink(c.split(','))}">${L(a, b)}<span>${c.split(',').map(x => logo(by[x])).join('')}</span></a>`).join('')}</div></section>
<section class="in sec"><h2>${L('Sebelas sektor BEI', 'Eleven exchange sectors')}</h2><p class="sub">${L('Angka tengah tiap sektor: separuh emitennya di atas, separuh di bawah.', 'The middle value of each sector: half its companies are above it, half below.')}</p>${secTable()}</section>`;
  },
  emiten() { return `<section class="in sec"><h1>${L('Semua emiten', 'All companies')}</h1><p class="sub">${L('Saring, urutkan, lalu centang sampai lima emiten untuk dibandingkan.', 'Filter, sort, then tick up to five companies to compare.')}</p><div class="fl" style="margin-top:24px">${[['s', L('Sektor', 'Sector'), [['', L('Semua sektor', 'All sectors')], ...D.sec.map(x => [x[0], secN(x[0])])]], ['i', L('Industri', 'Industry'), indOpts(F.s)], ['z', L('Ukuran', 'Size'), [['', L('Semua ukuran', 'Any size')], ['b', L('Besar, di atas Rp10 T', 'Large, above Rp10 tn')], ['m', L('Menengah, Rp1 T sampai Rp10 T', 'Mid, Rp1 tn to Rp10 tn')], ['k', L('Kecil, di bawah Rp1 T', 'Small, below Rp1 tn')]]], ['b', L('Papan', 'Board'), [['', L('Semua papan', 'All boards')], ...BO.map((x, i) => [i, T(x)])]]].map(([k, n, o]) => `<label>${n}<select data-f="${k}">${o.map(([v, t]) => `<option value="${v}"${String(F[k]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}<label class="ck"><input type="checkbox" data-f="sy"${F.sy ? ' checked' : ''}>${L('Hanya saham syariah', 'Sharia only')}</label></div><div class="mh" style="margin:22px 0 0"><div class="seg" id="vw" role="group">${Object.entries(VW).map(([k, v]) => `<button data-v="${k}" aria-pressed="${k === F.v}">${T(v[0])}</button>`).join('')}</div>${btnR('xl', L('Unduh Excel', 'Download Excel'))}</div><div id="tb"></div></section>` },
  sektor() { return `<section class="in sec"><h1>${L('Sektor', 'Sectors')}</h1><p class="sub">${L('Klasifikasi resmi BEI (IDX-IC). Buka satu sektor untuk melihat peta dan peringkat isinya.', 'The exchange\'s own classification (IDX-IC). Open a sector for its map and ranking.')}</p>${secTable()}</section>` },
  sector(k) {
    const g = 's:' + k, co = SEC[k].co, ii = [...new Set(co.map(e => e.i))].map(i => INDS[i]).sort((a, b) => b.co.length - a.co.length), mc = co.reduce((a, e) => a + (e.mc || 0), 0);
    return `<section class="in sec"><p class="crumb" style="margin:0 0 8px"><a href="#sektor">${L('Sektor', 'Sectors')}</a></p><div class="mh"><h1>${secN(k)}</h1><div class="acts">${btnR('ps' + k, L('Unduh laporan PDF', 'Download PDF report'))}${btnR('xs' + k, 'Excel')}</div></div><dl class="facts" style="margin-top:14px">${[[L('Emiten', 'Companies'), nf(co.length)], [L('Nilai pasar', 'Market value'), bn(mc)], ...['per', 'pbv', 'roe', 'r12'].map(q => [T(M[q].n) + L(', nilai tengah', ', middle'), ok(med(g, q)) ? M[q].f(med(g, q)) : 't/a'])].map(([a, b]) => `<div><dt>${a}</dt><b>${b}</b></div>`).join('')}</dl></section>
<section class="in sec"><h2>${L('Untung besar, harga berapa?', 'High profit, at what price?')}</h2><p class="sub">${L('Makin ke atas makin menguntungkan. Makin ke kanan makin mahal. Emiten di kiri atas untung besar tetapi harganya masih rendah, dan sering ada alasannya, jadi baca halamannya. Ukuran titik mengikuti nilai pasar.', 'Higher means more profitable, further right means more expensive. Companies at the top left earn well at a low price, often for a reason, so read their page. Dot size follows market value.')}</p>${scatter(co.filter(e => !e.late && !e.old))}</section>
<section class="in sec"><h2>${L('Peringkat dalam sektor', 'Ranking inside the sector')}</h2><p class="sub">${L('Skor 0 sampai 100 dihitung terhadap sesama emiten sektor ini. ', 'Scores of 0 to 100 are measured against others in this sector. ')}<a href="#metode">${L('Cara menghitungnya', 'How it works')}</a></p><div id="tb" data-g="${g}"></div></section>
${ii.length > 1 ? `<section class="in sec"><h2>${L('Industri di dalamnya', 'Industries inside')}</h2><div class="tw"><table class="t"><thead><tr><th class="l st"><span>${L('Industri', 'Industry')}</span></th><th><span>${L('Emiten', 'Companies')}</span></th>${['per', 'pbv', 'roe', 'gs', 'r12'].map(q => `<th><span>${T(M[q].n)}</span></th>`).join('')}</tr></thead><tbody>${ii.map(x => `<tr><th class="st"><a href="#emiten=${k},${x.i}">${indN(x.i)}</a></th><td>${x.co.length}</td>${['per', 'pbv', 'roe', 'gs', 'r12'].map(q => `<td>${ok(med('i:' + x.i, q)) ? M[q].f(med('i:' + x.i, q)) : '<span class="na">t/a</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>` : ''}`;
  },
  company(e) {
    const gs = ['all', 's:' + e.s, 'i:' + e.i].filter((g, i) => i < 2 || grp(g).length >= 5), fb = window.IM_CONFIG?.bankSite;
    if (!gs.includes(U.g)) U.g = gs.includes(U.gt === 'i' ? 'i:' + e.i : U.gt === 'all' ? 'all' : 's:' + e.s) ? (U.gt === 'i' ? 'i:' + e.i : U.gt === 'all' ? 'all' : 's:' + e.s) : 's:' + e.s;
    const near = INDS[e.i].co.filter(x => x !== e && x.mc && !x.late).sort((a, b) => Math.abs(Math.log(a.mc / (e.mc || 1))) - Math.abs(Math.log(b.mc / (e.mc || 1)))).slice(0, 4);
    return `<section class="in"><div class="ch">${logo(e)}<div><h1>${esc(e.n)}</h1><p class="crumb"><b style="color:var(--ink)">${e.c}</b>, <a href="#sektor-${e.s}">${secN(e.s)}</a>, ${indN(e.i)}</p></div><div class="px">${ok(e.px) ? `<strong>${rp(e.px)}</strong>${chg(e.ch)} <span class="mut sm">${e.old ? L('terakhir diperdagangkan ', 'last traded ') + wib(e.pt).d : (P.session === 'close' ? L('penutupan ', 'close of ') : L('sesi pembukaan ', 'opening session ')) + wib(P.index[2]).d}</span>` : `<span class="mut">${L('Harga tidak tersedia', 'No price available')}</span>`}</div></div>
<div class="acts" style="margin-bottom:22px">${btnR('pc' + e.c, L('Unduh laporan PDF', 'Download PDF report'))}${btnR('xc' + e.c, 'Excel')}<a class="btn o" href="${cmpLink([e.c, ...near.slice(0, 2).map(x => x.c)])}">${L('Bandingkan dengan pesaing', 'Compare with rivals')}</a></div>
<dl class="facts">${[[L('Nilai pasar', 'Market value'), bn(e.mc)], [L('Pendapatan 12 bulan', 'Revenue, 12 months'), bn(e.S)], [L('Laba 12 bulan', 'Profit, 12 months'), bn(e.P)], [L('Total aset', 'Total assets'), bn(e.A)], [L('Rentang harga setahun', 'One-year price range'), ok(e.lo) ? `${nf(e.lo)} ${L('sampai', 'to')} ${nf(e.hi)}` : null], [L('Laporan terakhir', 'Latest report'), e.q ? mlab(e.q) : null]].map(([a, b]) => `<div><dt>${a}</dt><b>${b ?? L('t/a', 'n/a')}</b></div>`).join('')}</dl>${e.old ? `<p class="note w">${L(`Saham ini terakhir diperdagangkan ${wib(e.pt).d}. Bisa jadi sedang disuspensi, jadi harga dan rasio harganya sudah tidak terkini.`, `This share last traded on ${wib(e.pt).d}. It may be suspended, so its price and price ratios are out of date.`)}</p>` : ''}${e.b === 3 ? `<p class="note w">${L('Emiten ini ada di Papan Pemantauan Khusus BEI.', 'This company is on the exchange\'s Special Monitoring Board.')}</p>` : ''}</section>
<section class="in sec"><div class="mh"><h2>${L('Posisinya di mana?', 'Where does it stand?')}</h2><div class="seg" id="gg" role="group" aria-label="${L('Pembanding', 'Compare against')}">${gs.map(g => `<button data-g="${g}" aria-pressed="${g === U.g}">${g === 'all' ? L('Seluruh pasar', 'Whole market') : g[0] === 's' ? L('Sektor', 'Sector') : L('Industri', 'Industry')}, ${grp(g).length}</button>`).join('')}</div></div><div id="pos"></div></section>
<section class="in sec"><div class="mh"><h2>${L('Harga saham', 'Share price')}</h2><div class="seg" id="yr" role="group">${[[12, L('1 tahun', '1 year')], [36, L('3 tahun', '3 years')], [59, L('5 tahun', '5 years')]].map(([v, n]) => `<button data-y="${v}" aria-pressed="${v === U.y}">${n}</button>`).join('')}</div></div><div id="pc"></div></section>
<section class="in sec" id="fin"><p class="mut">${L('Memuat laporan…', 'Loading reports…')}</p></section>
${near.length ? `<section class="in sec"><h2>${L('Pesaing yang ukurannya mirip', 'Rivals of a similar size')}</h2>${table([e, ...near], ['mc', 'per', 'pbv', 'roe', 'gs', 'dy', 'r12'], {})}</section>` : ''}
<section class="in sec" id="prof">${fb && e.u === D.sub.findIndex(x => x[0] === 'Banks') && 'BBCA BBRI BMRI BBNI BNGA PNBN BRIS BTPN BNLI NISP BDMN BBTN MEGA BNII BJBR MAYA BJTM SDRA BTPS ARTO BBKP BBHI BBYB BBSI AGRO SUPA BSIM NOBU BANK'.includes(e.c) ? `<p>${L('Untuk rasio khusus bank seperti kredit macet, modal, dan BOPO, buka', 'For bank ratios such as bad loans, capital and cost to income, open')} <a href="${fb + e.c.toLowerCase()}">${esc(e.n)} ${L('di', 'on')} PatriotSnark</a>.</p>` : ''}</section>`;
  },
  banding() {
    return `<section class="in sec"><div class="mh"><h1>${L('Bandingkan', 'Compare')}</h1>${sel.length > 1 ? `<div class="acts">${btnR('pv', L('Unduh laporan PDF', 'Download PDF report'))}${btnR('xv', 'Excel')}</div>` : ''}</div><p class="sub">${L('Pilih dua sampai lima emiten, dari sektor yang sama atau berbeda.', 'Pick two to five companies, from the same sector or different ones.')}</p><div class="pk">${sel.map((c, i) => `<div class="c">${logo(by[c])}<b>${c}</b><button data-rm="${c}" aria-label="${L('Hapus', 'Remove')} ${c}">×</button></div>`).join('')}${sel.length < maxSel ? '<div class="sr" id="cs"></div>' : ''}</div></section>${sel.length ? cmpBody() : ''}`;
  },
  metode() {
    const c = D.co, has = k => c.filter(e => ok(val(e, k))).length;
    return `<section class="in sec doc"><h1>${L('Metode dan sumber', 'Method and sources')}</h1><p>${L('IDXMetrics membantu siapa saja membaca satu emiten dengan membandingkannya. Angka sendirian jarang berarti. PER 15x itu mahal untuk bank kecil, tetapi murah untuk perusahaan teknologi.', 'IDXMetrics helps anyone read a company by comparing it. A number on its own rarely says much. A P/E of 15 is expensive for a small bank and cheap for a technology firm.')}</p>
<h2>${L('Cara membaca garis posisi', 'Reading the position line')}</h2><p>${L('Setiap garis tipis adalah satu emiten lain. Garis tebal adalah nilai tengah. Titik biru adalah emiten yang kamu buka. Kanan selalu berarti lebih baik: untuk PER, PBV, dan utang, angka kecil ditaruh di kanan.', 'Each thin line is another company. The thick line is the middle value. The blue dot is the company you opened. Right always means better, so for P/E, P/B and debt the smaller numbers sit on the right.')}</p>
<h2>${L('Skor', 'Score')}</h2><p>${L('Skor menunjukkan rata-rata berapa persen pembanding yang dikalahkan, dari lima bagian dengan bobot sama. Skor 70 berarti rata-rata mengungguli 70% pembandingnya. Skor ini posisi relatif, bukan ramalan harga.', 'The score is the average share of peers a company beats, across five equally weighted parts. A score of 70 means it beats 70% of its peers on average. It shows relative position, not where the price is going.')}</p><dl>${Object.keys(SCO).map(q => `<dt>${T(G[q][0])}</dt><dd>${SCO[q].map(k => T(M[k].n)).join(', ')}</dd>`).join('')}</dl><p>${L('Bagian utang dan kas tidak dipakai untuk sektor Keuangan, karena simpanan nasabah tercatat sebagai kewajiban. Emiten rugi mendapat nilai terendah pada PER. Emiten yang laporan terakhirnya sebelum Maret 2026 tidak diberi skor.', 'The debt and cash part is left out for Financials, where customer deposits count as liabilities. Loss makers get the lowest mark on P/E. Companies whose latest report predates March 2026 get no score.')}</p>
<h2>${L('Sumber data', 'Where the data comes from')}</h2><dl><dt>${L('Laporan keuangan', 'Financial reports')}</dt><dd>${L('Tabel Data dan Rasio Keuangan BEI, bulan demi bulan sampai November 2026, untuk laporan sampai September 2026. ', 'The exchange\'s monthly Financial Data and Ratio tables up to November 2026, covering reports to September 2026. ')}<a href="https://www.idx.co.id" rel="noopener">idx.co.id</a></dd><dt>${L('Margin kotor, margin usaha, rasio lancar, EBITDA, arus kas', 'Gross and operating margin, current ratio, EBITDA, cash flow')}</dt><dd>${L(`Yahoo Finance. Tersedia untuk sekitar ${nf(has('om'))} emiten, sisanya ditulis t/a.`, `Yahoo Finance. Available for about ${nf(has('om'))} companies, the rest show n/a.`)}</dd><dt>${L('Harga dan dividen', 'Prices and dividends')}</dt><dd>${L('Yahoo Finance, diambil dua kali setiap hari bursa: sesi pembukaan dan penutupan. ', 'Yahoo Finance, collected twice each trading day: the opening session and the close. ')}${when()}.</dd><dt>${L('Sektor dan industri', 'Sectors and industries')}</dt><dd>IDX-IC, ${L('klasifikasi resmi BEI', 'the exchange\'s official classification')}</dd><dt>Logo</dt><dd>${L('Logo adalah merek milik masing-masing perusahaan dan dipakai sebagai penanda. Berkas gambar dari Stockbit.', 'Logos are trademarks of their companies, shown to identify them. Image files from Stockbit.')}</dd></dl>
<h2>${L('Yang perlu diketahui', 'Worth knowing')}</h2><ul><li>${L('Pendapatan dan laba 12 bulan dihitung dari empat kuartal terakhir. Margin kami hitung sendiri, karena kolom margin di tabel BEI membagi laba setahun dengan pendapatan yang belum setahun.', 'Twelve-month revenue and profit use the last four quarters. We compute margins ourselves, because the margin column in the exchange table divides a year of profit by less than a year of revenue.')}</li><li>${L('Modal memakai total ekuitas seperti tabel BEI, termasuk bagian pemegang saham minoritas anak usaha. PBV dan ROE bisa sedikit berbeda dari situs yang hanya memakai ekuitas induk.', 'Equity is total equity, as in the exchange table, including minority interests in subsidiaries. P/B and ROE can differ slightly from sites that use parent equity only.')}</li><li>${L('Laporan dalam dolar AS sudah dirupiahkan BEI. Pertumbuhannya ikut terpengaruh kurs.', 'Reports in US dollars are converted to rupiah by the exchange, so their growth also reflects the exchange rate.')}</li><li>${L('Untuk tahun yang tidak ada di tabel BEI, angka tahunan diisi dari Yahoo Finance atau dihitung dari kuartal sekitarnya.', 'Where a year is missing from the exchange tables, the yearly figure comes from Yahoo Finance or is worked out from the quarters around it.')}</li><li>${L('Perubahan harga dihitung dari harga penutupan akhir bulan, jadi bisa berbeda tipis dari sumber lain.', 'Price changes are measured from month-end closes, so they can differ slightly from other sources.')}</li></ul>
<h2>${L('Bukan saran investasi', 'Not investment advice')}</h2><p>${L('IDXMetrics adalah alat pembanding independen. Tidak berafiliasi dengan Bursa Efek Indonesia, OJK, atau emiten mana pun. Cek laporan resmi perusahaan sebelum mengambil keputusan.', 'IDXMetrics is an independent comparison tool. It is not affiliated with the Indonesia Stock Exchange, OJK or any listed company. Check the company\'s own filings before you decide.')}</p></section>`;
  }
};

const indOpts = s => [['', L('Semua industri', 'All industries')], ...INDS.filter(x => x.co.length && (!s || x.s === s)).map(x => [x.i, indN(x.i)]).sort((a, b) => a[1].localeCompare(b[1]))];
function secTable() {
  const ks = ['per', 'pbv', 'roe', 'gs', 'gp', 'r12'], rows = D.sec.map(([k]) => ({ k, mc: SEC[k].co.reduce((a, e) => a + (e.mc || 0), 0) })).sort((a, b) => b.mc - a.mc), mx = rows[0].mc;
  return `<div class="tw"><table class="t"><thead><tr><th class="l st"><span>${L('Sektor', 'Sector')}</span></th><th><span>${L('Emiten', 'Companies')}</span></th><th><span>${L('Nilai pasar', 'Market value')}</span></th>${ks.map(k => `<th><span>${T(M[k].n)}</span></th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><th class="st"><a href="#sektor-${r.k}"><b>${secN(r.k)}</b></a></th><td>${SEC[r.k].co.length}</td><td>${bn(r.mc)}<i class="bar" style="width:${Math.max(2, r.mc / mx * 90)}px"></i><i style="display:inline-block;width:${90 - Math.max(2, r.mc / mx * 90)}px"></i></td>${ks.map(k => { const v = med('s:' + r.k, k); return `<td>${ok(v) ? M[k].f(v) : ''}</td>` }).join('')}</tr>`).join('')}</tbody><tbody><tr><th class="st">${L('Seluruh pasar', 'Whole market')}</th><td>${D.co.length}</td><td>${bn(rows.reduce((a, r) => a + r.mc, 0))}<i style="display:inline-block;width:98px"></i></td>${ks.map(k => `<td>${M[k].f(med('all', k))}</td>`).join('')}</tr></tbody></table></div>`;
}
function scatter(co) {
  const p = co.filter(e => ok(e.pbv) && ok(e.roe) && e.mc), w = 1100, h = innerWidth < 760 ? 900 : 560, l = 58, r = 20, t = 14, b = 44; if (p.length < 3) return '';
  const lx = v => Math.log10(Math.max(.1, Math.min(20, v))), X = v => l + (lx(v) + 1) / (Math.log10(20) + 1) * (w - l - r), q = p.map(e => e.roe).sort((a, b) => a - b), lo = Math.max(-30, Math.floor(q[Math.floor(q.length * .06)] / 10) * 10), hi = Math.min(60, Math.ceil(q[Math.floor(q.length * .96)] / 10) * 10 + 5), Y = v => t + (hi - Math.max(lo, Math.min(hi, v))) / (hi - lo) * (h - t - b), R = e => Math.max(5, Math.min(34, Math.sqrt(e.mc / 1e3) * 1.6)), fs = innerWidth < 760 ? 30 : 14, id = 'c' + ++ch, s = [...p].sort((a, b) => b.mc - a.mc), box = [];
  charts[id] = { w, pts: p.map(e => ({ x: X(e.pbv), y: Y(e.roe), h: `<b>${e.c}</b> ${esc(e.n)}<br>PBV ${tms(e.pbv)}, ROE ${pct(e.roe)}<br>${bn(e.mc)}` })) };
  const dot = p.map(e => [e, X(e.pbv), Y(e.roe), R(e)]), lab = s.slice(0, 70).map(e => { const x = X(e.pbv) + R(e) + 4, y = Y(e.roe) + fs * .35, bw = fs * 2.7; if (x + bw > w - 4 || dot.some(([o, a, c, z]) => o !== e && a + z * .7 > x && a - z * .7 < x + bw && c + z * .7 > y - fs && c - z * .7 < y) || box.some(o => x < o[2] && x + bw > o[0] && y - fs < o[3] && y > o[1])) return ''; box.push([x, y - fs, x + bw, y]); return `<text x="${x}" y="${y}" style="fill:var(--ink);font-size:${fs}px;font-weight:650;pointer-events:none">${e.c}</text>` }).join('');
  const mp = med('s:' + co[0].s, 'pbv'), mr = med('s:' + co[0].s, 'roe');
  return `<div class="cht" data-ch="${id}"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="PBV, ROE">${[.1, .5, 1, 2, 5, 10, 20].map(v => `<path class="gl" d="M${X(v)} ${t}V${h - b}"/><text x="${X(v)}" y="${h - b + fs + 4}" text-anchor="middle" style="font-size:${fs}px">${nf(v, v < 1 ? 1 : 0)}x</text>`).join('')}${nice(lo, hi, 5).filter(v => v >= lo && v <= hi).map(v => `<path class="gl" d="M${l} ${Y(v)}H${w - r}"/><text x="${l - 8}" y="${Y(v) + 5}" text-anchor="end" style="font-size:${fs}px">${nf(v)}%</text>`).join('')}<path d="M${X(mp)} ${t}V${h - b}M${l} ${Y(mr)}H${w - r}" stroke="var(--ink)" stroke-dasharray="5 5" opacity=".6"/>${s.map(e => `<a href="#${e.c}" aria-label="${e.c}"><circle cx="${X(e.pbv)}" cy="${Y(e.roe)}" r="${R(e)}" style="fill:var(--fill);fill-opacity:.32;stroke:var(--blue)" stroke-width="1.5"/></a>`).join('')}${lab}</svg><div class="tip" hidden></div></div><p class="sm mut" style="margin-top:8px">${L('Garis putus-putus adalah nilai tengah sektor. Mendatar PBV, tegak ROE. Nilai ekstrem ditaruh di tepi.', 'Dashed lines mark the sector\'s middle values. P/B runs across, ROE runs up. Extreme values sit at the edge.')}</p>`;
}

/* list of companies */
const VW = { r: [['Ringkas', 'Overview'], ['px', 'ch', 'mc', 'per', 'pbv', 'roe', 'gs', 'dy', 'r12', 'sc']], v: [['Harga dan dividen', 'Price and dividends'], ['px', 'mc', 'per', 'pbv', 'dy', 'r1', 'ry', 'r12', 'r36']], p: [['Laba', 'Profit'], ['S', 'P', 'roe', 'roa', 'gm', 'om', 'nm']], g: [['Pertumbuhan', 'Growth'], ['S', 'P', 'gs', 'gp', 'cs']], u: [['Utang dan kas', 'Debt and cash'], ['A', 'E', 'dar', 'der', 'cr', 'nd', 'fcm']] };
const F = { s: '', i: '', z: '', b: '', sy: false, v: 'r', o: 'mc', d: -1, n: 50 }, U = { g: '', gt: 's', y: 59 };
const filt = () => D.co.filter(e => (!F.s || e.s === F.s) && (F.i === '' || e.i === +F.i) && (F.b === '' || e.b === +F.b) && (!F.sy || e.sy) && (!F.z || (e.mc >= 1e4 ? 'b' : e.mc >= 1e3 ? 'm' : ok(e.mc) ? 'k' : '') === F.z));
const sorted = (co, o, d, g) => { const v = e => o === 'c' ? e.c : o === 'sc' ? score(e, g || 'all')?.t : val(e, o); return [...co].sort((a, b) => { const x = v(a), y = v(b); return o === 'c' ? d * x.localeCompare(y) : !ok(x) ? ok(y) ? 1 : 0 : !ok(y) ? -1 : d * (x - y) }) };
function table(co, ks, { sort, pick, g }) {
  const h = k => { const a = sort && sort.o === k; return `<th${a ? ` aria-sort="${sort.d < 0 ? 'descending' : 'ascending'}"` : ''}>${sort ? `<button data-o="${k}">${T(M[k].n)}</button>` : `<span>${T(M[k].n)}</span>`}</th>` };
  return `<div class="tw"><table class="t"><thead><tr>${pick ? `<th class="l"><span class="vh">${L('Pilih', 'Pick')}</span></th>` : ''}<th class="l st"><span>${L('Emiten', 'Company')}</span></th>${ks.map(h).join('')}</tr></thead><tbody>${co.map(e => `<tr>${pick ? `<td class="l" style="width:34px"><input type="checkbox" data-pick="${e.c}" aria-label="${L('Bandingkan', 'Compare')} ${e.c}"${sel.includes(e.c) ? ' checked' : ''}></td>` : ''}<th class="st">${idc(e)}</th>${ks.map(k => `<td>${k === 'ch' ? chg(e.old ? undefined : e.ch) || '<span class="na">t/a</span>' : k === 'sc' ? score(e, g || 'all') ? `<b>${score(e, g || 'all').t}</b>` : '<span class="na">t/a</span>' : cell(e, k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function list() {
  const b = $('#tb'); if (!b) return; const g = b.dataset.g, co = g ? SEC[g.slice(2)].co : filt(), ks = g ? VW.r[1] : VW[F.v][1], s = sorted(co, F.o, F.d, g);
  b.innerHTML = `<p class="mut" style="margin-top:18px">${nf(co.length)} ${L('emiten', 'companies')}${F.o !== 'c' ? L(', diurutkan menurut ', ', sorted by ') + T(M[F.o].n) : ''}</p>` + (co.length ? table(s.slice(0, F.n), ks, { sort: F, pick: 1, g }) + (co.length > F.n ? `<button class="btn o" id="more" style="margin-top:18px">${L('Tampilkan', 'Show')} ${Math.min(100, co.length - F.n)} ${L('lagi', 'more')}</button>` : '') : `<p class="note">${L('Tidak ada emiten yang cocok. Longgarkan saringannya.', 'No company matches. Loosen the filters.')}</p>`);
}
function tray() {
  const t = $('#tray'); if (!sel.length || route().p === 'banding') { t.innerHTML = ''; return }
  t.innerHTML = `<div class="tray" role="status"><div>${sel.map(c => logo(by[c])).join('')}</div>${sel.length > 1 ? `<a class="btn" href="${cmpLink(sel)}">${L('Bandingkan', 'Compare')} ${sel.length}</a>` : `<span class="sm">${L('Pilih satu lagi', 'Pick one more')}</span>`}<button class="btn o" id="clr">${L('Batal', 'Clear')}</button></div>`;
}

/* market map */
function squarify(items, x, y, w, h) { const out = []; let rest = [...items]; const tot = rest.reduce((a, i) => a + i.v, 0); if (!tot) return out; const k = w * h / tot; rest = rest.map(i => ({ ...i, a: i.v * k })); while (rest.length) { const s = Math.min(w, h); let row = [], best = Infinity; while (rest.length) { const t = [...row, rest[0]], sum = t.reduce((a, i) => a + i.a, 0), mx = Math.max(...t.map(i => i.a)), mn = Math.min(...t.map(i => i.a)), q = Math.max(s * s * mx / (sum * sum), sum * sum / (s * s * mn)); if (q > best) break; best = q; row = t; rest.shift() } const sum = row.reduce((a, i) => a + i.a, 0), d = sum / s; let o = 0; for (const i of row) { const len = i.a / d; out.push(w >= h ? { ...i, x, y: y + o, w: d, h: len } : { ...i, x: x + o, y, w: len, h: d }); o += len } if (w >= h) { x += d; w -= d } else { y += d; h -= d } } return out }
const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const mapCol = (v, k) => { if (!ok(v)) return [[226, 232, 241], 0]; const s = k === 'ch' ? 3 : k === 'r12' ? 60 : 20, z = k === 'roe' ? v - 8 : v, t = Math.min(1, Math.abs(z) / s) ** .75, c = z >= 0 ? lerp([222, 233, 249], [11, 63, 158], t) : lerp([248, 232, 226], [168, 58, 34], t); return [c, (c[0] * .3 + c[1] * .59 + c[2] * .11) < 148] };
function drawMap(k) {
  const m = $('#map'); if (!m) return; const w = m.clientWidth, h = m.clientHeight, co = D.co.filter(e => e.mc && !e.old).sort((a, b) => b.mc - a.mc).slice(0, w < 700 ? 90 : 230), ss = D.sec.map(([q]) => ({ q, co: co.filter(e => e.s === q) })).filter(s => s.co.length).map(s => ({ ...s, v: s.co.reduce((a, e) => a + e.mc ** .8, 0) })).sort((a, b) => b.v - a.v);
  m.innerHTML = squarify(ss, 0, 0, w, h).map(s => { const hd = s.h > 44 ? 23 : 0; return (hd ? `<span class="sl" style="left:${s.x}px;top:${s.y}px;width:${s.w - 2}px;height:${hd}px">${secN(s.q)}</span>` : '') + squarify(s.co.map(e => ({ e, v: e.mc ** .8 })), s.x, s.y + hd, s.w - 2, s.h - hd - 2).map(({ e, x, y, w, h }) => { const [c, dk] = mapCol(k === 'ch' ? e.ch : val(e, k), k), a = Math.min(w, h), L1 = w > 38 && h > 20, lg = w > 62 && h > 74; return `<a href="#${e.c}" title="${e.c}, ${esc(e.n)}: ${show(e, k) || ''}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${Math.max(1, w - 1.5).toFixed(1)}px;height:${Math.max(1, h - 1.5).toFixed(1)}px;background:rgb(${c});color:${dk ? '#fff' : '#0c1b33'};font-weight:700;font-size:${Math.max(11, Math.min(24, a / 4.4))}px">${lg ? logo(e).replace('style="', `style="width:${Math.min(56, a * .36)}px;height:${Math.min(56, a * .36)}px;margin-bottom:4px;`) : ''}${L1 ? e.c : ''}${L1 && h > 42 && w > 50 && show(e, k) ? `<small>${show(e, k)}</small>` : ''}</a>` }).join('') }).join('');
  const S = { ch: ['-3%', '+3%'], r12: ['-60%', '+60%'], roe: [L('ROE rendah', 'low ROE'), L('ROE tinggi', 'high ROE')] }[k]; $('#key').innerHTML = `${S[0]}<i style="background:linear-gradient(90deg,rgb(168,58,34),rgb(248,232,226) 49%,rgb(222,233,249) 51%,rgb(11,63,158))"></i>${S[1]}<span>${when()}. ${co.length} ${L('emiten terbesar', 'largest companies')}.</span>`;
}

/* company page parts */
function drawPos(e) {
  const g = U.g, s = score(e, g); $$('#gg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === g));
  $('#pos').innerHTML = `<p class="say">${story(e, g)}</p>${s ? `<p class="sub">${L(`Skor <b>${s.t}</b> dari 100 terhadap ${grp(g).length} emiten di ${gname(g)}.`, `Score <b>${s.t}</b> out of 100 against ${grp(g).length} companies in ${gname(g)}.`)} <a href="#metode">${L('Apa artinya?', 'What does that mean?')}</a></p>` : ''}` + Object.entries(G).map(([q, [n, ks]]) => {
    const r = ks.filter(k => !(M[k].nf && FIN(e)) && arr(g, k).length > 3); if (!r.length) return ''; const sc = s?.p[q];
    return `<div class="pil"><div><h3>${T(n)}</h3><span class="ps">${ok(sc) ? L(`mengungguli ${Math.round(sc)}%`, `beats ${Math.round(sc)}%`) : ''}</span></div>${r.map(k => { const v = val(e, k), rk = e.late ? null : rank(e, g, k); return `<div class="ru"><div class="nm"><b>${T(M[k].n)}</b><small>${T(M[k].t)}</small></div>${ruler(g, k, [{ v }])}<div class="vl">${cell(e, k)}</div><div class="rk">${rk ? `<span>${L(`ke-${rk[0]} dari ${rk[1]}`, `no. ${rk[0]} of ${rk[1]}`)}</span>` : ''}<span>${L('tengah', 'middle')} ${M[k].f(med(g, k))}</span></div></div>` }).join('')}<div class="ends"><span></span><span><span>${L('kurang baik', 'weaker')}</span><span>${L('lebih baik', 'better')}</span></span></div></div>`
  }).join('');
}
const xl = x => { const a = x.map(q => U.y > 24 ? q.slice(0, 4) : mon(+q.slice(5) - 1)); a.lab = x.map((q, i) => U.y > 24 ? q.endsWith('-01') : i % (innerWidth < 760 ? 3 : 1) === 0); return a };
const cut = n => H.m.slice(-n - 1);
function drawPx(e) {
  $$('#yr button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === U.y)); const h = H[e.c], box = $('#pc'); if (!h || h.filter(ok).length < 2) { box.innerHTML = `<p class="mut" style="margin-top:14px">${L('Riwayat harga belum tersedia.', 'No price history yet.')}</p>`; return }
  const x = cut(U.y), a = h.slice(-x.length), ih = H['^JKSE'].slice(-x.length), st = a.findIndex(ok), k = a[st] / ih[st], b = ih.map((v, i) => i < st || !ok(v) ? null : v * k), c = (a.at(-1) / a[st] - 1) * 100, d = (ih.at(-1) / ih[st] - 1) * 100;
  box.innerHTML = `<p class="sub">${L(`Rp100 yang ditanam pada ${mlab(x[st])} kini menjadi`, `Rp100 invested in ${mlab(x[st])} is now worth`)} <b style="color:var(--ink)">${rp(Math.round(100 + c))}</b>${L(', belum termasuk dividen. Di IHSG hasilnya ', ', before dividends. The market index would give ')}<b style="color:var(--ink)">${rp(Math.round(100 + d))}</b>.</p>` + line(xl(x), [{ n: e.c, v: a, c: COL[0], f: rp }, { n: 'IHSG', v: b, c: 'var(--mut)', f: v => nf(v), raw: ih }], { f: v => nf(v), h: 300 }) + `<div class="leg"><span><i style="background:${COL[0]}"></i>${e.c}</span><span><i style="background:var(--mut)"></i>${L('IHSG, disamakan titik awalnya', 'Market index, same starting point')}</span></div>`;
  const id = $('[data-ch]', box); if (id) charts[id.dataset.ch].full = x.map(mlab);
}
const DT = {}, wait = {}; window.IMD = (k, d) => { DT[k] = d; wait[k]?.(d) };
const detail = k => DT[k] ? Promise.resolve(DT[k]) : (detail[k] ||= new Promise((y, n) => { wait[k] = y; const s = document.createElement('script'); s.src = `data/${k}.js`; s.onerror = n; document.head.append(s) }));
async function drawFin(e) {
  let d; try { d = (await detail(e.s))[e.c] || {} } catch (x) { const f = $('#fin'); if (f) f.innerHTML = `<p class="mut">${L('Rincian laporan gagal dimuat. Muat ulang halaman.', 'Report details did not load. Refresh the page.')}</p>`; return }
  if (route().c !== e.c || !$('#fin')) return; const a = d.a || [], q = d.q || [], fb = v => { const m = Math.abs(v); return m >= 1e3 ? nf(v / 1e3, m >= 1e5 ? 0 : 1) + (lang === 'id' ? ' T' : ' tn') : nf(v, m >= 100 ? 0 : 1) + (lang === 'id' ? ' M' : ' bn') }, ql = s => L('Kuartal ', 'Q') + '', qx = s => (lang === 'id' ? 'K' : 'Q') + Math.ceil(+s.slice(5) / 3) + ' ' + s.slice(2, 4), Q8 = q.slice(-8);
  const c = [];
  if (a.length) { c.push([L('Pendapatan per tahun', 'Revenue by year'), bars(a.map(r => r[0]), a.map(r => r[3]), { f: fb })], [L('Laba bersih per tahun', 'Net profit by year'), bars(a.map(r => r[0]), a.map(r => r[4]), { f: fb })]) }
  if (Q8.length > 1) { c.push([L('Pendapatan per kuartal', 'Revenue by quarter'), bars(Q8.map(r => qx(r[0])), Q8.map(r => r[1]), { f: fb })], [L('Laba bersih per kuartal', 'Net profit by quarter'), bars(Q8.map(r => qx(r[0])), Q8.map(r => r[2]), { f: fb })]) }
  if (d.cf && !FIN(e)) { const u = d.cc === 'USD' ? v => nf(v * 1e3, Math.abs(v) >= .1 ? 0 : 1) : fb; c.push([L('Arus kas bebas per tahun', 'Free cash flow by year') + (d.cc === 'USD' ? L(', juta dolar AS', ', US$ million') : ''), bars(d.cf.map(r => r[0]), d.cf.map(r => r[2]), { f: u })]) }
  const dv = (d.dv || []).filter(r => r[0] > 2021); if (dv.length) c.push([L('Dividen per saham, menurut tahun dibayar', 'Dividends per share, by year paid'), bars(dv.map(r => r[0]), dv.map(r => r[1]), { f: v => 'Rp' + nf(v, v < 10 ? 1 : 0) })]);
  $('#fin').innerHTML = `<h2>${L('Kinerja keuangan', 'Financial results')}</h2><p class="sub">${L('Dalam rupiah. T berarti triliun, M berarti miliar.', 'In rupiah. tn is trillion, bn is billion.')}</p><div class="g2" style="margin-top:26px">${c.map(([n, x]) => `<div><h3>${n}</h3>${x}</div>`).join('')}</div>`;
  const web = /^https?:\/\/\S+$/.test(d.w || '') ? d.w : /^[\w.-]+\.\w{2,}(\/\S*)?$/.test(d.w || '') ? 'https://' + d.w : null;
  $('#prof').insertAdjacentHTML('afterbegin', `<h2>${L('Tentang perusahaan', 'About the company')}</h2><div class="g2" style="margin:14px 0 18px"><div><p>${d.d ? esc(d.d) : L('Keterangan usaha belum tersedia di BEI.', 'No business description at the exchange yet.')}</p>${d.d && lang === 'en' ? '<p class="mut sm" style="margin-top:6px">As filed with the exchange, in Indonesian.</p>' : ''}</div><table class="t"><tbody>${[[L('Nama resmi', 'Legal name'), full(e)], e.f ? [L('Nama di profil BEI', 'Name in exchange profile'), `PT ${e.f} Tbk`] : 0, [L('Subsektor', 'Subsector'), subN(e.u)], [L('Subindustri', 'Subindustry'), T([d.si?.[1], d.si?.[0]])], ok(e.b) ? [L('Papan', 'Board'), T(BO[e.b])] : 0, [L('Saham syariah', 'Sharia'), e.sy ? L('Ya', 'Yes') : L('Tidak', 'No')], e.ld ? [L('Tercatat sejak', 'Listed since'), wib(Date.parse(e.ld) / 1e3).d] : 0, web ? ['Situs', `<a href="${esc(web)}" rel="noopener nofollow">${esc(web.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>`] : 0].filter(Boolean).map(([k, v]) => `<tr><th class="mut">${k}</th><td style="white-space:normal">${/<a /.test(v) ? v : esc(v)}</td></tr>`).join('')}</tbody></table></div>`);
}

/* compare page */
const cmpKeys = () => Object.entries(G).map(([q, [n, ks]]) => [q, n, ks.filter(k => sel.some(c => ok(val(by[c], k))))]);
const bestOf = k => { const v = sel.map(c => val(by[c], k)); if (!M[k].d || v.filter(ok).length < 2) return -1; const f = v.filter(ok), b = M[k].d > 0 ? Math.max(...f) : Math.min(...f); return f.filter(x => x === b).length > 1 ? -1 : v.indexOf(b) };
const cg = () => { const s = new Set(sel.map(c => by[c].s)), i = new Set(sel.map(c => by[c].i)); return i.size === 1 && grp('i:' + [...i][0]).length >= 5 ? 'i:' + [...i][0] : s.size === 1 ? 's:' + [...s][0] : 'all' };
function verdict() {
  const by_ = new Map(), top = (k, a) => { const i = bestOf(k); if (i >= 0) by_.set(sel[i], [...(by_.get(sel[i]) || []), a(M[k].f(val(by[sel[i]], k)))]) };
  top('roe', v => L(`paling menguntungkan (ROE ${v})`, `is the most profitable (ROE ${v})`)); top('per', v => L(`paling murah dibanding labanya (PER ${v})`, `is the cheapest on earnings (P/E ${v})`)); top('gp', v => L(`labanya tumbuh paling cepat (${v})`, `is growing profit fastest (${v})`)); top('dy', v => L(`dividennya paling besar (${v})`, `pays the highest dividend (${v})`)); top('r12', v => L(`harga sahamnya paling kuat setahun terakhir (${v})`, `has the strongest one-year share price (${v})`));
  const j = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + L(' dan ', ' and ') + a.at(-1);
  return [...by_].sort((a, b) => b[1].length - a[1].length).map(([c, a]) => `<b>${c}</b> ${j(a)}.`).join(' ');
}
function cmpBody() {
  const co = sel.map(c => by[c]), g = cg(), many = sel.length > 1;
  const x = cut(U.y), ser = co.map((e, i) => { const a = (H[e.c] || []).slice(-x.length), s = a.findIndex(ok); return { n: e.c, c: COL[i], v: a.map((v, j) => ok(v) && s >= 0 ? v / a[s] * 100 : null), f: v => nf(v), s } }).filter(q => q.s >= 0);
  const gen = ['px', 'mc', 'S', 'P', 'A'];
  return `${many ? `<section class="in sec"><p class="say" style="margin:0">${verdict()}</p></section>` : ''}
<section class="in sec"><div class="tw" style="margin:0"><table class="t cmp"><thead><tr><th class="l st">${L('Pembanding: ', 'Benchmark: ')}${gname(g)}</th>${co.map(e => `<th>${idc(e)}</th>`).join('')}<th class="md2">${L('Nilai tengah', 'Middle value')}</th></tr></thead><tbody><tr class="gp"><th class="st" colspan="1">${L('Ukuran', 'Size')}</th>${co.map(() => '<td></td>').join('')}<td class="md2"></td></tr>${gen.map(k => `<tr><th class="st">${T(M[k].n)}</th>${co.map(e => `<td>${cell(e, k)}</td>`).join('')}<td class="md2">${k === 'px' ? '' : bn(med(g, k))}</td></tr>`).join('')}<tr><th class="st">${L('Skor', 'Score')}<small>${L('0 sampai 100 terhadap ', '0 to 100 against ')}${gname(g)}</small></th>${co.map(e => `<td><b>${score(e, g)?.t ?? L('t/a', 'n/a')}</b></td>`).join('')}<td class="md2"></td></tr>${cmpKeys().map(([q, n, ks]) => ks.length ? `<tr class="gp"><th class="st">${T(n)}</th>${co.map(() => '<td></td>').join('')}<td class="md2"></td></tr>` + ks.map(k => { const b = bestOf(k); return `<tr><th class="st">${T(M[k].n)}<small>${T(M[k].t)}</small></th>${co.map((e, i) => `<td${i === b ? ' class="win"' : ''}>${cell(e, k)}</td>`).join('')}<td class="md2">${ok(med(g, k)) ? M[k].f(med(g, k)) : ''}</td></tr>` }).join('') : '').join('')}</tbody></table></div><p class="sm mut" style="margin-top:12px">${L('Biru tebal menandai yang terbaik di baris itu. PER dan PBV: makin kecil makin murah.', 'Bold blue marks the best in each row. For P/E and P/B, smaller means cheaper.')}</p></section>
${ser.length ? `<section class="in sec"><div class="mh"><h2>${L('Harga saham, mulai dari 100', 'Share prices, starting at 100')}</h2><div class="seg" id="yr" role="group">${[[12, L('1 tahun', '1 year')], [36, L('3 tahun', '3 years')], [59, L('5 tahun', '5 years')]].map(([v, n]) => `<button data-y="${v}" aria-pressed="${v === U.y}">${n}</button>`).join('')}</div></div>${line(xl(x), ser, { f: v => nf(v), h: 320, base: 100 })}<div class="leg">${ser.map(q => `<span><i style="background:${q.c}"></i>${q.n}, ${spct(q.v.at(-1) - 100)}</span>`).join('')}</div></section>` : ''}
<section class="in sec"><h2>${L('Posisi masing-masing', 'Where each one stands')}</h2><p class="sub">${L('Terhadap ', 'Against ')}${gname(g)}. ${L('Kanan selalu lebih baik.', 'Right is always better.')}</p><div class="leg">${co.map((e, i) => `<span><i class="sq" style="background:${COL[i]}"></i>${e.c}</span>`).join('')}</div>${['per', 'pbv', 'roe', 'nm', 'gs', 'gp', 'dar', 'dy', 'r12'].filter(k => sel.some(c => ok(val(by[c], k)))).map(k => `<div class="ru" style="grid-template-columns:230px minmax(0,1fr)"><div class="nm"><b>${T(M[k].n)}</b><small>${T(M[k].t)}</small></div>${ruler(g, k, co.map((e, i) => ({ v: val(e, k), c: COL[i] })))}</div>`).join('')}</section>`;
}

/* routing */
function route() {
  const h = decodeURIComponent(location.hash.slice(1)), [a, b] = h.split('='), up = a.toUpperCase();
  if (by[up]) return { p: 'company', c: up }; if (a === 'banding' || a === 'compare') return { p: 'banding', l: (b || '').toUpperCase().split(',').filter(c => by[c]) }; if (/^sektor-[A-K]$/.test(a)) return { p: 'sector', k: a.slice(-1) }; if (a === 'emiten') return { p: 'emiten', f: b }; return { p: ['sektor', 'metode'].includes(a) ? a : 'home' };
}
function render(top) {
  const r = route(), m = $('#m'); document.documentElement.lang = lang; for (const k in charts) delete charts[k];
  $('#nav').innerHTML = [['emiten', L('Emiten', 'Companies')], ['sektor', L('Sektor', 'Sectors')], ['banding', L('Bandingkan', 'Compare')], ['metode', L('Metode', 'Method')]].map(([k, n]) => `<a href="#${k}"${r.p === k || r.p === 'sector' && k === 'sektor' || r.p === 'company' && k === 'emiten' ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  $$('.lng button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  search($('#hs'), { id: 'q1', ph: L('Cari kode atau nama', 'Find a code or name'), pick: e => location.hash = e.c }); $('#hs').hidden = r.p === 'home'; $('#hs').style.display = r.p === 'home' ? 'none' : '';
  $('#nav').style.marginLeft = r.p === 'home' && innerWidth > 1000 ? 'auto' : '';
  $('#f').innerHTML = `<div class="in"><div>${$('header .logo').outerHTML}<p class="sm" style="margin-top:8px">© 2026 Patriot Snark</p></div><div><p>${L('IDXMetrics adalah alat pembanding independen untuk informasi dan edukasi, bukan saran investasi. Tidak berafiliasi dengan Bursa Efek Indonesia, OJK, atau emiten mana pun.', 'IDXMetrics is an independent comparison tool for information and education, not investment advice. It is not affiliated with the Indonesia Stock Exchange, OJK or any listed company.')}</p><p>${L('Laporan: BEI dan Yahoo Finance. Harga: Yahoo Finance. ', 'Reports: Indonesia Stock Exchange and Yahoo Finance. Prices: Yahoo Finance. ')}${P ? when() + '. ' : ''}<a href="#metode">${L('Metode dan sumber', 'Method and sources')}</a></p></div></div>`;
  if (!P) { m.innerHTML = `<div class="in sec"><h1 style="font-size:28px">${L('Harga gagal dimuat', 'Prices did not load')}</h1><p class="sub">${L('Periksa koneksi internet, lalu muat ulang halaman ini.', 'Check your connection, then refresh this page.')}</p></div>`; return }
  if (r.p === 'banding') { if (location.hash.includes('=')) sel = [...new Set(r.l)].slice(0, maxSel); else if (sel.length) history.replaceState(0, '', cmpLink(sel)) }
  if (r.p === 'emiten' && r.f) { const [s, i] = r.f.split(','); F.s = SEC[s] ? s : ''; F.i = i ?? ''; F.n = 50; history.replaceState(0, '', '#emiten') }
  if (r.p === 'sector') { F.o = 'sc'; F.d = -1; F.n = 25 } else if (r.p === 'emiten' && F.o === 'sc' && !VW[F.v][1].includes('sc')) F.o = 'mc';
  if (r.p === 'company') { const e = by[r.c]; U.g = ''; document.title = `${e.c}, ${e.n} | IDXMetrics` } else document.title = 'IDXMetrics: ' + ({ home: L('bandingkan semua emiten di Bursa Efek Indonesia', 'compare every company on the Indonesia Stock Exchange'), emiten: L('semua emiten', 'all companies'), sektor: L('sektor', 'sectors'), sector: r.k && secN(r.k), banding: L('bandingkan', 'compare') + ' ' + sel.join(', '), metode: L('metode', 'method') }[r.p]);
  m.innerHTML = r.p === 'company' ? pages.company(by[r.c]) : r.p === 'sector' ? pages.sector(r.k) : pages[r.p]();
  if (r.p === 'home') { search($('#bs'), { id: 'q2', ph: L('Misalnya BBCA, Telkom, atau Indofood', 'For example BBCA, Telkom or Indofood'), pick: e => location.hash = e.c }); drawMap('ch') }
  if ($('#cs')) search($('#cs'), { id: 'q3', ph: sel.length ? L('Tambah emiten', 'Add a company') : L('Cari emiten pertama', 'Find the first company'), pick: e => { if (!sel.includes(e.c)) sel.push(e.c); location.hash = cmpLink(sel) } });
  if (r.p === 'company') { const e = by[r.c]; drawPos(e); drawPx(e); drawFin(e) }
  list(); tray(); if (top) scrollTo(0, 0);
}
addEventListener('hashchange', () => render(1));
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  if (d.l) { lang = d.l; try { localStorage.setItem('im-lang', lang) } catch (x) { } const y = scrollY; render(); scrollTo(0, y) }
  else if (d.k && t.closest('#mk')) { $$('#mk button').forEach(b => b.setAttribute('aria-pressed', b === t)); drawMap(d.k) }
  else if (d.g) { U.g = d.g; U.gt = d.g[0] === 'a' ? 'all' : d.g[0]; drawPos(by[route().c]) }
  else if (d.y) { U.y = +d.y; const y = scrollY; route().p === 'company' ? drawPx(by[route().c]) : (render(), scrollTo(0, y)) }
  else if (d.v) { F.v = d.v; if (!VW[F.v][1].includes(F.o)) { F.o = 'mc'; F.d = -1; if (!VW[F.v][1].includes('mc')) F.o = VW[F.v][1][0] } $$('#vw button').forEach(b => b.setAttribute('aria-pressed', b === t)); list() }
  else if (d.o) { if (F.o === d.o) F.d *= -1; else { F.o = d.o; F.d = M[d.o].d < 0 ? 1 : -1 } const s = $('#tb .tw').scrollLeft; list(); $('#tb .tw').scrollLeft = s; $(`#tb [data-o=${d.o}]`)?.focus() }
  else if (t.id === 'more') { F.n += 100; list() }
  else if (d.rm) { sel = sel.filter(c => c !== d.rm); sel.length ? location.hash = cmpLink(sel) : (history.pushState(0, '', '#banding'), render()) }
  else if (t.id === 'clr') { sel = []; $$('[data-pick]').forEach(x => x.checked = false); tray() }
  else if (d.rep) { const o = t.textContent; t.disabled = true; t.textContent = L('Menyiapkan…', 'Preparing…'); try { await report(d.rep) } catch (x) { console.error(x); t.textContent = L('Gagal, coba lagi', 'Failed, try again'); t.disabled = false; return } t.textContent = o; t.disabled = false }
});
document.addEventListener('change', e => {
  const d = e.target.dataset; if (d.f) { F[d.f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; F.n = 50; if (d.f === 's') { F.i = ''; $('[data-f=i]').innerHTML = indOpts(F.s).map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('') } list() }
  else if (d.pick) { if (e.target.checked) { if (sel.length >= maxSel) { e.target.checked = false; const t = $('.tray'); if (t) t.title = ''; alert(L('Paling banyak lima emiten.', 'Five companies at most.')); return } sel.push(d.pick) } else sel = sel.filter(c => c !== d.pick); tray() }
});
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const b = $('#mk [aria-pressed=true]'); if (b) drawMap(b.dataset.k) }, 200) });

async function load() {
  const j = async u => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw u; return r.json() };
  const [p, h] = await Promise.all([j('prices.json'), j('history.json')]); p.stale = '2026-03-31'; P = p; H = h; join();
}
/* report.js arrives only when someone downloads */
const script = u => script[u] ||= new Promise((y, n) => { const s = document.createElement('script'); s.src = u; s.onload = y; s.onerror = () => { delete script[u]; n(u) }; document.head.append(s) });
async function report(w) { await script('report.js'); if (w[0] === 'p') await script('lib/jspdf.umd.min.js'); return makeReport(w) }
load().catch(e => console.error(e)).finally(() => render());
document.addEventListener('visibilitychange', () => { if (!document.hidden && P && Date.now() / 1e3 - (load.t || 0) > 1800) { load.t = Date.now() / 1e3; const o = P.fetched; load().then(() => { if (P.fetched !== o && !document.activeElement?.matches('input')) { const y = scrollY; render(); scrollTo(0, y) } }).catch(() => { }) } }); load.t = Date.now() / 1e3;

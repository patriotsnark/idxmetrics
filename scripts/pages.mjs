/* Writes a real page for every company, sector, list, and popular comparison, plus sitemap.xml.
   The pages come from app.js itself, so scores and fair values are always the same as on the site.
   Usage: node scripts/pages.mjs _site https://patriotsnark.github.io/idxmetrics */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
const [out, base] = [process.argv[2], process.argv[3].replace(/\/+$/, '')], rd = f => fs.readFileSync(path.join(out, f), 'utf8');

/* just enough of a browser for app.js to build its pages */
const els = {}, el = () => new Proxy({ dataset: {}, style: {}, innerHTML: '', added: '', classList: { toggle() { }, add() { }, remove() { }, contains() { return false } }, clientWidth: 1100, offsetLeft: 0, hidden: false, isConnected: false, querySelector: () => null, querySelectorAll: () => [], setAttribute() { }, getAttribute: () => null, addEventListener() { }, append() { }, insertAdjacentHTML(p, h) { this.added += h }, closest: () => null }, {});
const document = { querySelector: s => els[s] || null, querySelectorAll: () => [], addEventListener() { }, createElement: el, body: el(), head: el(), documentElement: el() };
const win = { document, addEventListener() { }, location: { href: 'about:blank', hash: '', pathname: '/', search: '' }, history: { replaceState() { }, pushState() { } }, MutationObserver: class { observe() { } }, URL, URLSearchParams, console, setTimeout, clearTimeout, innerWidth: 1280, scrollTo() { }, matchMedia: () => ({ matches: false, addEventListener() { } }), fetch: async u => ({ ok: true, json: async () => JSON.parse(rd(u)) }) };
win.window = win.self = win.globalThis = win; vm.createContext(win);
const run = (f, s = rd(f)) => vm.runInContext(s, win, { filename: f });
['config.js', 'data/core.js', 'data/fair.js'].forEach(f => run(f));
const src = rd('app.js'), cut = src.indexOf('relink(document.body);\nload()'); if (cut < 0) throw Error('start of app.js not found');
run('app.js', src.slice(0, cut) + `
window.X = { load, pages, about, link, navBar, footer, list, ktab, drawPos, D, SEC, by, PAIRS, F, K, U, T, L, secN, indN, subN, full, wib, esc, BO, FIN, bn, nf, ok, rp, logo, DT, get P() { return P }, setSel: a => sel = a };`);
const X = win.X; await X.load(); for (const [k] of X.D.sec) run(`data/${k}.js`);

const { by, esc, L } = X, tpl = rd('index.html'), date = new Date((X.P.index[2] + 7 * 3600) * 1e3).toISOString().slice(0, 10);
const css = tpl.match(/<style>([\s\S]*?)<\/style>/)[1], ver = tpl.match(/app\.js(\?v=\w+)/)?.[1] || ''; fs.writeFileSync(path.join(out, 'style.css'), css);
const logoHtml = tpl.match(/<a class="logo"[\s\S]*?<\/a>/)[0];
const fill = (h, id, inner) => h.replace(new RegExp(`(<div id="${id}"[^>]*>)(</div>)`), (_, a, b) => a + inner + b);
const attr = s => esc(s.replace(/<[^>]+>/g, '')), links = h => h.replace(/href="#([^"]*)"/g, (_, x) => `href="${X.link(x) || './'}"`);
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const made = [];

function write(url, r, body, crumb, inline) {
  const [t, d] = X.about(r), full = `${base}/${url}`, nav = X.navBar(r);
  let h = tpl.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${attr(t)}</title>`).replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${attr(d)}"><link rel="canonical" href="${full}">`)
    .replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + attr(t)).replace(/(<meta property="og:description" content=")[^"]*/, (_, a) => a + attr(d)).replace(/(<meta property="og:url" content=")[^"]*/, (_, a) => a + full)
    .replace('<nav id="nav"></nav>', () => `<nav id="nav">${nav}</nav>`).replace(/<main id="m">[\s\S]*?<\/main>/, () => `<main id="m">${body}</main>`).replace('<footer id="f"></footer>', () => `<footer id="f">${X.footer(logoHtml)}</footer>`);
  const data = r.p === 'home' ? { '@context': 'https://schema.org', '@type': 'WebSite', name: 'IDXMetrics', url: base + '/', inLanguage: ['id', 'en'], publisher: { '@type': 'Organization', name: 'Patriot Snark', url: new URL('/', base).href } }
    : { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['IDXMetrics', ''], ...crumb].map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${base}/${u}` })) };
  h = h.replace('</head>', () => ld(data) + '\n</head>'); if (!inline) h = h.replace(/<style>[\s\S]*?<\/style>/, () => `<link rel="stylesheet" href="style.css${ver}">`);
  const f = path.join(out, url, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, links(h)); if (url !== null) made.push(url);
}
const rows = co => `<div class="tw"><table class="t"><thead><tr>${['Emiten', 'Sektor', 'Harga', 'Kapitalisasi Pasar'].map((x, i) => `<th${i < 2 ? ' class="l"' : ''}><span>${x}</span></th>`).join('')}</tr></thead><tbody>${[...co].sort((a, b) => (b.mc || 0) - (a.mc || 0)).map(e => `<tr><td class="l"><a href="#${e.c}"><b>${e.c}</b> ${esc(e.n)}</a></td><td class="l">${X.secN(e.s)}</td><td>${X.ok(e.px) ? X.rp(e.px) : ''}</td><td>${X.bn(e.mc) || ''}</td></tr>`).join('')}</tbody></table></div>`;
const table = h => { els['#kt'] = el(); els['#kt'].dataset.k = h.match(/id="kt" data-k="(\w+)"/)[1]; X.ktab(); const x = els['#kt'].innerHTML; delete els['#kt']; return fill(h, 'kt', x) };

write('', { p: 'home' }, X.pages.home(), [], true);
write('emiten/', { p: 'emiten' }, fill(X.pages.emiten(), 'tb', rows(X.D.co)), [['Daftar Emiten', 'emiten/']]);
write('sektor/', { p: 'sektor' }, X.pages.sektor(), [['Sektor', 'sektor/']]);
write('skor/', { p: 'skor' }, table(X.pages.skor()), [['Skor', 'skor/']]);
write('penilaian/', { p: 'penilaian' }, table(X.pages.penilaian()), [['Penilaian Saham', 'penilaian/']]);
write('metodologi/', { p: 'metode' }, X.pages.metode(), [['Metodologi', 'metodologi/']]);
write('kontak/', { p: 'kontak' }, X.pages.kontak(), [['Kontak Kami', 'kontak/']]);
const cmpList = `<section class="in sec"><h2>Perbandingan Populer</h2><p>${X.PAIRS.map(p => `<a href="${X.link('banding=' + p.split('-'))}">${p.split('-').join(' vs. ')}</a>`).join('; ')}</p></section>`;
X.setSel([]); write('bandingkan/', { p: 'banding', l: [] }, X.pages.banding() + cmpList, [['Bandingkan', 'bandingkan/']]);
for (const p of X.PAIRS) { const l = p.split('-'); X.setSel(l); write(`bandingkan/${p.toLowerCase()}/`, { p: 'banding', l }, X.pages.banding(), [['Bandingkan', 'bandingkan/'], [l.join(' vs. '), `bandingkan/${p.toLowerCase()}/`]]) } X.setSel([]);
for (const [k] of X.D.sec) { const u = X.link('sektor-' + k); write(u, { p: 'sector', k }, fill(X.pages.sector(k), 'tb', rows(X.SEC[k].co)), [['Sektor', 'sektor/'], [X.secN(k), u]]) }
for (const e of X.D.co) {
  const u = X.link(e.c), d = X.DT[e.s]?.[e.c] || {}; X.U.g = ''; let h = X.pages.company(e);
  els['#pos'] = el(); X.drawPos(e); h = fill(h, 'pos', els['#pos'].innerHTML); delete els['#pos'];
  const yr = d.a || [], fin = yr.length ? `<h2>Kinerja Keuangan</h2><p class="sub">Dalam miliar rupiah</p><div class="tw"><table class="t"><thead><tr><th class="l"><span>Tahun</span></th><th><span>Pendapatan</span></th><th><span>Laba Bersih</span></th></tr></thead><tbody>${yr.map(r => `<tr><td class="l">${r[0]}</td><td>${X.ok(r[3]) ? X.nf(r[3], 0) : 'N/A'}</td><td>${X.ok(r[4]) ? X.nf(r[4], 0) : 'N/A'}</td></tr>`).join('')}</tbody></table></div>` : '';
  h = h.replace(/(<section class="in sec" id="fin">)[\s\S]*?(<\/section>)/, (_, a, b) => a + fin + b)
    .replace('<section class="in sec" id="prof">', x => `${x}<h2>Profil Perusahaan</h2><p>${esc(X.full(e))} (${e.c}) tercatat di Bursa Efek Indonesia${e.ld ? ' sejak ' + X.wib(Date.parse(e.ld) / 1e3).d : ''}, sektor ${X.secN(e.s)}, industri ${X.indN(e.i)}.${d.d ? ' ' + esc(d.d) : ''}</p>`);
  write(u, { p: 'company', c: e.c }, h, [['Emiten', 'emiten/'], [e.c, u]]);
}
/* old or mistyped addresses */
fs.writeFileSync(path.join(out, '404.html'), rd('emiten/index.html').replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">').replace(/<title>[\s\S]*?<\/title>/, '<title>Halaman Tidak Ditemukan | IDXMetrics</title>').replace(/<main id="m">[\s\S]*?<\/main>/, '<main id="m"><section class="in sec"><h1>Halaman Tidak Ditemukan</h1><p class="sub"><a href="emiten/">Lihat daftar emiten</a></p></section></main>').replace(/<script (?:src|type)[\s\S]*?<\/script>/g, ''));
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${made.map(u => `<url><loc>${base}/${u}</loc>${/^(metodologi|kontak)/.test(u) ? '' : `<lastmod>${date}</lastmod>`}</url>`).join('\n')}\n</urlset>\n`);
console.log(`${made.length} pages`);

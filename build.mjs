// Draws the profile pictures and writes README.md. No packages needed.
//   node build.mjs           use the saved data.json
//   node build.mjs --fetch   read fresh numbers from GitHub first
// It only asks for what a logged-out visitor can see, so private work never appears.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import cfg from './config.mjs';

const at = (p) => new URL(p, import.meta.url);
const INK = '#0c1220', LINE = '#1f2a40', TEXT = '#eef2fa', MUTED = '#a3b0ca';
const C = { teal: '#1fa3b3', amber: '#d08f1c', blue: '#4c84f0', rose: '#d9607f', other: '#5b6881' };
const BRIGHT = { teal: '#5cc8d4', amber: '#f2b544', blue: '#7fa8ff', rose: '#f08ba3' };
const HEAT = ['#182238', '#14505e', '#1b7888', '#35a9b9', '#97e4ec'];
const LANG = { Python: 'teal', Java: 'amber', Kotlin: 'rose', TypeScript: 'blue' };

// ---------- data ----------
async function fetchData() {
  const headers = { 'User-Agent': 'profile-readme' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const api = async (path) => {
    const r = await fetch(`https://api.github.com${path}`, { headers });
    if (!r.ok) throw new Error(`GitHub answered ${r.status} for ${path}`);
    return r.json();
  };
  const all = [];
  for (let page = 1; ; page++) {
    const list = await api(`/users/${cfg.user}/repos?type=owner&per_page=100&page=${page}`);
    all.push(...list);
    if (list.length < 100) break;
  }
  const repos = all.filter((r) => !r.private && !r.fork && r.name !== cfg.user);
  const languages = {};
  for (const r of repos)
    for (const [k, v] of Object.entries(await api(`/repos/${cfg.user}/${r.name}/languages`))) languages[k] = (languages[k] || 0) + v;

  // The public contribution page, read without signing in.
  const page = await fetch(`https://github.com/users/${cfg.user}/contributions`, { headers: { 'User-Agent': 'profile-readme' } });
  if (!page.ok) throw new Error(`GitHub answered ${page.status} for the contribution page`);
  const html = await page.text();
  const dateOf = Object.fromEntries([...html.matchAll(/data-date="([^"]+)" id="([^"]+)"/g)].map((m) => [m[2], m[1]]));
  const days = {};
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]+)"[^>]*>([^<]*)</g))
    if (dateOf[m[1]]) days[dateOf[m[1]]] = Number((m[2].match(/^([\d,]+) contrib/)?.[1] || '0').replace(/,/g, ''));
  if (Object.keys(days).length < 300) throw new Error('The contribution page has changed; keeping the old numbers');
  return {
    updated: new Date().toISOString().slice(0, 10),
    repos: repos.map((r) => ({ name: r.name, language: r.language })),
    languages,
    days: Object.fromEntries(Object.entries(days).sort()),
  };
}

if (process.argv.includes('--fetch')) writeFileSync(at('data.json'), JSON.stringify(await fetchData(), null, 1) + '\n');
const data = JSON.parse(readFileSync(at('data.json'), 'utf8'));
for (const p of cfg.projects) if (!data.repos.some((r) => r.name === p.repo)) throw new Error(`${p.repo} is not a public repository`);

// ---------- drawing helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n1 = (x) => Math.round(x * 10) / 10;
const font = (f) => readFileSync(at(`fonts/${f}`)).toString('base64');
const FACE = {
  sans: `@font-face{font-family:G;font-weight:100 900;src:url(data:font/woff2;base64,${font('geist-latin.woff2')}) format('woff2')}`,
  mono: `@font-face{font-family:M;font-weight:100 900;src:url(data:font/woff2;base64,${font('geist-mono-latin.woff2')}) format('woff2')}`,
};
const SANS = "G,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif", MONO = 'M,ui-monospace,Menlo,Consolas,monospace';
const text = (x, y, s, { size = 14, fill = TEXT, weight = 400, anchor, mono, cls, style } = {}) =>
  `<text x="${n1(x)}" y="${n1(y)}" font-size="${size}" fill="${fill}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${anchor ? ` text-anchor="${anchor}"` : ''}${mono ? ' class="m' + (cls ? ' ' + cls : '') + '"' : cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''} xml:space="preserve">${s}</text>`;
const wrap = (s, max) => s.split(' ').reduce((l, w) => {
  if (l.length && (l.at(-1) + ' ' + w).length <= max) l[l.length - 1] += ' ' + w; else l.push(w);
  return l;
}, []);

// gap: empty space under the panel, for pictures that sit in rows
function svg(file, w, h, title, faces, css, body, gap = 0) {
  writeFileSync(at(`assets/${file}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${n1(h + gap)}" viewBox="0 0 ${w} ${n1(h + gap)}" role="img" aria-label="${esc(title)}">
<style>${faces.map((f) => FACE[f]).join('')}text{font-family:${SANS}}.m{font-family:${MONO}}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
<rect x=".5" y=".5" width="${w - 1}" height="${n1(h - 1)}" rx="8" fill="${INK}" stroke="${LINE}"/>
${body}
</svg>
`);
}

// ---------- 1. the start-up log ----------
const GLYPH = {
  P: [' ____  ', '|  _ \\ ', '| |_) |', '|  __/ ', '|_|    '],
  A: ['    _    ', '   / \\   ', '  / _ \\  ', ' / ___ \\ ', '/_/   \\_\\'],
  W: ['__        __', '\\ \\      / /', ' \\ \\ /\\ / / ', '  \\ V  V /  ', '   \\_/\\_/   '],
  N: [' _   _ ', '| \\ | |', '|  \\| |', '| |\\  |', '|_| \\_|'],
};
const word = (w) => [0, 1, 2, 3, 4].map((r) => [...w].map((c) => GLYPH[c][r]).join(' '));

const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function banner(rows, x, y, size) {
  const adv = size * 0.6;
  let out = '';
  for (let c = 0; c < rows[0].length; c++) {
    const col = rows.map((r, i) => (r[c] === ' ' ? '' : `<tspan x="${n1(x + c * adv)}" y="${n1(y + i * size * 1.16)}">${esc(r[c])}</tspan>`)).join('');
    if (col) out += `<text class="m b" font-size="${size}" font-weight="700" fill="${mix(BRIGHT.amber, BRIGHT.rose, c / rows[0].length)}" style="animation-delay:${(c * 0.028).toFixed(2)}s">${col}</text>`;
  }
  return out;
}

const now = new Date(data.updated);
const [sy, sm] = cfg.careerStart.split('-').map(Number);
const years = (Math.floor(((now.getUTCFullYear() - sy) * 12 + now.getUTCMonth() + 1 - sm) / 1.2) / 10).toFixed(1);
const mcp = data.repos.filter((r) => r.name.endsWith('-mcp')).length;
const month = data.updated.slice(0, 7);
const log = [
  ...cfg.career,
  { when: month, tag: 'github', color: 'blue', text: `${data.repos.length} public projects, ${mcp} of them MCP servers` },
  { when: month, tag: 'main', color: 'rose', text: `Started ${cfg.name.replace(' ', '')} in ${years} years`, last: true },
];

// The portrait: small coloured squares that arrive in twelve waves.
const face = JSON.parse(readFileSync(at('portrait.json'), 'utf8'));
function portrait(x, y, size) {
  const waves = Array.from({ length: 12 }, () => ({}));
  for (const [color, cells] of Object.entries(face.cells))
    for (const [cx, cy] of cells) ((waves[(cx * 7 + cy * 13 + cx * cy * 5) % 12][color] ||= [])).push(`M${cx} ${cy}h.88v.88h-.88z`);
  return `<g transform="translate(${x} ${y}) scale(${(size / face.size).toFixed(4)})">` + waves.map((w, i) =>
    `<g class="b" style="animation-delay:${(i * 0.11).toFixed(2)}s">${Object.entries(w).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')}</g>`).join('') + '</g>';
}

function hero(mobile) {
  const W = mobile ? 380 : 840, P = mobile ? 20 : 28;
  const rows = word(cfg.name.split(' ')[0].toUpperCase());
  const css = '.b{animation:on .3s both}.l{animation:on .01s both}.c{animation:blink 1.1s steps(1) 4.4s infinite}@keyframes on{from{opacity:0}}@keyframes blink{50%{opacity:0}}';
  let body = '', y;
  if (mobile) {
    const s = (W - 2 * P) / (rows[0].length * 0.6);
    body += banner(rows, P, 40, s);
    y = 40 + s * 4.7 + 22;
    const rx = P + 136;
    body += portrait(P, y, 120) + text(rx, y + 32, cfg.name, { size: 22, weight: 700 });
    wrap(cfg.role, 22).forEach((l, i) => { body += text(rx, y + 58 + i * 21, l, { size: 16 }); });
    body += text(rx, y + 104, cfg.place, { size: 14, fill: MUTED });
    y += 158;
  } else {
    const s = 16, rx = P + 210 + 34;
    body += portrait(P, 28, 210) + banner(rows, rx, 54, s);
    body += text(rx, 166, cfg.name, { size: 28, weight: 700 }) + text(rx, 196, cfg.role, { size: 18 }) + text(rx, 221, cfg.place, { size: 15, fill: MUTED });
    y = 280;
  }
  log.forEach((e, i) => {
    const o = { mono: true, cls: 'l', size: 13, style: `animation-delay:${(1.6 + i * 0.42).toFixed(2)}s` };
    const msg = { ...o, fill: TEXT, weight: e.last ? 700 : 400 };
    let end;
    if (mobile) {
      body += text(P, y, `<tspan fill="${MUTED}">${e.when}</tspan>  <tspan fill="${BRIGHT[e.color]}">${e.tag}</tspan>`, o);
      const lines = wrap(e.text, 43);
      lines.forEach((l, k) => { y += 19; body += text(P, y, esc(l), msg); });
      end = P + lines.at(-1).length * 7.8;
      if (!e.last) y += 28;
    } else {
      body += text(P, y, `<tspan fill="${MUTED}">${e.when}  INFO</tspan>  <tspan fill="${BRIGHT[e.color]}">${e.tag.padEnd(9)}</tspan>`, o) + text(P + 26 * 7.8, y, esc(e.text), msg);
      end = P + (26 + e.text.length) * 7.8;
      if (!e.last) y += 25;
    }
    if (e.last) body += `<g class="l" style="animation-delay:${(1.6 + i * 0.42).toFixed(2)}s"><rect class="c" x="${n1(end + 5)}" y="${n1(y - 11)}" width="8" height="14" fill="${BRIGHT.rose}"/></g>`;
  });
  svg(mobile ? 'start-mobile' : 'start', W, y + 28, heroAlt, ['sans', 'mono'], css, body);
}
const heroAlt = `${cfg.name}. ${cfg.role}, ${cfg.place}. ` + log.map((e) => `${e.when}: ${e.text}.`).join(' ');

// ---------- the way to the portfolio site ----------
const site = cfg.portfolio.url.replace('https://', '');
const portfolioAlt = `${cfg.portfolio.title}: ${cfg.portfolio.text}. ${site}`;
function portfolio(mobile) {
  const W = mobile ? 380 : 840, P = mobile ? 20 : 28, H = mobile ? 146 : 104;
  const bw = mobile ? W - 2 * P : 262, bx = W - P - bw, by = mobile ? 82 : 30;
  let body = text(P, mobile ? 40 : 48, cfg.portfolio.title, { size: 22, weight: 700 });
  body += text(P, mobile ? 63 : 75, cfg.portfolio.text, { size: mobile ? 14 : 15, fill: MUTED });
  body += `<rect x="${bx}" y="${by}" width="${bw}" height="44" rx="6" fill="${BRIGHT.amber}"/>` + text(bx + bw / 2, by + 28, site, { size: 16, weight: 600, fill: INK, anchor: 'middle' });
  svg(mobile ? 'portfolio-mobile' : 'portfolio', W, H, portfolioAlt, ['sans'], '', body);
}

// ---------- 2. the stack ----------
const stackAlt = 'What I work with. ' + cfg.stack.map((g) => `${g.name}: ${g.skills.join(', ')}.`).join(' ');
function stack(mobile) {
  const css = '.p{stroke-dasharray:14 600;animation:run 6s linear infinite}@keyframes run{from{stroke-dashoffset:14}to{stroke-dashoffset:-600}}';
  let body = '';
  const wire = (d, color, delay) =>
    `<path d="${d}" fill="none" stroke="${C[color]}" stroke-opacity=".45" stroke-width="1.5"/><path class="p" d="${d}" fill="none" stroke="${BRIGHT[color]}" stroke-width="2.5" stroke-linecap="round" stroke-dashoffset="14" style="animation-delay:${delay}s"/>`;
  if (mobile) {
    const W = 380;
    let y = 38;
    body += text(20, y, 'What I work with', { size: 18, weight: 600 });
    y += 36;
    cfg.stack.forEach((g, i) => {
      const lines = wrap(g.skills.map((s) => s.replace(/ /g, '\u00a0')).join(',  '), 42);
      const h = 24 + lines.length * 21;
      body += wire(`M26 ${y}V${y + h - 14}`, g.color, i * 0.8) + `<circle cx="26" cy="${y - 5}" r="6" fill="${BRIGHT[g.color]}"/>`;
      body += text(46, y, g.name, { size: 15, weight: 600 });
      lines.forEach((l, k) => { body += text(46, y + 23 + k * 21, esc(l), { size: 14, fill: MUTED }); });
      y += h + 18;
    });
    return svg('stack-mobile', W, y - 4, stackAlt, ['sans'], css, body);
  }
  const W = 840, H = 372, cx = W / 2, cy = 206, gap = 25;
  body += text(28, 42, 'What I work with', { size: 18, weight: 600 });
  let labels = '';
  cfg.stack.forEach((g, i) => {
    const dir = i % 2 ? 1 : -1, hy = i < 2 ? 128 : 284;
    const hx = cx + dir * 128, sx = cx + dir * 232;
    g.skills.forEach((s, k) => {
      const y = hy + (k - (g.skills.length - 1) / 2) * gap;
      const mx = (hx + sx) / 2;
      body += wire(`M${cx} ${cy}C${cx + dir * 60} ${cy} ${hx - dir * 60} ${hy} ${hx} ${hy}C${mx} ${hy} ${mx} ${n1(y)} ${sx} ${n1(y)}`, g.color, n1(i * 0.7 + k * 1.1));
      labels += `<circle cx="${sx}" cy="${n1(y)}" r="4" fill="${BRIGHT[g.color]}"/>` + text(sx + dir * 14, y + 5, esc(s), { size: 15, anchor: dir < 0 ? 'end' : undefined });
    });
    labels += `<circle cx="${hx}" cy="${hy}" r="8" fill="${BRIGHT[g.color]}" stroke="${INK}" stroke-width="3"/>`;
    labels += i < 2 ? text(hx, hy - 20, g.name, { size: 15, weight: 600, anchor: 'middle' }) : text(hx + dir * 14, hy + 34, g.name, { size: 15, weight: 600, anchor: dir > 0 ? 'end' : undefined });
  });
  labels += `<circle cx="${cx}" cy="${cy}" r="30" fill="${INK}" stroke="${BRIGHT.amber}" stroke-width="2"/>` + text(cx, cy + 6, cfg.name.split(' ').map((w) => w[0]).join(''), { size: 18, weight: 700, anchor: 'middle' });
  svg('stack', W, H, stackAlt, ['sans'], css, body + labels);
}

// ---------- 3. activity ----------
const WEEKS = 26;
const dates = Object.keys(data.days).sort();
const lastSunday = new Date(dates.at(-1)); lastSunday.setUTCDate(lastSunday.getUTCDate() - lastSunday.getUTCDay());
const start = new Date(lastSunday); start.setUTCDate(start.getUTCDate() - (WEEKS - 1) * 7);
const shown = dates.filter((d) => new Date(d) >= start);
const total = shown.reduce((a, d) => a + data.days[d], 0), active = shown.filter((d) => data.days[d]).length;
const bytes = Object.values(data.languages).reduce((a, b) => a + b, 0);
const langs = Object.entries(LANG).map(([name, color]) => ({ name, color, share: (data.languages[name] || 0) / bytes })).sort((a, b) => b.share - a.share);
langs.push({ name: 'Other', color: 'other', share: 1 - langs.reduce((a, l) => a + l.share, 0) });
const pct = (s) => (s < 0.01 ? 'under 1%' : Math.round(s * 100) + '%');
const activityAlt = `Public activity in the last six months: ${total} contributions on ${active} days. Code by language: ${langs.map((l) => `${l.name} ${pct(l.share)}`).join(', ')}.`;

function activity(mobile) {
  const W = mobile ? 380 : 840, P = mobile ? 20 : 28, step = mobile ? 13 : 20, cell = step - (mobile ? 2 : 3);
  const css = '.w{animation:on .4s both}@keyframes on{from{opacity:.15}}';
  let body = text(P, mobile ? 38 : 42, 'Public activity, last six months', { size: 18, weight: 600 });
  const top = mobile ? 74 : 86, left = mobile ? P + 1 : P;
  let lastMonth = -1, lastX = -99;
  for (let w = 0; w < WEEKS; w++) {
    let col = '';
    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setUTCDate(day.getUTCDate() + w * 7 + d);
      const key = day.toISOString().slice(0, 10), n = data.days[key];
      if (n === undefined) continue;
      if (d === 0 && day.getUTCMonth() !== lastMonth) {
        lastMonth = day.getUTCMonth();
        const x = left + w * step;
        if (w === 0 && day.getUTCDate() > 21) { /* the next month starts too close to label this one */ }
        else if (x - lastX > 30) { body += text(x, top - 9, day.toLocaleString('en', { month: 'short', timeZone: 'UTC' }), { size: 12, fill: MUTED }); lastX = x; }
      }
      const level = n === 0 ? 0 : n < 3 ? 1 : n < 7 ? 2 : n < 15 ? 3 : 4;
      col += `<rect x="${left + w * step}" y="${top + d * step}" width="${cell}" height="${cell}" rx="2" fill="${HEAT[level]}"/>`;
    }
    body += `<g class="w" style="animation-delay:${(w * 0.05).toFixed(2)}s">${col}</g>`;
  }
  let y = top + 7 * step + 16;
  const key = left;
  body += text(key, y + 2, 'Fewer', { size: 12, fill: MUTED });
  HEAT.forEach((c, i) => { body += `<rect x="${key + 40 + i * 15}" y="${y - 9}" width="12" height="12" rx="2" fill="${c}"/>`; });
  body += text(key + 122, y + 2, 'More in a day', { size: 12, fill: MUTED });
  const facts = [[total, 'contributions'], [active, 'active days'], [data.repos.length, 'public projects']];
  if (mobile) {
    y += 38;
    facts.forEach(([n, l], i) => { body += text(P + [0, 128, 232][i], y, n, { size: 22, weight: 600 }) + text(P + [0, 128, 232][i], y + 19, l, { size: 13, fill: MUTED }); });
    y += 56;
  } else {
    facts.forEach(([n, l], i) => { body += text(660, top + 16 + i * 50, n, { size: 24, weight: 600, anchor: 'end' }) + text(672, top + 16 + i * 50, l, { size: 15, fill: MUTED }); });
    y += 46;
  }
  body += text(P, y, 'Code by language', { size: 15, weight: 600 });
  y += 14;
  const full = W - 2 * P - 2 * (langs.length - 1);
  let x = P;
  langs.forEach((l) => { const w = Math.max(2, l.share * full); body += `<rect x="${n1(x)}" y="${y}" width="${n1(w)}" height="12" rx="2" fill="${C[l.color]}"/>`; x += w + 2; });
  y += 36;
  langs.forEach((l, i) => {
    const lx = mobile ? P + (i % 2) * 170 : P + i * 150, ly = mobile ? y + Math.floor(i / 2) * 24 : y;
    body += `<circle cx="${lx + 5}" cy="${ly - 5}" r="5" fill="${C[l.color]}"/>` + text(lx + 17, ly, `${l.name} <tspan fill="${MUTED}">${pct(l.share)}</tspan>`, { size: 14 });
  });
  if (mobile) y += Math.floor((langs.length - 1) / 2) * 24;
  svg(mobile ? 'activity-mobile' : 'activity', W, y + 26, activityAlt, ['sans'], css, body);
}

// ---------- 4. projects ----------
function project(p) {
  const lang = data.repos.find((r) => r.name === p.repo).language;
  let body = text(22, 38, p.repo, { size: 17, weight: 600, fill: BRIGHT[LANG[lang]] || TEXT });
  const lines = wrap(p.text, 49);
  if (lines.length > 2) throw new Error(`Description of ${p.repo} is too long for its card`);
  lines.forEach((l, i) => { body += text(22, 66 + i * 21, esc(l), { size: 14.5 }); });
  body += `<circle cx="27" cy="117" r="5" fill="${C[LANG[lang]] || C.other}"/>` + text(39, 122, lang, { size: 13, fill: MUTED });
  svg(`project-${p.repo}`, 416, 144, `${p.repo}: ${p.text} ${lang}.`, ['sans'], '', body, 14);
}

mkdirSync(at('assets/'), { recursive: true });
for (const m of [false, true]) { hero(m); portfolio(m); stack(m); activity(m); }
cfg.projects.forEach(project);

// ---------- README ----------
// The project cards are 412 px so two still fit side by side in a 1280 px window.
// "justify" pushes each pair to both edges; the last pair needs the activity
// picture after it in the same paragraph, because a final line is not stretched.
// 846 px is the full width of the README box on a computer.
const picture = (f, alt) => `<picture>
    <source media="(max-width: 600px)" srcset="assets/${f}-mobile.svg">
    <img src="assets/${f}.svg" width="846" alt="${esc(alt)}">
  </picture>`;
const wide = (f, alt) => `<p>
  ${picture(f, alt)}
</p>`;
const gh = `https://github.com/${cfg.user}`;
writeFileSync(at('README.md'), `${wide('start', heroAlt)}

<p>
  <a href="${cfg.portfolio.url}">${picture('portfolio', portfolioAlt)}</a>
</p>

${wide('stack', stackAlt)}

<p align="justify">
${cfg.projects.map((p) => `  <a href="${gh}/${p.repo}"><img src="assets/project-${p.repo}.svg" width="412" alt="${esc(`${p.repo}: ${p.text}`)}"></a>`).join('\n')}
  ${picture('activity', activityAlt)}
</p>

<p>
  <a href="${gh}?tab=repositories">See all my public projects</a> or <a href="${cfg.linkedin}">connect with me on LinkedIn</a>.
</p>
`);
console.log(`Built from ${data.repos.length} public repositories, numbers of ${data.updated}: ${total} contributions on ${active} days, ${mcp} MCP servers, ${years} years.`);

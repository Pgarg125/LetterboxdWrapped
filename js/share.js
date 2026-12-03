// Draws a 1080x1920 story card: a strip of 35mm film with the year inside it.
import { posterUrl } from './tmdb.js';

const C = { bg: '#12110f', frame: '#1c1a18', raised: '#262421', text: '#efe9de', text2: '#aaa398', muted: '#8a847a', amber: '#e8a33d' };
const DISPLAY = '"Big Shoulders Display", "Oswald", "Arial Narrow", sans-serif';
const SANS = '"Instrument Sans", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

export const canShareFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }); } catch { return false; }
};

const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const stars = r => (r == null ? '' : '★'.repeat(Math.floor(r)) + (r % 1 ? '½' : ''));

function loadImg(src) {
  return new Promise(res => {
    if (!src) return res(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

function wrap(g, text, maxW) {
  const words = text.split(' '), out = [];
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export async function drawCard(s, { images = true } = {}) {
  await document.fonts.ready;
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);

  // Film edges with perforations
  g.fillStyle = C.frame;
  g.fillRect(0, 0, 96, H); g.fillRect(W - 96, 0, 96, H);
  g.fillStyle = C.bg;
  for (let y = 28; y < H; y += 72) { rr(g, 30, y, 36, 44, 8); g.fill(); rr(g, W - 66, y, 36, 44, 8); g.fill(); }

  const L = 152, R = W - 152, CW = R - L;
  let y = 196;

  g.fillStyle = C.muted; g.font = `400 30px ${MONO}`; g.textBaseline = 'alphabetic';
  const who = s.username ? `@${s.username}` : 'My diary';
  g.fillText(`${who} · ${s.period === 'all' ? 'all time' : s.period}`, L, y);
  g.textAlign = 'right'; g.fillText('Wrapped+', R, y); g.textAlign = 'left';

  y += 112;
  g.fillStyle = C.text2; g.font = `400 40px ${SANS}`;
  g.fillText('My taste, in one line', L, y);

  // Archetype
  const [adj, ...rest] = s.archetype.title.replace(/^The /, '').split(' ');
  g.font = `600 150px ${DISPLAY}`;
  y += 150; g.fillStyle = C.text; g.fillText('The', L, y);
  y += 144; g.fillStyle = C.amber; g.fillText(adj, L, y);
  g.fillStyle = C.text;
  for (const ln of wrap(g, rest.join(' '), CW)) { y += 144; g.fillText(ln, L, y); }

  // Figures
  y += 80;
  g.fillStyle = 'rgba(239,233,222,0.1)'; g.fillRect(L, y, CW, 2);
  const figs = [
    [s.logs.toLocaleString('en-US'), 'films'],
    [s.hours.toLocaleString('en-US'), 'hours'],
    [s.medianYear ? String(s.medianYear) : 'n/a', 'median year'],
    [s.crowd ? `${s.crowd.meanDiff >= 0 ? '+' : '−'}${Math.abs(s.crowd.meanDiff).toFixed(1)}★` : 'n/a', 'vs the crowd'],
  ];
  const fw = CW / 4;
  figs.forEach(([v, k], i) => {
    g.fillStyle = C.text; g.font = `500 84px ${DISPLAY}`; g.fillText(v, L + i * fw, y + 112);
    g.fillStyle = C.muted; g.font = `400 28px ${SANS}`; g.fillText(k, L + i * fw, y + 156);
  });
  y += 204;
  g.fillStyle = 'rgba(239,233,222,0.1)'; g.fillRect(L, y, CW, 2);

  // People
  const rows = [
    ['Director', s.directors[0]],
    ['Cinematographer', s.dps[0]],
    ['Actor', s.cast[0]],
  ].filter(([, p]) => p);
  y += 24;
  for (const [role, p] of rows) {
    y += 76;
    g.fillStyle = C.muted; g.font = `400 30px ${SANS}`; g.fillText(role, L, y);
    g.fillStyle = C.text; g.font = `500 44px ${SANS}`;
    let name = p.name;
    while (g.measureText(name).width > CW - 300 - 150 && name.length > 4) name = name.slice(0, -2) + '…';
    g.fillText(name, L + 300, y);
    g.fillStyle = C.muted; g.font = `400 30px ${MONO}`; g.textAlign = 'right';
    g.fillText(`${p.count} films`, R, y); g.textAlign = 'left';
  }

  // Top-rated posters
  y += 72;
  const top = [...s.films].filter(f => f.rating != null).sort((a, b) => b.rating - a.rating || (b.logs - a.logs)).slice(0, 5);
  const gap = 20, pw = (CW - gap * 4) / 5, ph = pw * 1.5;
  const imgs = images ? await Promise.all(top.map(f => loadImg(posterUrl(f.m?.poster, 'w342')))) : top.map(() => null);
  top.forEach((f, i) => {
    const x = L + i * (pw + gap);
    g.save(); rr(g, x, y, pw, ph, 12); g.clip();
    if (imgs[i]) g.drawImage(imgs[i], x, y, pw, ph);
    else {
      g.fillStyle = `hsl(${hash(f.title) % 360} 22% 22%)`; g.fillRect(x, y, pw, ph);
      g.fillStyle = C.text; g.font = `600 30px ${DISPLAY}`;
      wrap(g, f.title, pw - 28).slice(0, 5).forEach((ln, j) => g.fillText(ln, x + 14, y + 44 + j * 31));
      g.fillStyle = C.text2; g.font = `400 20px ${MONO}`; g.fillText(String(f.year || ''), x + 14, y + ph - 16);
    }
    g.restore();
    g.fillStyle = C.amber; g.font = `400 26px ${SANS}`; g.fillText(stars(f.rating), x, y + ph + 40);
  });

  g.fillStyle = C.muted; g.font = `400 24px ${SANS}`;
  g.fillText('Made from my Letterboxd diary with Wrapped+.', L, H - 112);
  g.fillText('Not affiliated with Letterboxd. Film data from TMDB.', L, H - 78);
  return c;
}

const toBlob = c => new Promise((res, rej) => { try { c.toBlob(b => (b ? res(b) : rej(new Error('empty'))), 'image/png'); } catch (e) { rej(e); } });

export async function saveCard(s) {
  let blob;
  try { blob = await toBlob(await drawCard(s)); }
  catch { blob = await toBlob(await drawCard(s, { images: false })); } // a poster refused CORS
  const name = `wrapped-plus-${s.period}.png`;
  const file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${s.archetype.title}. My ${s.period === 'all' ? 'film life' : s.period + ' in film'}, Wrapped+.` });
      return 'shared';
    } catch (e) { if (e.name === 'AbortError') return 'shared'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}

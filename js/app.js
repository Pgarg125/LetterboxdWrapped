import { readExport, readFeed } from './importer.js';
import { TMDB, enrichAll, KEY_STORE, DEFAULT_KEY } from './tmdb.js';
import { computeStats, periodsOf, filmsInPeriod, fmtDate } from './stats.js';
import { playStory, mountPreview, posterTile, slides } from './story.js';
import { buildDemo } from './demo.js';

const $ = s => document.querySelector(s);
const demo = buildDemo();
const demoStats = computeStats(demo.lib, demo.meta, '2026');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Intro plays once the display face has loaded, so the headline never reflows mid-reveal.
Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(() => document.body.classList.add('ready'));

// Landing preview: the demo reel itself, looping.
const preview = $('#preview');
mountPreview(preview, demoStats, { onOpen: () => playStory(demoStats) });
preview.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); playStory(demoStats); } });

// Film strip: the demo's films as frames, scrubbed sideways by scroll.
const strip = $('#strip');
const frames = [...demoStats.films].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)).slice(0, 28);
strip.innerHTML = frames.map((f, i) => `<figure class="frame">${posterTile(f)}<figcaption class="mono">${String(i + 1).padStart(2, '0')}A</figcaption></figure>`).join('');
const gate = $('#gate');
let ticking = false;
const scrub = () => {
  ticking = false;
  const r = gate.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
  const travel = strip.scrollWidth - strip.parentElement.clientWidth;
  strip.style.transform = `translate3d(${-p * travel}px,0,0)`;
};
if (!reduced) {
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(scrub); } }, { passive: true });
  addEventListener('resize', scrub);
  scrub();
}

// What's in the reel: real slides from the demo, stacked like frames and fanned out by scroll.
const PROGRAM = [
  ['volume', 'How many films, and the month you couldn\'t stop'],
  ['director', 'The director you kept going back to'],
  ['dp', 'The cinematographer you never noticed'],
  ['era', 'The decade you actually live in'],
  ['world', 'How much of your year came with subtitles'],
  ['crowd', 'How far your ratings sit from the crowd'],
  ['gems', 'Films you\'d love that hardly anyone has logged'],
  ['final', 'Your taste in one line, and a card for Stories'],
];
const fan = $('#fan');
const allSlides = slides(demoStats);
const cards = PROGRAM.map(([id, cap]) => {
  const i = allSlides.findIndex(x => x.id === id);
  return i >= 0 && { x: allSlides[i], n: i + 1, cap };
}).filter(Boolean);
fan.innerHTML = cards.map(({ x, n, cap }) => `
  <figure class="card">
    <div class="card-box"><div class="screen mini" data-grade="${x.id}" aria-hidden="true" inert>
      <p class="mini-count mono">Reel ${String(n).padStart(2, '0')} / ${allSlides.length}</p>
      <section class="slide s-${x.id} current on">${x.html}</section>
    </div></div>
    <figcaption><span class="mono">Reel ${String(n).padStart(2, '0')}</span>${cap}</figcaption>
  </figure>`).join('');
const cardEls = [...fan.querySelectorAll('.card')];
const fanCap = document.createElement('p');
fanCap.className = 'fan-cap';
fan.after(fanCap);
const restCap = `${cardEls.length} of the ${allSlides.length} reels from the demo. Point at one`;
fanCap.textContent = restCap;
cardEls.forEach((c, i) => {
  c.addEventListener('pointerenter', () => { fanCap.innerHTML = `<b>Reel ${String(cards[i].n).padStart(2, '0')}</b>  ${cards[i].cap}`; });
  c.addEventListener('pointerleave', () => { fanCap.textContent = restCap; });
});
const program = $('#program');
const easeOut = t => 1 - Math.pow(1 - t, 3);
const wide = matchMedia('(min-width: 901px)');
function layFan() {
  // The minis are drawn at preview size (360 wide) and scaled to fit, so the type keeps its proportions.
  fan.style.setProperty('--k', (cardEls[0].offsetWidth / 360).toFixed(4));
  if (!wide.matches) { cardEls.forEach(c => { c.style.transform = ''; }); return; }
  const r = program.getBoundingClientRect();
  const run = r.height - innerHeight;
  const p = reduced ? 1 : Math.max(0, Math.min(1, -r.top / (run * 0.7)));
  const e = easeOut(p);
  const n = cardEls.length, mid = (n - 1) / 2;
  const w = cardEls[0].offsetWidth;
  const spread = Math.min(w * 0.92, (fan.clientWidth - w) / (n - 1));
  cardEls.forEach((c, i) => {
    const k = i - mid;
    const x0 = k * 4, r0 = (i % 2 ? 1.6 : -1.2) + k * 0.5, y0 = Math.abs(k) * 2;
    const x1 = k * spread, r1 = k * 3.6, y1 = k * k * 6;
    const x = x0 + (x1 - x0) * e, rot = r0 + (r1 - r0) * e, y = y0 + (y1 - y0) * e;
    c.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${(y - 18).toFixed(1)}px)) rotate(${rot.toFixed(2)}deg)`;
    c.style.zIndex = String(n - Math.round(Math.abs(k)));
  });
  fanCap.style.setProperty('--cap', Math.max(0, (p - 0.75) / 0.25).toFixed(2));
}
let fanQueued = false;
const queueFan = () => { if (!fanQueued) { fanQueued = true; requestAnimationFrame(() => { fanQueued = false; layFan(); }); } };
addEventListener('scroll', queueFan, { passive: true });
addEventListener('resize', queueFan);
wide.addEventListener('change', queueFan);
document.fonts.ready.then(layFan);
layFan();

// Shortcuts back up to the intake.
const backTo = el => {
  $('.hero').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  setTimeout(() => $(el).focus({ preventScroll: true }), reduced ? 0 : 600);
};
$('#to-top').addEventListener('click', () => backTo('#choose'));
$('#to-user').addEventListener('click', () => backTo('#lb-user'));

// Section reveals, once each.
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -10% 0px' });
document.querySelectorAll('[data-reveal]').forEach((el, i) => { el.style.setProperty('--d', i % 4); io.observe(el); });

document.querySelectorAll('[data-demo]').forEach(b => b.addEventListener('click', () => playStory(demoStats)));

// File intake
const drop = $('#drop');
const input = $('#file');
$('#choose').addEventListener('click', () => input.click());
input.addEventListener('change', () => input.files.length && handleFiles([...input.files]));
['dragenter', 'dragover'].forEach(ev => window.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => window.addEventListener(ev, e => {
  e.preventDefault();
  if (ev === 'dragleave' && e.relatedTarget) return;
  drop.classList.remove('over');
}));
window.addEventListener('drop', e => e.dataTransfer?.files.length && handleFiles([...e.dataTransfer.files]));

let lib = null;
let period = null;

async function handleFiles(files) {
  setDropError('');
  try {
    lib = await readExport(files);
  } catch (err) {
    setDropError(err.message);
    return;
  }
  openSetup();
}

// Username import: the local server fetches the public feed (browsers can't read letterboxd.com).
const userForm = $('#user-form');
userForm.addEventListener('submit', async e => {
  e.preventDefault();
  setDropError('');
  // Accept a bare name, @name, or a pasted profile link.
  const raw = $('#lb-user').value.trim();
  const user = (raw.match(/letterboxd\.com\/([^/?#\s]+)/i)?.[1] || raw).replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{1,40}$/.test(user)) { setDropError("That doesn't look like a Letterboxd username"); return; }
  const go = $('#user-go');
  go.disabled = true; go.textContent = 'Loading';
  try {
    const res = await fetch(`api/rss/${user}`);
    const body = await res.text();
    if (!res.ok) throw new Error(res.status === 404 && !body.includes('profile')
      ? 'Username import needs the local server. Start it with python serve.py'
      : body);
    lib = readFeed(body, user);
  } catch (err) {
    setDropError(err.message === 'Failed to fetch' ? 'Username import needs the local server. Start it with python serve.py' : err.message);
    return;
  } finally {
    go.disabled = false; go.textContent = 'Load diary';
  }
  openSetup();
});

function setDropError(msg) {
  const el = $('#drop-error');
  el.textContent = msg;
  el.hidden = !msg;
}

// Setup dialog
const setup = $('#setup');
const keyInput = $('#tmdb-key');

function openSetup() {
  const periods = periodsOf(lib);
  const recent = periods.find(p => p.count >= 10) || periods[0];
  period = recent ? recent.year : 'all';
  $('#setup-who').textContent = lib.username ? `@${lib.username}` : 'Your export';
  const src = lib.sources;
  $('#setup-count').textContent = [
    `${lib.films.length.toLocaleString('en-US')} films`,
    `${src.diary} diary`,
    src.watched && `${src.watched} marked watched`,
    src.reviews && `${src.reviews} reviews`,
    src.lists && `${src.lists} from year lists`,
  ].filter(Boolean).join(' · ');
  $('#setup-approx').hidden = !lib.datesApprox || Boolean(lib.feed);
  const feedNote = $('#setup-feed');
  feedNote.hidden = !lib.feed;
  if (lib.feed) feedNote.textContent = `From your public feed: your last ${lib.feed.count} diary entries, ${fmtDate(lib.feed.from)} to ${fmtDate(lib.feed.to)}. Drop your export for the full picture.`;

  const chips = $('#periods');
  chips.innerHTML = [...periods.slice(0, 8).map(p => [p.year, p.year, p.count]), ['all', 'All time', new Set(lib.entries.map(e => e.key)).size]]
    .map(([v, label, n]) => `<button type="button" class="chip" data-p="${v}" aria-pressed="${v === period}">${label}<span class="mono">${n.toLocaleString('en-US')}</span></button>`).join('');
  chips.onclick = e => {
    const b = e.target.closest('.chip');
    if (!b) return;
    period = b.dataset.p;
    chips.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === b));
  };

  // The built-in key means there's nothing to paste; the field only shows if that key stops working.
  keyInput.value = localStorage.getItem(KEY_STORE) || DEFAULT_KEY;
  $('#key-block').hidden = Boolean(keyInput.value);
  $('#setup-error').hidden = true;
  setup.showModal();
}

$('#setup-cancel').addEventListener('click', () => setup.close());

$('#setup-form').addEventListener('submit', async e => {
  e.preventDefault();
  const key = keyInput.value.trim();
  const err = $('#setup-error');
  if (!key) { err.textContent = 'Paste a TMDB key to continue'; err.hidden = false; return; }
  const tmdb = new TMDB(key);
  const go = $('#setup-go');
  go.disabled = true; go.textContent = 'Connecting to TMDB';
  try {
    await tmdb.validate();
  } catch (ex) {
    err.textContent = ex.message === 'Failed to fetch' ? "Couldn't reach TMDB. Check your connection" : ex.message;
    err.hidden = false;
    $('#key-block').hidden = false;
    go.disabled = false; go.textContent = 'Roll film';
    return;
  }
  if (key !== DEFAULT_KEY && $('#remember').checked) localStorage.setItem(KEY_STORE, key);
  else if (key === DEFAULT_KEY || !$('#remember').checked) localStorage.removeItem(KEY_STORE);
  go.disabled = false; go.textContent = 'Roll film';
  setup.close();
  develop(tmdb);
});

// Developing (TMDB matching)
async function develop(tmdb) {
  const films = filmsInPeriod(lib, period);
  const panel = $('#developing');
  const bar = $('#dev-bar');
  const title = $('#dev-title');
  const now = $('#dev-now');
  const count = $('#dev-count');
  title.textContent = `Developing ${films.length.toLocaleString('en-US')} films`;
  bar.style.transform = 'scaleX(0)';
  panel.hidden = false;
  document.body.classList.add('locked');
  try {
    const meta = await enrichAll(tmdb, films, (done, total, f) => {
      bar.style.transform = `scaleX(${done / total})`;
      now.textContent = `${f.name}${f.year ? ` (${f.year})` : ''}`;
      count.textContent = `${done.toLocaleString('en-US')} / ${total.toLocaleString('en-US')}`;
    });
    const stats = computeStats(lib, meta, period);
    panel.hidden = true;
    playStory(stats);
  } catch (ex) {
    panel.hidden = true;
    document.body.classList.remove('locked');
    setDropError(ex.message);
  }
}

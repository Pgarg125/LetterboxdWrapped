import { posterUrl } from './tmdb.js';
import { fmtDate } from './stats.js';
import { saveCard, canShareFiles } from './share.js';
import { Soundtrack, topFilms } from './music.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const stars = r => (r == null ? '' : '★'.repeat(Math.floor(r)) + (r % 1 ? '½' : ''));
const num = x => Math.round(x).toLocaleString('en-US');
const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Headline lines rise out of a mask, one after another.
const lines = (parts, start = 0) => parts.map((t, i) => `<span class="ln"><span style="--d:${start + i}">${t}</span></span>`).join('');
const rise = (html, d, tag = 'div', cls = '') => `<${tag} class="r ${cls}" style="--d:${d}">${html}</${tag}>`;

// Split a name into display lines and size it to the longest word.
function bigName(name, start = 1) {
  const words = name.split(' ');
  const parts = [];
  for (const w of words) {
    const last = parts.at(-1);
    if (last && (last + ' ' + w).length <= 9) parts[parts.length - 1] = last + ' ' + w;
    else parts.push(w);
  }
  const longest = Math.max(...parts.map(p => p.length));
  const size = Math.min(26, 96 / (longest * 0.47));
  return `<h2 class="big" style="--fs:${size.toFixed(2)}cqw">${lines(parts.map(esc), start)}</h2>`;
}

export function posterTile(f, cls = '') {
  const title = f.title ?? f.m?.title ?? f.film?.name;
  const year = f.year ?? f.m?.year ?? '';
  const url = posterUrl(f.poster ?? f.m?.poster, 'w342');
  if (url) return `<figure class="poster ${cls}"><img src="${url}" alt="${esc(title)}" loading="lazy" crossorigin="anonymous"></figure>`;
  return `<figure class="poster type ${cls}" style="--h:${hash(title) % 360}" aria-label="${esc(title)}"><span>${esc(title)}</span><small>${year}</small></figure>`;
}

const runners = (list, unit) => `<ol class="runners">${list.map((p, i) =>
  `<li class="r" style="--d:${6 + i}"><span class="rk">${i + 2}</span><span class="rn">${esc(p.name)}</span><span class="rc">${p.count} ${unit}</span></li>`).join('')}</ol>`;

// Slides

export function slides(s) {
  const out = [];
  const periodLabel = s.period === 'all' ? 'all time' : s.period;
  const who = s.username ? `@${esc(s.username)}` : 'Your diary';

  out.push({
    id: 'leader', dur: 3400,
    html: `
      <div class="leader" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <circle class="lead-bg" cx="100" cy="100" r="96"/>
          <circle class="lead-sweep" cx="100" cy="100" r="48" pathLength="100"/>
          <circle class="lead-ring" cx="100" cy="100" r="96"/>
          <circle class="lead-ring" cx="100" cy="100" r="80"/>
          <line class="lead-ring" x1="100" y1="0" x2="100" y2="200"/>
          <line class="lead-ring" x1="0" y1="100" x2="200" y2="100"/>
        </svg>
        <span class="lead-num">3</span>
      </div>
      <div class="foot">
        ${rise(`${who} · ${periodLabel}`, 0, 'p', 'kicker')}
        <h1 class="big" style="--fs:19cqw">${lines(['Your year', 'in film,', 'projected'], 1)}</h1>
      </div>`,
    enter(el) {
      const numEl = el.querySelector('.lead-num');
      let n = 3;
      numEl.textContent = n;
      clearInterval(el._t);
      el._t = setInterval(() => { n = Math.max(1, n - 1); numEl.textContent = n; }, 1000);
    },
    leave(el) { clearInterval(el._t); },
  });

  // Volume
  const max = Math.max(...s.timeline.map(t => t.count), 1);
  const reps = s.longest ? Math.max(1, Math.round(s.minutes / s.longest.m.runtime)) : 0;
  out.push({
    id: 'volume', dur: 7000,
    html: `
      ${rise(s.period === 'all' ? 'All told, you watched' : `In ${s.period} you watched`, 0, 'p', 'kicker')}
      <h2 class="big huge" style="--fs:${s.filmCount > 999 ? 40 : 52}cqw">${lines([`<span data-count="${s.filmCount}">${num(s.filmCount)}</span>`], 1)}</h2>
      ${rise(`films. ${s.filmCount - s.newCount ? `${num(s.newCount)} new to you, ${num(s.filmCount - s.newCount)} old friends. ` : ''}${plural(s.hours, 'hour')} in the dark.`, 2, 'p', 'lede')}
      ${s.longest ? rise(`That's ${esc(s.longest.title)} back to back ${plural(reps, 'time')}.`, 3, 'p', 'note') : ''}
      <div class="chart-bars r" style="--d:4" role="img" aria-label="Films per ${s.period === 'all' ? 'year' : 'month'}">
        ${s.timeline.map((t, i) => `<div class="bar${t === s.peak ? ' peak' : ''}" style="--v:${t.count / max};--i:${i}"><i></i><span>${s.period === 'all' ? `'${t.label.slice(2)}` : t.label[0]}</span></div>`).join('')}
      </div>
      ${rise(`<span class="dot"></span>${s.peak.long} was the busiest: ${plural(s.peak.count, 'film')}`, 5, 'p', 'caption')}`,
  });

  // Director
  const d = s.directors[0];
  if (d) out.push({
    id: 'director', dur: 7500,
    html: `
      ${rise('Director of your year', 0, 'p', 'kicker')}
      ${bigName(d.name)}
      ${rise(`${plural(d.count, 'film')}${d.avg != null ? ` · you average <span class="stars">${stars(Math.round(d.avg * 2) / 2)}</span>` : ''}`, 3, 'p', 'lede')}
      <div class="poster-row r" style="--d:4">${d.films.slice(0, 5).map(f => posterTile(f)).join('')}</div>
      ${runners(s.directors.slice(1, 5), 'films')}`,
  });

  // Cinematographer
  const dp = s.dps[0];
  if (dp && dp.count >= 2) {
    const dirs = new Set(dp.films.flatMap(f => f.m.directors));
    const why = s.dpPartner
      ? `Every one of them with ${esc(s.dpPartner)}. A package deal.`
      : `Across ${dirs.size} different directors. You have a type.`;
    out.push({
      id: 'dp', dur: 7500,
      html: `
        ${rise('The eye you kept coming back to', 0, 'p', 'kicker')}
        ${bigName(dp.name)}
        ${rise(`Photographed ${plural(dp.count, 'film')} you watched. ${why}`, 3, 'p', 'lede')}
        <ul class="film-list">${dp.films.slice(0, 5).map((f, i) => `<li class="r" style="--d:${4 + i}"><span>${esc(f.title)}</span><span class="mono">${f.year || ''}</span></li>`).join('')}</ul>
        ${runners(s.dps.slice(1, 4), 'films')}`,
    });
  }

  // Actor
  const a = s.cast[0];
  if (a && a.count >= 2) out.push({
    id: 'actor', dur: 7000,
    html: `
      ${rise('The face of your year', 0, 'p', 'kicker')}
      ${bigName(a.name)}
      ${rise(`On your screen ${plural(a.count, 'time')}${a.avg != null ? `, averaging <span class="stars">${stars(Math.round(a.avg * 2) / 2)}</span>` : ''}`, 3, 'p', 'lede')}
      <div class="poster-row r" style="--d:4">${a.films.slice(0, 5).map(f => posterTile(f)).join('')}</div>
      ${runners(s.cast.slice(1, 4), 'films')}`,
  });

  // Era
  if (s.medianYear) {
    const dmax = Math.max(...s.decades.map(x => x.count), 1);
    const behind = s.yearsBehind;
    out.push({
      id: 'era', dur: 7000,
      html: `
        ${rise('Your typical film was made in', 0, 'p', 'kicker')}
        <h2 class="big huge" style="--fs:46cqw">${lines([`<span data-count="${s.medianYear}" data-from="${s.refYear}" data-plain>${s.medianYear}</span>`], 1)}</h2>
        ${rise(behind > 1 ? `You live ${behind} years behind the release calendar.` : 'You watch films while they are still in cinemas.', 2, 'p', 'lede')}
        ${s.oldest ? rise(`Oldest: ${esc(s.oldest.title)}, ${s.oldest.year}`, 3, 'p', 'note') : ''}
        <ul class="hbars">${s.decades.map((x, i) => `<li class="r${x === s.topDecade ? ' peak' : ''}" style="--d:${4 + i * 0.5};--v:${x.count / dmax}"><span class="mono">${x.decade}s</span><i></i><span class="mono rc">${x.count}</span></li>`).join('')}</ul>`,
    });
  }

  // World
  if (s.countries.length >= 2) {
    const cmax = s.countries[0].count;
    out.push({
      id: 'world', dur: 7000,
      html: `
        ${rise('Subtitles were on for', 0, 'p', 'kicker')}
        <h2 class="big huge" style="--fs:50cqw">${lines([`<span data-count="${Math.round(s.subtitled * 100)}">${Math.round(s.subtitled * 100)}</span>%`], 1)}</h2>
        ${rise(`of your films. ${plural(s.countries.length, 'country', 'countries')}, ${plural(s.languages.length, 'language')}.`, 2, 'p', 'lede')}
        <ul class="hbars wide">${s.countries.slice(0, 6).map((c, i) => `<li class="r${i === 0 ? ' peak' : ''}" style="--d:${3 + i * 0.5};--v:${c.count / cmax}"><span>${esc(c.name)}</span><i></i><span class="mono rc">${c.count}</span></li>`).join('')}</ul>`,
    });
  }

  // You vs the crowd
  if (s.crowd) {
    const c = s.crowd;
    const sign = c.meanDiff >= 0 ? '+' : '−';
    const head = Math.abs(c.meanDiff) < 0.15 ? ['You and the', 'crowd agree'] : c.meanDiff > 0 ? ['Kinder than', 'the crowd'] : ['Harder than', 'the crowd'];
    const X = v => 20 + ((v - 0.5) / 4.5) * 260, Y = v => 280 - ((v - 0.5) / 4.5) * 260;
    const marked = new Set([c.loved[0]?.f.key, c.hated[0]?.f.key].filter(Boolean));
    const dots = c.pairs.map((p, i) => `<circle style="--i:${i}" class="${marked.has(p.f.key) ? 'hot' : ''}" cx="${X(p.crowd).toFixed(1)}" cy="${Y(p.you).toFixed(1)}" r="${marked.has(p.f.key) ? 5 : 3.5}"/>`).join('');
    const label = (p, dy) => p ? `<text class="hot-label" x="${Math.min(X(p.crowd) + 9, 200).toFixed(1)}" y="${(Y(p.you) + dy).toFixed(1)}">${esc(short(p.f.title, 22))}</text>` : '';
    out.push({
      id: 'crowd', dur: 8000,
      html: `
        ${rise('You vs the crowd', 0, 'p', 'kicker')}
        <h2 class="big" style="--fs:19cqw">${lines(head, 1)}</h2>
        ${rise(`<span class="fig">${sign}${Math.abs(c.meanDiff).toFixed(2)}★</span> per film against TMDB's average. You agreed within half a star on ${Math.round(c.agree * 100)}% of them.`, 3, 'p', 'lede')}
        <figure class="scatter r" style="--d:4">
          <svg viewBox="0 0 300 300" role="img" aria-label="Your rating against the crowd's for ${c.pairs.length} films">
            ${[1, 2, 3, 4, 5].map(v => `<line class="grid" x1="20" x2="280" y1="${Y(v)}" y2="${Y(v)}"/><line class="grid" y1="20" y2="280" x1="${X(v)}" x2="${X(v)}"/>`).join('')}
            <line class="diag" x1="${X(0.5)}" y1="${Y(0.5)}" x2="${X(5)}" y2="${Y(5)}"/>
            ${dots}
            ${label(c.loved[0], -8)}${label(c.hated[0], 16)}
          </svg>
          <figcaption><span>Crowd →</span><span>You ↑</span></figcaption>
        </figure>`,
    });

    if (c.loved.length || c.hated.length) {
      const take = (p, i) => `<li class="r" style="--d:${i}">${posterTile(p.f, 'sm')}<div><b>${esc(p.f.title)}</b><span class="mono">You <span class="stars">${stars(p.you)}</span> · crowd ${p.crowd.toFixed(1)}</span></div></li>`;
      out.push({
        id: 'takes', dur: 8000,
        html: `
          ${rise('Hot takes', 0, 'p', 'kicker')}
          ${c.loved.length ? `<h3 class="sub r" style="--d:1">You loved it. They didn't.</h3><ul class="takes">${c.loved.slice(0, 2).map((p, i) => take(p, 2 + i)).join('')}</ul>` : ''}
          ${c.hated.length ? `<h3 class="sub r" style="--d:4">They loved it. You didn't.</h3><ul class="takes">${c.hated.slice(0, 2).map((p, i) => take(p, 5 + i)).join('')}</ul>` : ''}`,
      });
    }
  }

  // Habits
  const h = s.habits;
  const cells = [
    [`${h.topDow}s`, `your film night, ${plural(h.topDowCount, 'film')}`],
    h.streak.len > 1 ? [`${h.streak.len} days`, `longest streak, ending ${fmtDate(h.streak.end)}`] : null,
    h.busiestDay && h.busiestDay[1] > 1 ? [`${h.busiestDay[1]} films`, `on ${fmtDate(h.busiestDay[0])}, your longest day`] : null,
    h.rewatches ? [`${h.rewatches}`, h.mostRewatched ? `rewatches, mostly ${esc(h.mostRewatched.title)}` : 'rewatches'] : null,
    h.fives ? [`${h.fives}`, `films got five stars`] : null,
    h.avgRating != null ? [`${h.avgRating.toFixed(2)}★`, `your average rating`] : null,
  ].filter(Boolean).slice(0, 4);
  if (!s.datesApprox) out.push({
    id: 'habits', dur: 6500,
    html: `
      ${rise('How you watched', 0, 'p', 'kicker')}
      <h2 class="big" style="--fs:19cqw">${lines(['Creature', 'of habit'], 1)}</h2>
      <div class="chart-bars week r" style="--d:2" role="img" aria-label="Films by day of the week">
        ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((lbl, i) => { const v = h.dow[(i + 1) % 7]; return `<div class="bar${(i + 1) % 7 === h.dow.indexOf(Math.max(...h.dow)) ? ' peak' : ''}" style="--v:${v / Math.max(...h.dow, 1)};--i:${i}"><i></i><span>${lbl}</span></div>`; }).join('')}
      </div>
      <dl class="cells">${cells.map(([v, k], i) => `<div class="r" style="--d:${3 + i}"><dt>${v}</dt><dd>${k}</dd></div>`).join('')}</dl>`,
  });

  // Hidden gems
  if (s.gems.length) out.push({
    id: 'gems', dur: 9000,
    html: `
      ${rise('Next on your list', 0, 'p', 'kicker')}
      <h2 class="big" style="--fs:13cqw">${lines(["Films you'd love", 'that almost', 'nobody has seen'], 1)}</h2>
      <ul class="gems">${s.gems.slice(0, 4).map((g, i) => `
        <li class="r" style="--d:${4 + i}">${posterTile(g, 'sm')}
          <div><b>${esc(g.title)} <span class="mono">${g.year || ''}</span></b>
          <span>Because you gave ${esc(g.because.title)} <span class="stars">${stars(g.because.rating)}</span></span>
          <span class="mono">${num(g.votes)} ratings on TMDB</span></div></li>`).join('')}</ul>`,
  });

  // End credits
  const roll = [
    ['Directed by', s.directors.slice(0, 24).map(p => p.name)],
    ['Photographed by', s.dps.slice(0, 16).map(p => p.name)],
    ['Starring', s.cast.slice(0, 24).map(p => p.name)],
  ].filter(([, n]) => n.length);
  const count = roll.reduce((t, [, n]) => t + n.length, 0);
  out.push({
    id: 'credits', dur: Math.min(22000, Math.max(9000, count * 260)),
    html: `
      <div class="roll" style="--roll:${Math.min(22000, Math.max(9000, count * 260))}ms">
        <div class="roll-inner">
          <p class="roll-title">${esc(periodLabel === 'all time' ? 'All time' : periodLabel)}</p>
          ${roll.map(([role, names]) => `<section><h4>${role}</h4>${names.map(n => `<p>${esc(n)}</p>`).join('')}</section>`).join('')}
          <section class="roll-music" hidden><h4>Music</h4></section>
          <section><h4>Featuring</h4><p>${plural(s.filmCount, 'film')}</p></section>
          <section><h4>Projected for</h4><p>${who}</p></section>
        </div>
      </div>`,
  });

  // Archetype + share
  const [adj, ...rest] = s.archetype.title.replace(/^The /, '').split(' ');
  out.push({
    id: 'final', dur: 0,
    html: `
      ${rise('Your taste, in one line', 0, 'p', 'kicker')}
      <h2 class="big" style="--fs:20cqw">${lines(['The', `<em>${esc(adj)}</em>`, esc(rest.join(' '))], 1)}</h2>
      <ul class="reasons">${s.archetype.reasons.map((r, i) => `<li class="r" style="--d:${4 + i}">${esc(r)}</li>`).join('')}</ul>
      <div class="final-actions r" style="--d:8">
        <button class="btn primary" data-act="card">${canShareFiles() ? 'Share your card' : 'Save your card'}</button>
        <button class="btn" data-act="replay">Watch again</button>
      </div>
      <p class="fine r" style="--d:9">Not affiliated with Letterboxd. Film data from TMDB.</p>`,
  });

  const PULL = new Set(['dp', 'actor', 'world', 'takes', 'habits']);
  out.forEach(x => { x.fx = PULL.has(x.id) ? 'pull' : 'iris'; });

  // The songs each slide asks for, best first: soundtracks of the films the slide is about,
  // then your top films as fallbacks, rotated per slide so neighbours land on different songs.
  const ref = f => (f?.title ? { title: f.title, year: f.year } : null);
  const byRating = arr => [...arr].sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0));
  const pool = topFilms(s, 6);
  const own = {
    director: d?.films.slice(0, 3),
    dp: dp?.films.slice(0, 3),
    actor: a?.films.slice(0, 3),
    era: byRating(s.films.filter(f => f.year && Math.floor(f.year / 10) * 10 === s.topDecade?.decade)).slice(0, 3),
    world: byRating(s.films.filter(f => f.m?.lang && f.m.lang !== 'en')).slice(0, 3),
    crowd: s.crowd?.loved.map(p => p.f),
    takes: [...(s.crowd?.loved.slice(1) || []), ...(s.crowd?.hated || []).map(p => p.f)],
    habits: [s.habits.mostRewatched],
    gems: s.gems,
  };
  out.forEach((x, i) => {
    const k = pool.length ? i % pool.length : 0;
    const fallbacks = [...pool.slice(k), ...pool.slice(0, k)].map(f => ({ ...f, fallback: true }));
    x.song = [...(own[x.id] || []).map(ref).filter(Boolean), ...fallbacks];
  });
  return out;
}

const short = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);

// Player

const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  on: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/>'),
  off: svg('<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};

function reelHeader(total, { controls = true } = {}) {
  return `
    <header class="reel">
      <div class="sprockets" aria-hidden="true">${Array.from({ length: total }, () => '<span><i></i></span>').join('')}</div>
      <div class="reel-row">
        <span class="reel-count mono"></span>
        <span class="now mono" aria-live="polite"></span>
        ${controls ? `<input class="vol" type="range" min="0" max="1" step="0.05" value="0.6" aria-label="Soundtrack volume" hidden>
        <button class="icon-btn sound" aria-label="Mute soundtrack" hidden>${ICON.on}</button>
        <button class="icon-btn close" aria-label="Close story">${ICON.close}</button>` : ''}
      </div>
    </header>`;
}

// Numbers roll up to their value. A year rolls back from the year you watched in.
function countUps(el) {
  el.querySelectorAll('[data-count]').forEach(n => {
    const to = +n.dataset.count, from = n.dataset.from ? +n.dataset.from : 0;
    const fmt = v => ('plain' in n.dataset ? String(Math.round(v)) : Math.round(v).toLocaleString('en-US'));
    cancelAnimationFrame(n._raf);
    if (reduced()) { n.textContent = fmt(to); return; }
    n.textContent = fmt(from);
    const t0 = performance.now() + 250, dur = 1300;
    const step = now => {
      const p = Math.max(0, Math.min(1, (now - t0) / dur));
      n.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) n._raf = requestAnimationFrame(step);
    };
    n._raf = requestAnimationFrame(step);
  });
}

// Two cuts: an iris that opens from where you tapped, and a frame pull-down like a projector gate.
function cut(el, out, fx, origin, screen, forward) {
  const E = 'cubic-bezier(0.65,0,0.35,1)';
  if (reduced() || !forward) return el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'cubic-bezier(0.22,1,0.36,1)' });
  if (fx === 'pull') {
    out.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-24%)', opacity: 0.25 }], { duration: 700, easing: E });
    return el.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 700, easing: E });
  }
  const r = screen.getBoundingClientRect();
  const x = origin ? origin.x - r.left : r.width / 2, y = origin ? origin.y - r.top : r.height / 2;
  return el.animate(
    [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(r.width, r.height)}px at ${x}px ${y}px)` }],
    { duration: 760, easing: E });
}

function reelCore(screen, list, { loop = false, onIndex } = {}) {
  const els = [...screen.querySelectorAll('.slide')];
  const perfs = [...screen.querySelectorAll('.sprockets i')];
  const counter = screen.querySelector('.reel-count');
  let idx = -1, elapsed = 0, t0 = 0, paused = false, raf = 0;

  function go(next, origin, forward = next > idx) {
    if (next < 0 || next >= list.length || next === idx) return;
    const prev = idx;
    if (prev >= 0) list[prev].leave?.(els[prev]);
    idx = next;
    const el = els[idx];
    els.forEach((e, i) => { e.classList.toggle('current', i === idx); e.setAttribute('aria-hidden', i === idx ? 'false' : 'true'); });
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    list[idx].enter?.(el);
    countUps(el);
    counter.textContent = `Reel ${String(idx + 1).padStart(2, '0')} / ${list.length}`;
    screen.dataset.grade = list[idx].id;
    screen.closest('.hero-preview')?.setAttribute('data-grade', list[idx].id);
    if (prev >= 0) {
      const outgoing = els[prev];
      outgoing.classList.add('leaving');
      cut(el, outgoing, list[idx].fx, origin, screen, forward).onfinish = () => outgoing.classList.remove('leaving', 'on');
    }
    elapsed = 0;
    onIndex?.(idx);
  }

  function tick(now) {
    const dur = list[idx]?.dur || 0;
    if (!paused && dur) {
      elapsed += now - t0;
      if (elapsed >= dur) {
        if (idx + 1 < list.length) go(idx + 1);
        else if (loop) go(0, null, true);
      }
    }
    t0 = now;
    const p = dur ? Math.min(1, elapsed / dur) : 1;
    perfs.forEach((el, i) => { el.style.transform = `scaleX(${i < idx ? 1 : i === idx ? p : 0})`; });
    raf = requestAnimationFrame(tick);
  }

  return {
    go,
    start() { go(0); t0 = performance.now(); raf = requestAnimationFrame(tick); },
    stop() { cancelAnimationFrame(raf); list[idx]?.leave?.(els[idx]); },
    setPaused(p) { paused = p; screen.classList.toggle('paused', p); },
    get idx() { return idx; },
    get paused() { return paused; },
  };
}

// The live reel on the landing page: demo slides on a loop, no controls.
export function mountPreview(host, stats, { onOpen } = {}) {
  const list = slides(stats)
    .filter(x => !['leader', 'credits', 'final'].includes(x.id))
    .map(x => ({ ...x, dur: 4200 }));
  host.innerHTML = `${reelHeader(list.length, { controls: false })}${list.map(x => `<section class="slide s-${x.id}" aria-hidden="true">${x.html}</section>`).join('')}`;
  const reel = reelCore(host, list, { loop: true });
  reel.start();
  let visible = true;
  const sync = () => reel.setPaused(reduced() || !visible || document.hidden);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(host);
  document.addEventListener('visibilitychange', sync);
  sync();
  host.addEventListener('click', () => onOpen?.());
  return reel;
}

let active = null;

export function playStory(stats, { onClose } = {}) {
  active?.destroy();
  const list = slides(stats);
  const root = document.getElementById('story');
  root.innerHTML = `
    <div class="screen" tabindex="-1">
      ${reelHeader(list.length)}
      ${list.map(x => `<section class="slide s-${x.id}" aria-hidden="true">${x.html}</section>`).join('')}
      <div class="toast" role="status" aria-live="polite"></div>
    </div>
    <p class="story-keys mono" aria-hidden="true">Tap or → to move · hold or space to pause · M to mute · esc to close</p>`;
  root.hidden = false;
  document.body.classList.add('locked');

  const screen = root.querySelector('.screen');
  const toast = root.querySelector('.toast');
  const soundBtn = root.querySelector('.sound');
  const nowEl = root.querySelector('.now');
  const volEl = root.querySelector('.vol');
  // Each slide cues its own film's soundtrack as it comes on screen.
  const reel = reelCore(screen, list, {
    onIndex: i => {
      root.classList.toggle('at-end', i === list.length - 1);
      music.cue(list[i].song);
    },
  });
  let alive = true;

  const music = new Soundtrack(() => {
    const has = music.tracks.length > 0 || music.failed;
    soundBtn.hidden = !has;
    volEl.hidden = !has || music.failed;
    const silent = music.muted || music.blocked || music.failed;
    soundBtn.innerHTML = silent ? ICON.off : ICON.on;
    soundBtn.setAttribute('aria-label', music.failed ? 'Soundtrack unavailable' : silent ? 'Play soundtrack' : 'Mute soundtrack');
    const v = music.muted || music.failed ? 0 : music.level;
    if (document.activeElement !== volEl) volEl.value = v;
    volEl.style.setProperty('--v', v);
    volEl.setAttribute('aria-valuetext', `${Math.round(v * 100)}%`);
    nowEl.textContent = !has ? ''
      : music.failed ? 'Soundtrack unavailable'
      : music.blocked ? 'Tap the speaker for sound'
      : music.muted ? 'Sound off'
      : music.current ? `${music.current.track} · ${music.current.artist}` : '';
  });
  music.prepare(list.map(x => x.song)).then(tracks => {
    if (!alive || !tracks.length) return;
    const credit = root.querySelector('.roll-music');
    credit.insertAdjacentHTML('beforeend', tracks.map(t => `<p>${esc(t.track)}</p><small>${esc(t.artist)} · from ${esc(t.film)}</small>`).join(''));
    credit.hidden = false;
  });
  soundBtn.addEventListener('click', () => {
    music.toggle();
    if (music.failed) flash("These previews won't play in this browser");
  });
  volEl.addEventListener('input', () => music.setVolume(+volEl.value));

  const setPaused = p => { reel.setPaused(p); music.duck(p); };

  // Tap the left third to go back, anywhere else to go forward. Press and hold to pause.
  let holdTimer = 0, held = false, downAt = null;
  screen.addEventListener('pointerdown', e => {
    if (e.target.closest('button, a, input')) return;
    downAt = { x: e.clientX, y: e.clientY };
    held = false;
    holdTimer = setTimeout(() => { held = true; setPaused(true); }, 220);
  });
  screen.addEventListener('pointerup', e => {
    if (!downAt) return;
    clearTimeout(holdTimer);
    if (held) setPaused(false);
    else {
      const r = screen.getBoundingClientRect();
      if (e.clientX - r.left < r.width / 3) reel.go(reel.idx - 1);
      else reel.go(reel.idx + 1, downAt);
    }
    downAt = null;
  });
  screen.addEventListener('pointercancel', () => { clearTimeout(holdTimer); if (held) setPaused(false); downAt = null; });
  screen.addEventListener('contextmenu', e => e.preventDefault());
  const onKey = e => {
    if (e.key === 'ArrowRight') reel.go(reel.idx + 1);
    else if (e.key === 'ArrowLeft') reel.go(reel.idx - 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (e.target === volEl) return; // the slider handles its own arrows
      e.preventDefault();
      music.setVolume((music.muted ? 0 : music.level) + (e.key === 'ArrowUp' ? 0.1 : -0.1));
    }
    else if (e.key === ' ') { e.preventDefault(); setPaused(!reel.paused); }
    else if (e.key === 'm' || e.key === 'M') music.toggle();
    else if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  root.querySelector('.close').addEventListener('click', close);
  root.querySelector('[data-act="replay"]').addEventListener('click', () => {
    root.querySelectorAll('.slide').forEach(e => e.classList.remove('on'));
    reel.go(0, null, true);
  });
  root.querySelector('[data-act="card"]').addEventListener('click', async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const how = await saveCard(stats);
      flash(how === 'shared' ? 'Card shared' : 'Card saved to your downloads');
    } catch (err) {
      flash("Couldn't make the card. Try again");
      console.error(err);
    } finally { btn.disabled = false; }
  });

  function flash(msg) { toast.textContent = msg; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2600); }
  function close() { destroy(); onClose?.(); }
  function destroy() {
    alive = false;
    reel.stop();
    music.stop();
    document.removeEventListener('keydown', onKey);
    root.hidden = true; root.innerHTML = '';
    document.body.classList.remove('locked');
    active = null;
  }

  active = { destroy };
  reel.start();
  screen.focus({ preventScroll: true });
}

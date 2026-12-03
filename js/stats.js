import { filmKey } from './importer.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

export function periodsOf(lib) {
  const m = new Map();
  for (const e of lib.entries) { const y = e.date.slice(0, 4); if (!m.has(y)) m.set(y, new Set()); m.get(y).add(e.key); }
  return [...m].sort((a, b) => b[0] - a[0]).map(([year, keys]) => ({ year, count: keys.size }));
}

const entriesIn = (lib, period) => (period === 'all' ? lib.entries : lib.entries.filter(e => e.date.startsWith(period)));

export function filmsInPeriod(lib, period) {
  const byKey = new Map(lib.films.map(f => [f.key, f]));
  return [...new Set(entriesIn(lib, period).map(e => e.key))].map(k => byKey.get(k)).filter(Boolean);
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const langNames = new Intl.DisplayNames(['en'], { type: 'language' });
const OLD_REGIONS = { SU: 'Soviet Union', XC: 'Czechoslovakia', XG: 'East Germany', YU: 'Yugoslavia' };
export const countryName = code => OLD_REGIONS[code] || (() => { try { return regionNames.of(code); } catch { return code; } })();
export const languageName = code => { try { return langNames.of(code); } catch { return code; } };

export function computeStats(lib, meta, period) {
  const byKey = new Map(lib.films.map(f => [f.key, f]));
  const entries = entriesIn(lib, period)
    .map(e => ({ ...e, film: byKey.get(e.key), m: meta.get(e.key) || null }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // One record per film, carrying the latest rating given in the period.
  const uniq = new Map();
  for (const e of entries) {
    const u = uniq.get(e.key) || { key: e.key, film: e.film, m: e.m, rating: null, logs: 0, title: e.m?.title || e.film?.name, year: e.m?.year || e.film?.year };
    u.logs++;
    if (Number.isFinite(e.rating)) u.rating = e.rating;
    uniq.set(e.key, u);
  }
  const films = [...uniq.values()];
  for (const f of films) if (f.rating == null && Number.isFinite(f.film?.rating)) f.rating = f.film.rating;
  const matched = films.filter(f => f.m);
  // Seen before this period? Then it's a rewatch, even if the diary didn't say so.
  const startOf = period === 'all' ? '0000' : period;
  const newCount = films.filter(f => !f.film?.firstSeen || f.film.firstSeen.slice(0, 4) >= startOf).length;
  // Entries whose day we actually know. Bulk imports and year-lists stay out of calendars.
  const dated = entries.filter(e => !e.approx && !e.undated);
  const rated = films.filter(f => f.rating != null);

  // Volume
  const minutes = entries.reduce((s, e) => s + (e.m?.runtime || 0), 0);
  let timeline;
  if (period === 'all') {
    const ys = entries.map(e => +e.date.slice(0, 4));
    const lo = Math.min(...ys), hi = Math.max(...ys);
    timeline = Array.from({ length: hi - lo + 1 }, (_, i) => ({ label: String(lo + i), long: String(lo + i), count: 0 }));
    dated.forEach(e => timeline[+e.date.slice(0, 4) - lo].count++);
  } else {
    timeline = MONTHS.map((label, i) => ({ label, long: MONTHS_LONG[i], count: 0 }));
    dated.forEach(e => timeline[+e.date.slice(5, 7) - 1].count++);
  }
  const peak = timeline.reduce((a, b) => (b.count > a.count ? b : a), timeline[0]);
  const longest = matched.reduce((a, b) => (b.m.runtime > (a?.m.runtime || 0) ? b : a), null);

  // People
  const people = (field, depth) => {
    const map = new Map();
    for (const f of matched) {
      for (const name of (f.m[field] || []).slice(0, depth)) {
        const p = map.get(name) || { name, films: [] };
        p.films.push(f);
        map.set(name, p);
      }
    }
    return [...map.values()]
      .map(p => {
        const rs = p.films.map(f => f.rating).filter(r => r != null);
        p.films.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        return { ...p, count: p.films.length, avg: rs.length ? mean(rs) : null };
      })
      .sort((a, b) => b.count - a.count || (b.avg ?? 0) - (a.avg ?? 0));
  };
  const directors = people('directors', 3);
  const dps = people('dps', 2);
  const cast = people('cast', 6);

  // Does the top cinematographer only ever turn up with one director?
  const topDp = dps[0];
  let dpPartner = null;
  if (topDp) {
    const ds = new Set(topDp.films.flatMap(f => f.m.directors));
    if (ds.size === 1) dpPartner = [...ds][0];
  }

  // Era
  const years = films.map(f => f.year).filter(Boolean).sort((a, b) => a - b);
  const medianYear = years.length ? years[Math.floor(years.length / 2)] : null;
  const refYear = period === 'all' ? new Date().getFullYear() : +period;
  const decadeMap = new Map();
  for (const y of years) { const d = Math.floor(y / 10) * 10; decadeMap.set(d, (decadeMap.get(d) || 0) + 1); }
  const decades = [];
  if (years.length) for (let d = Math.floor(years[0] / 10) * 10; d <= Math.floor(years.at(-1) / 10) * 10; d += 10) decades.push({ decade: d, count: decadeMap.get(d) || 0 });
  const topDecade = decades.reduce((a, b) => (b.count > a.count ? b : a), decades[0]);
  const oldest = films.filter(f => f.year).sort((a, b) => a.year - b.year)[0] || null;
  const newReleases = films.filter(f => f.year && f.year >= refYear - 1).length;

  // World
  const countryMap = new Map();
  for (const f of matched) { const c = f.m.countries?.[0]; if (c) countryMap.set(c, (countryMap.get(c) || 0) + 1); }
  const countries = [...countryMap].map(([code, count]) => ({ code, name: countryName(code), count })).sort((a, b) => b.count - a.count);
  const langMap = new Map();
  for (const f of matched) if (f.m.lang) langMap.set(f.m.lang, (langMap.get(f.m.lang) || 0) + 1);
  const languages = [...langMap].map(([code, count]) => ({ code, name: languageName(code), count })).sort((a, b) => b.count - a.count);
  const subtitled = matched.length ? matched.filter(f => f.m.lang && f.m.lang !== 'en').length / matched.length : 0;

  // You vs the crowd (TMDB average, 0-10, mapped to stars)
  const pairs = matched
    .filter(f => f.rating != null && f.m.votes >= 20 && f.m.vote > 0)
    .map(f => ({ f, you: f.rating, crowd: f.m.vote / 2, diff: f.rating - f.m.vote / 2 }));
  const crowd = pairs.length >= 5 ? {
    pairs,
    meanDiff: mean(pairs.map(p => p.diff)),
    meanAbs: mean(pairs.map(p => Math.abs(p.diff))),
    loved: [...pairs].filter(p => p.diff >= 0.75).sort((a, b) => b.diff - a.diff).slice(0, 3),
    hated: [...pairs].filter(p => p.diff <= -0.75).sort((a, b) => a.diff - b.diff).slice(0, 3),
    agree: pairs.filter(p => Math.abs(p.diff) <= 0.5).length / pairs.length,
  } : null;

  // Habits
  const dow = Array(7).fill(0);
  const perDay = new Map();
  // Day-level habits only trust real watch dates, not the day you bulk-marked films as watched.
  for (const e of dated.filter(x => x.source !== 'watched')) {
    const [y, mo, d] = e.date.slice(0, 10).split('-').map(Number);
    dow[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()]++;
    perDay.set(e.date.slice(0, 10), (perDay.get(e.date.slice(0, 10)) || 0) + 1);
  }
  const days = [...perDay.keys()].sort();
  let streak = { len: days.length ? 1 : 0, end: days[0] }, run = 1;
  for (let i = 1; i < days.length; i++) {
    const gap = (Date.parse(days[i]) - Date.parse(days[i - 1])) / 864e5;
    run = gap === 1 ? run + 1 : 1;
    if (run > streak.len) streak = { len: run, end: days[i] };
  }
  const busiestDay = [...perDay].sort((a, b) => b[1] - a[1])[0] || null;
  const topDow = dow.indexOf(Math.max(...dow));
  const rewatches = Math.max(entries.filter(e => e.rewatch).length, films.length - newCount);
  const mostRewatched = films.filter(f => f.logs > 1).sort((a, b) => b.logs - a.logs)[0] || null;
  const avgRating = rated.length ? mean(rated.map(f => f.rating)) : null;
  const fives = rated.filter(f => f.rating === 5).length;

  // Hidden gems: recommendations from the films you rated highest, minus anything you have logged.
  const seen = new Set(lib.films.map(f => f.key));
  const seenIds = new Set(matched.map(f => f.m.id));
  for (const k of lib.watchlist || []) seen.add(k);
  const cand = new Map();
  for (const f of matched) {
    const weight = (f.rating ?? (f.film?.liked ? 4 : 0)) - 3;
    if (weight <= 0 && !f.film?.liked) continue;
    for (const r of f.m.recs || []) {
      if (seenIds.has(r.id) || seen.has(filmKey(r.title, r.year))) continue;
      const c = cand.get(r.id) || { ...r, score: 0, because: [] };
      c.score += Math.max(weight, 0.5);
      c.because.push(f);
      cand.set(r.id, c);
    }
  }
  const pool = [...cand.values()];
  let gems = [];
  for (const cap of [1500, 4000, Infinity]) {
    gems = pool.filter(c => c.votes <= cap && c.votes > 0).sort((a, b) => b.score - a.score || a.votes - b.votes);
    if (gems.length >= 5) break;
  }
  gems = gems.slice(0, 5).map(g => ({ ...g, because: g.because.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0] }));

  const stats = {
    period, refYear, username: lib.username, datesApprox: lib.datesApprox,
    logs: entries.length, filmCount: films.length, newCount, matchedCount: matched.length,
    sources: countSources(entries),
    hours: Math.round(minutes / 60), minutes, timeline, peak, longest,
    directors, dps, cast, dpPartner,
    medianYear, decades, topDecade, oldest, newReleases, yearsBehind: medianYear ? refYear - medianYear : null,
    countries, languages, subtitled,
    crowd,
    habits: { dow, topDow: DAYS[topDow], topDowCount: dow[topDow], streak, busiestDay, rewatches, mostRewatched, avgRating, fives, ratedCount: rated.length },
    gems,
    films,
  };
  stats.archetype = archetype(stats);
  return stats;
}

function archetype(s) {
  const top = s.directors[0];
  const focus = top && top.count >= 3 && top.count / Math.max(s.matchedCount, 1) >= 0.04;
  const behind = s.yearsBehind ?? 0;
  const avgRuntime = s.matchedCount ? s.minutes / Math.max(s.logs, 1) : 0;

  let noun, nounWhy;
  if (focus) { noun = 'Auteurist'; nounWhy = `${top.count} ${top.name} films. You follow directors, not trailers`; }
  else if (behind >= 30) { noun = 'Archivist'; nounWhy = `Your median film is from ${s.medianYear}, ${behind} years before the year you watched it`; }
  else if (s.newReleases / Math.max(s.filmCount, 1) >= 0.45) { noun = 'Premiere Chaser'; nounWhy = `${s.newReleases} of your films came out in the last two years`; }
  else if (s.filmCount >= 200) { noun = 'Completist'; nounWhy = `${s.filmCount} films. Most people manage 30`; }
  else { noun = 'Drifter'; nounWhy = `No decade, country or director held you for long`; }

  let adj, adjWhy;
  const c = s.crowd;
  if (c && c.meanDiff <= -0.45) { adj = 'Contrarian'; adjWhy = `You rate ${Math.abs(c.meanDiff).toFixed(1)} stars below the crowd on average`; }
  else if (c && c.meanDiff >= 0.45) { adj = 'Generous'; adjWhy = `You rate ${c.meanDiff.toFixed(1)} stars above the crowd on average`; }
  else if (s.subtitled >= 0.45) { adj = 'Subtitled'; adjWhy = `${Math.round(s.subtitled * 100)}% of your films weren't in English`; }
  else if (avgRuntime >= 128) { adj = 'Long-Haul'; adjWhy = `Your average sitting was ${Math.round(avgRuntime)} minutes`; }
  else if (c && c.meanAbs >= 0.7) { adj = 'Contrarian'; adjWhy = `You land ${c.meanAbs.toFixed(1)} stars from consensus, in both directions`; }
  else { adj = 'Restless'; adjWhy = `You logged a film every ${Math.max(1, Math.round(365 / Math.max(s.logs, 1)))} days`; }

  // Second-best trait, so the card has three reasons.
  let extra;
  if (s.subtitled >= 0.3 && adj !== 'Subtitled') extra = `${Math.round(s.subtitled * 100)}% of your year came with subtitles`;
  else if (s.habits.streak.len >= 4) extra = `A ${s.habits.streak.len}-day streak, ending ${fmtDate(s.habits.streak.end)}`;
  else extra = `${s.hours.toLocaleString('en-US')} hours in the dark`;

  return { title: `The ${adj} ${noun}`, reasons: [nounWhy, adjWhy, extra] };
}

export function fmtDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]} ${d}`;
}

function countSources(entries) {
  const out = {};
  for (const e of entries) out[e.source || 'diary'] = (out[e.source || 'diary'] || 0) + 1;
  return out;
}

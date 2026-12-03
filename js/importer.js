import { parseCSV } from './csv.js';

export const filmKey = (name, year) => `${String(name).trim().toLowerCase()}|${year || ''}`;

// Accepts the export zip, an unzipped folder's CSVs, or individual CSV files.
export async function readExport(files) {
  const texts = {};
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      if (!window.JSZip) throw new Error('The zip reader did not load. Check your connection, or unzip the export and drop the CSV files instead');
      const zip = await window.JSZip.loadAsync(f);
      for (const [path, entry] of Object.entries(zip.files)) {
        if (entry.dir || !/\.csv$/i.test(path)) continue;
        texts[normalize(path)] = await entry.async('string');
      }
    } else if (/\.csv$/i.test(f.name)) {
      texts[normalize(f.webkitRelativePath || f.name)] = await f.text();
    }
  }
  return buildLibrary(texts);
}

// A public RSS feed holds roughly the last 50 diary entries. Rewrite them as the
// CSV files an export would have, so the rest of the app can't tell the difference.
export function readFeed(xml, username) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error("Letterboxd sent something that isn't a feed. Try again in a minute");
  const tag = (item, name) => item.getElementsByTagName(name)[0]?.textContent.trim() ?? '';
  const q = v => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const csv = (head, rows) => [head.join(','), ...rows.map(r => r.map(q).join(','))].join('\n');

  const diary = [], ratings = new Map(), likes = new Map();
  for (const item of doc.getElementsByTagName('item')) {
    const name = tag(item, 'letterboxd:filmTitle');
    const watched = tag(item, 'letterboxd:watchedDate');
    if (!name || !watched) continue; // lists and other activity
    const year = tag(item, 'letterboxd:filmYear');
    const rating = tag(item, 'letterboxd:memberRating');
    const logged = new Date(tag(item, 'pubDate'));
    const date = isNaN(logged) ? watched : logged.toISOString().slice(0, 10);
    diary.push([date, name, year, tag(item, 'link'), rating, tag(item, 'letterboxd:rewatch') === 'Yes' ? 'Yes' : '', '', watched]);
    if (rating && !ratings.has(name + year)) ratings.set(name + year, [date, name, year, '', rating]);
    if (tag(item, 'letterboxd:memberLike') === 'Yes') likes.set(name + year, [date, name, year, '']);
  }
  if (!diary.length) throw new Error(`@${username} has no public diary entries yet`);

  const lib = buildLibrary({
    'diary.csv': csv(['Date', 'Name', 'Year', 'Letterboxd URI', 'Rating', 'Rewatch', 'Tags', 'Watched Date'], diary),
    'ratings.csv': csv(['Date', 'Name', 'Year', 'Letterboxd URI', 'Rating'], [...ratings.values()]),
    'likes/films.csv': csv(['Date', 'Name', 'Year', 'Letterboxd URI'], [...likes.values()]),
    'profile.csv': csv(['Username'], [[username]]),
  });
  const dates = diary.map(r => r[7]).sort();
  lib.feed = { count: diary.length, from: dates[0], to: dates.at(-1) };
  return lib;
}

function normalize(path) {
  const parts = path.replace(/\\/g, '/').toLowerCase().split('/');
  const name = parts.at(-1), parent = parts.at(-2), grand = parts.at(-3);
  if (parent === 'lists') return `${grand === 'deleted' ? 'deleted/' : ''}lists/${name}`;
  return ['likes', 'deleted', 'orphaned'].includes(parent) ? `${parent}/${name}` : name;
}

// Letterboxd list exports carry a small header block before the film table.
function parseList(text) {
  const t = text.replace(/^﻿/, '');
  const at = t.search(/^Position,/m);
  if (at < 0) return null;
  const hs = t.search(/^Date,/m);
  const head = (hs >= 0 && hs < at ? parseCSV(t.slice(hs, at))[0] : null) || {};
  return { name: head.Name || '', date: head.Date || '', films: parseCSV(t.slice(at)) };
}

// A real calendar date. Letterboxd sometimes exports watched dates like "0006-10-14".
const validDate = d => /^(1[89]|20)\d{2}-\d{2}-\d{2}/.test(d || '');

export function buildLibrary(texts) {
  const get = k => (texts[k] ? parseCSV(texts[k]) : []);
  const diary = [...get('diary.csv'), ...get('orphaned/diary.csv')];
  const reviews = [...get('reviews.csv'), ...get('orphaned/reviews.csv')];
  const watched = get('watched.csv');
  const ratings = get('ratings.csv');
  const watchlist = get('watchlist.csv');
  const likes = get('likes/films.csv');
  const profile = get('profile.csv')[0] || {};
  const lists = Object.entries(texts)
    .filter(([k]) => k.startsWith('lists/'))
    .map(([, t]) => parseList(t))
    .filter(Boolean);

  if (!diary.length && !watched.length && !ratings.length) {
    throw new Error("That doesn't look like a Letterboxd export. It needs diary.csv or watched.csv");
  }

  const ratingOf = new Map(ratings.map(r => [filmKey(r.Name, r.Year), parseFloat(r.Rating)]));
  const liked = new Set(likes.map(r => filmKey(r.Name, r.Year)));
  const films = new Map();
  const addFilm = (name, year) => {
    const key = filmKey(name, year);
    if (!films.has(key)) {
      films.set(key, {
        key, name: name.trim(), year: parseInt(year) || null,
        rating: ratingOf.has(key) ? ratingOf.get(key) : null,
        liked: liked.has(key), firstSeen: null,
      });
    }
    return films.get(key);
  };
  const sources = { diary: 0, watched: 0, reviews: 0, lists: 0, badDates: 0, duplicates: 0 };
  const entries = [];
  const seenIn = new Set(); // `${key}|${year}`: the film already has an entry that year
  const push = (f, e, src) => {
    entries.push({ key: f.key, ...e, source: src });
    seenIn.add(`${f.key}|${e.date.slice(0, 4)}`);
    sources[src]++;
  };

  // 1. Diary (+ orphaned diary). Broken watched dates fall back to the date it was logged.
  const diaryKeys = new Set();
  for (const r of diary) {
    const f = addFilm(r.Name, r.Year);
    let date = r['Watched Date'], approx = false;
    if (!validDate(date)) { date = r.Date; approx = true; sources.badDates++; }
    if (!validDate(date)) continue;
    // A re-imported diary repeats rows: the same film on the same day is one watch, not two.
    if (diaryKeys.has(`${f.key}|${date.slice(0, 10)}`)) { sources.duplicates++; continue; }
    const rating = parseFloat(r.Rating);
    diaryKeys.add(`${f.key}|${date.slice(0, 10)}`);
    push(f, { date, rating: Number.isFinite(rating) ? rating : f.rating, rewatch: /^yes$/i.test(r.Rewatch || ''), approx }, 'diary');
  }

  // 2. Reviews that never made it into the diary.
  for (const r of reviews) {
    const f = addFilm(r.Name, r.Year);
    const date = validDate(r['Watched Date']) ? r['Watched Date'] : r.Date;
    if (!validDate(date) || diaryKeys.has(`${f.key}|${date.slice(0, 10)}`)) continue;
    const rating = parseFloat(r.Rating);
    push(f, { date, rating: Number.isFinite(rating) ? rating : f.rating, rewatch: /^yes$/i.test(r.Rewatch || ''), approx: !validDate(r['Watched Date']) }, 'reviews');
  }

  // 3. Films marked watched without a diary log. Their date is when you marked them.
  for (const r of watched) {
    const f = addFilm(r.Name, r.Year);
    if (validDate(r.Date)) f.firstSeen = r.Date;
    if (!validDate(r.Date) || seenIn.has(`${f.key}|${r.Date.slice(0, 4)}`)) continue;
    push(f, { date: r.Date, rating: f.rating, rewatch: false, approx: false }, 'watched');
  }
  ratings.forEach(r => addFilm(r.Name, r.Year));

  // 4. Lists. A list named after a year (like "2026") counts its films toward that year,
  //    dated by when the list was made. Other lists only add to the films you've seen.
  for (const list of lists) {
    const year = /^(19|20)\d{2}$/.test(list.name.trim()) ? list.name.trim() : null;
    for (const r of list.films) {
      const f = addFilm(r.Name, r.Year);
      if (!year || seenIn.has(`${f.key}|${year}`)) continue;
      const date = list.date.startsWith(year) ? list.date : `${year}-12-31`;
      push(f, { date, rating: f.rating, rewatch: false, approx: true, undated: true }, 'lists');
    }
  }

  // First time you saw each film: earliest of watched date and any entry.
  for (const e of entries) {
    const f = films.get(e.key);
    if (!e.undated && (!f.firstSeen || e.date < f.firstSeen)) f.firstSeen = e.date;
  }

  return {
    username: profile.Username || '',
    films: [...films.values()],
    entries: entries.sort((a, b) => a.date.localeCompare(b.date)),
    watchlist: watchlist.map(r => filmKey(r.Name, r.Year)),
    reviewCount: reviews.length,
    lists: lists.map(l => ({ name: l.name, date: l.date, count: l.films.length })),
    sources,
    datesApprox: !diary.length,
  };
}

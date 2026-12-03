// Soundtrack for the reel: 30-second previews from the iTunes Search API
// (no key, CORS open). Each slide cues the soundtrack of the film it's about,
// and the reel crossfades when the song changes.
const MUTE_KEY = 'lbw:muted';
const VOL_KEY = 'lbw:volume';
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
const cache = new Map();
const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim();
const storefront = () => (navigator.language.split('-')[1] || 'US').toUpperCase();
const filmId = f => `${f.title}|${f.year || ''}`;

async function search(term, country) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=20&country=${country}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  return (await res.json()).results || [];
}

export async function findTrack(film) {
  const id = filmId(film);
  if (cache.has(id)) return cache.get(id);
  const t = norm(film.title);
  let found = null;
  for (const country of [...new Set([storefront(), 'US', 'IN'])]) {
    let results = [];
    try { results = await search(`${film.title} soundtrack`, country); } catch { continue; }
    const scored = results
      .filter(x => x.previewUrl)
      .map(x => {
        const album = norm(x.collectionName);
        const isScore = /soundtrack|motion picture|original score|\bost\b|music from|music inspired/.test(album);
        const ry = parseInt((x.releaseDate || '').slice(0, 4));
        const sameYear = film.year && ry && Math.abs(ry - film.year) <= 1;
        // A soundtrack album has to name the film. An album not labelled as one has to be
        // called exactly that (common for Hindi soundtracks) and come out the same year.
        const bareAlbum = album.replace(/\b(ep|single|deluxe( edition)?|remastered)\b/g, '').trim();
        if (isScore ? !album.includes(t) : !(bareAlbum === t && sameYear)) return null;
        const score = (isScore ? 2 : 0) + (sameYear ? 2 : 0) - (norm(x.trackName) === t ? 1 : 0);
        return { x, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score);
    if (scored.length) {
      const x = scored[0].x;
      found = { film: film.title, track: x.trackName, artist: x.artistName, url: x.previewUrl, link: x.trackViewUrl };
      break;
    }
  }
  cache.set(id, found);
  return found;
}

// Highest-rated films first, then the ones you came back to.
export function topFilms(stats, n = 6) {
  return [...stats.films]
    .filter(f => f.rating != null || f.film?.liked)
    .sort((a, b) => (b.rating ?? 4) - (a.rating ?? 4) || b.logs - a.logs || (b.film?.liked ? 1 : 0) - (a.film?.liked ? 1 : 0))
    .slice(0, n)
    .map(f => ({ title: f.title, year: f.year }));
}

function fade(audio, to, ms, done) {
  if (!audio) return;
  cancelAnimationFrame(audio._fade);
  const from = audio.volume, t0 = performance.now();
  const step = now => {
    const p = Math.min(1, (now - t0) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (to - from) * p));
    if (p < 1) audio._fade = requestAnimationFrame(step); else done?.();
  };
  audio._fade = requestAnimationFrame(step);
}

export class Soundtrack {
  constructor(onChange) {
    this.onChange = onChange;
    this.muted = localStorage.getItem(MUTE_KEY) === '1';
    const v = parseFloat(localStorage.getItem(VOL_KEY));
    this.level = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.6;
    this.blocked = false;
    this.failed = false;
    this.ducked = false;
    this.stopped = false;
    this.audio = null;
    this.current = null;
    this.wanted = null;
    this.tracks = [];            // tracks that loaded, in the order they arrived
    this.requests = new Map();   // film id -> Promise<track | null>
    this.queue = Promise.resolve();
    // Two players, started silently inside the click that opened the reel, so the browser
    // lets them play later once the tracks arrive. They alternate for crossfades.
    this.decks = [new Audio(SILENCE), new Audio(SILENCE)];
    this.deck = 0;
    for (const a of this.decks) { a.volume = 0; a.play().catch(() => {}); }
  }

  get target() { return this.muted ? 0 : this.ducked ? this.level * 0.25 : this.level; }

  // Lookups run one at a time (iTunes resets connections when hit in parallel),
  // in the order they were asked for, which is the order of the slides.
  // `urgent` skips the line: the slide on screen shouldn't wait behind the whole reel.
  request(film, urgent = false) {
    if (!film?.title) return Promise.resolve(null);
    const id = filmId(film);
    if (!this.requests.has(id)) {
      let p;
      if (urgent) p = this.load(film).catch(() => null);
      else { p = this.queue.then(() => (this.stopped ? null : this.load(film))); this.queue = p.catch(() => null); }
      this.requests.set(id, p);
    }
    return this.requests.get(id);
  }

  async load(film) {
    const found = await findTrack(film).catch(() => null);
    if (!found) return null;
    const dup = this.tracks.find(t => t.url === found.url);
    if (dup) return dup;
    // Apple serves previews as audio/x-m4p, which Chromium won't play from a URL.
    // The bytes are plain AAC, so fetch them and play them as audio/mp4.
    try {
      const res = await fetch(found.url);
      if (!res.ok) throw new Error(res.status);
      const track = { ...found, src: URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'audio/mp4' })) };
      this.tracks.push(track);
      this.onChange?.();
      return track;
    } catch (e) {
      console.warn('[soundtrack] could not fetch preview for', found.film, e);
      return null;
    }
  }

  // Queue every slide's candidates up front, in slide order, so songs are ready when their slide arrives.
  prepare(lists) {
    lists.flat().forEach(f => this.request(f));
    return this.queue.then(() => this.tracks);
  }

  // A slide asks for a ranked list of films: its own films first, then fallbacks
  // marked `fallback`. The first one with a soundtrack plays. A fallback that is
  // already playing is skipped, so neighbouring slides change song.
  cue(films) {
    const list = (Array.isArray(films) ? films : [films]).filter(f => f?.title);
    if (!list.length || this.stopped) return;
    const token = {};
    this.wanted = token;
    (async () => {
      let firstHit = null;
      for (let i = 0; i < list.length; i++) {
        const track = await this.request(list[i], i < 2);
        if (this.stopped || this.wanted !== token) return;
        if (!track) continue;
        firstHit ??= track;
        if (list[i].fallback && track === this.current) continue;
        this.play(track);
        return;
      }
      if (firstHit) this.play(firstHit);
      else if (!this.current) this.next();
    })();
  }

  next() {
    if (!this.tracks.length) return;
    const i = this.tracks.indexOf(this.current);
    this.play(this.tracks[(i + 1) % this.tracks.length], true);
  }

  play(track, force = false) {
    if (this.stopped || (!force && this.current === track)) return;
    this.deck = 1 - this.deck;
    const a = this.decks[this.deck];
    cancelAnimationFrame(a._fade);
    a._handoff = false;
    // When a preview runs out, roll into the next song rather than going quiet.
    a.ontimeupdate = () => {
      if (!a._handoff && a.duration && a.duration - a.currentTime < 2.5) { a._handoff = true; this.next(); }
    };
    a.onended = () => { if (!a._handoff) this.next(); };
    a.volume = 0;
    a.src = track.src;
    const prev = this.audio;
    this.audio = a;
    this.current = track;
    a.play()
      .then(() => { this.blocked = false; this.failed = false; this.onChange?.(); })
      .catch(e => this.handleFailure(e, track));
    fade(a, this.target, 1200);
    if (prev && prev !== a) fade(prev, 0, 1200, () => prev.pause());
    this.onChange?.();
  }

  // The browser refused to start sound without a click: wait for one.
  // Anything else means this preview is broken: drop it and move on.
  handleFailure(e, track) {
    console.warn('[soundtrack]', e.name, e.message, track?.film);
    if (e.name === 'NotAllowedError') { this.blocked = true; this.onChange?.(); return; }
    if (e.name === 'AbortError') return; // a newer play() took over
    this.tracks = this.tracks.filter(t => t !== track);
    if (this.current === track) this.current = null;
    if (this.tracks.length) this.next();
    else { this.failed = true; this.onChange?.(); }
  }

  toggle() {
    if (this.failed) { this.onChange?.(); return; }
    if (this.blocked && this.audio) {
      this.muted = false;
      const a = this.audio;
      a.play()
        .then(() => { this.blocked = false; fade(a, this.target, 400); this.onChange?.(); })
        .catch(e => this.handleFailure(e, this.current));
    } else {
      this.muted = !this.muted;
      if (!this.muted && this.level < 0.05) this.level = 0.6;
      fade(this.audio, this.target, 300);
    }
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    this.onChange?.();
  }

  setVolume(v) {
    this.level = Math.min(1, Math.max(0, v));
    localStorage.setItem(VOL_KEY, String(this.level));
    if (this.level > 0 && this.muted) { this.muted = false; localStorage.setItem(MUTE_KEY, '0'); }
    if (this.blocked && this.audio && this.level > 0) {
      this.audio.play().then(() => { this.blocked = false; this.onChange?.(); }).catch(() => {});
    }
    fade(this.audio, this.target, 80);
    this.onChange?.();
  }

  duck(on) { this.ducked = on; fade(this.audio, this.target, 400); }

  stop() {
    this.stopped = true;
    const a = this.audio;
    for (const d of this.decks) if (d !== a) d.pause();
    const free = () => this.tracks.forEach(t => URL.revokeObjectURL(t.src));
    if (a) fade(a, 0, 500, () => { a.pause(); free(); }); else free();
  }
}

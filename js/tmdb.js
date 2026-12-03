// TMDB lookups. Results are trimmed down and cached in localStorage so a second run is instant.
const API = 'https://api.themoviedb.org/3';
const CACHE = 'lbw:tmdb:v1:';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export const KEY_STORE = 'lbw:tmdb-key';
// Optional key for your own machine: put `export default 'your key';` in js/key.local.js.
// That file is in .gitignore, so it never ends up in the repo. A key saved in the browser wins.
export const LOCAL_KEY = await import('./key.local.js').then(m => String(m.default || ''), () => '');

export class TMDB {
  constructor(key) {
    this.key = key.trim();
    this.bearer = this.key.startsWith('eyJ'); // v4 read access token
  }

  async get(path, params = {}, attempt = 0) {
    const url = new URL(API + path);
    if (!this.bearer) params.api_key = this.key;
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    const res = await fetch(url, { headers: this.bearer ? { Authorization: `Bearer ${this.key}` } : {} });
    if (res.status === 429 && attempt < 4) { await sleep(800 * (attempt + 1)); return this.get(path, params, attempt + 1); }
    if (res.status === 401) throw new Error('TMDB did not accept that key');
    if (!res.ok) throw new Error(`TMDB returned ${res.status}`);
    return res.json();
  }

  validate() { return this.get('/configuration'); }

  async film(name, year) {
    const ck = CACHE + `${name.toLowerCase()}|${year || ''}`;
    const hit = localStorage.getItem(ck);
    if (hit) return JSON.parse(hit);

    let found = await this.get('/search/movie', { query: name, primary_release_year: year, include_adult: 'false' });
    let pick = found.results?.[0];
    if (!pick && year) {
      found = await this.get('/search/movie', { query: name, year, include_adult: 'false' });
      pick = found.results?.[0];
    }
    if (!pick) found = await this.get('/search/movie', { query: name }), pick = found.results?.[0];

    let slim = null;
    if (pick) {
      const d = await this.get(`/movie/${pick.id}`, { append_to_response: 'credits,recommendations' });
      slim = slimFilm(d);
    }
    try { localStorage.setItem(ck, JSON.stringify(slim)); } catch { /* storage full: skip caching */ }
    return slim;
  }
}

const yearOf = s => parseInt((s || '').slice(0, 4)) || null;

function slimFilm(d) {
  const crew = d.credits?.crew || [];
  return {
    id: d.id,
    title: d.title,
    year: yearOf(d.release_date),
    runtime: d.runtime || 0,
    genres: (d.genres || []).map(g => g.name),
    countries: d.origin_country?.length ? d.origin_country : (d.production_countries || []).map(c => c.iso_3166_1),
    lang: d.original_language,
    vote: d.vote_average || 0,
    votes: d.vote_count || 0,
    poster: d.poster_path || null,
    directors: crew.filter(c => c.job === 'Director').map(c => c.name),
    dps: crew.filter(c => c.job === 'Director of Photography').map(c => c.name),
    cast: (d.credits?.cast || []).slice(0, 6).map(c => c.name),
    recs: (d.recommendations?.results || []).slice(0, 12).map(r => ({
      id: r.id, title: r.title, year: yearOf(r.release_date), poster: r.poster_path || null,
      votes: r.vote_count || 0, vote: r.vote_average || 0,
    })),
  };
}

// Look up every film with a small worker pool. Returns Map(filmKey -> slim | null).
export async function enrichAll(tmdb, films, onProgress = () => {}) {
  const out = new Map();
  let next = 0, done = 0;
  const worker = async () => {
    while (next < films.length) {
      const f = films[next++];
      try { out.set(f.key, await tmdb.film(f.name, f.year)); }
      catch (err) {
        if (/did not accept/.test(err.message)) throw err;
        out.set(f.key, null);
      }
      onProgress(++done, films.length, f);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return out;
}

export const posterUrl = (path, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : null);

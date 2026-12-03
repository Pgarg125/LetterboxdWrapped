# Wrapped+ for Letterboxd

Spotify does Wrapped. Letterboxd gives you a stats page. I wanted the Wrapped version for films, so I built one.

You give it your Letterboxd diary and it plays your year back as a story reel: the director you kept going back to, the cinematographer you didn't realise you had a thing for, the actor who showed up most, which decade you live in, how many films came with subtitles, how far your ratings drift from everyone else's, and a handful of films you'd probably love that hardly anyone has logged. It ends with a one-line read on your taste and a card you can save for Stories.

![The last frame of the reel](media/reel.jpg)

There's a 20-second walkthrough in [media/launch.mp4](media/launch.mp4).

## Running it

It's plain HTML and JS with no build step. You do need the little Python server, because it turns off caching and fetches Letterboxd feeds for the username option:

```
python serve.py
```

Then open http://localhost:5178. Use `python serve.py --lan` if you want to open it on your phone over the same Wi-Fi.

## Getting your films in

There are two ways:

- **The export (best).** On Letterboxd go to Settings → Data → Export your data, then drop the zip on the page. This has your whole history.
- **Your username.** Type it in and it reads your public RSS feed. It's quick, but the feed only has your last 50 or so diary entries, so it's more "what I've been watching lately" than a full year.

Film details (directors, cast, crew, runtimes, recommendations) come from TMDB, so you need a free API key from [themoviedb.org](https://www.themoviedb.org/settings/api). Paste it in the setup screen the first time and it's remembered in that browser. If you'd rather not paste it at all, make `js/key.local.js` containing

```js
export default 'your key here';
```

That file is gitignored, so your key stays on your machine. Lookups get cached in localStorage, so the second run is basically instant.

Your diary never leaves the browser tab. Only film titles go to TMDB.

## How it counts

Letterboxd spreads your year over a bunch of files, and none of them is complete on its own. My manual count for 2026 was 141 and the first version of this said 92, so this part took a while. Here's what it does now:

- `diary.csv` is the base. Some rows have broken watch dates like `0006-10-14`. Those fall back to the date you logged them and stay out of the calendar charts.
- Reviews that never made it into the diary get added.
- Films you only marked as watched (no diary entry) count toward the total and the months, but not toward day-of-week habits. Otherwise one bulk-marking session turns into your "busiest day".
- A list named after a year, like `2026`, adds any film from it that isn't already counted.
- If you re-imported your diary at some point, you'll have the same film on the same day twice. That counts once.

Each film counts once per year. If you'd already seen a film in an earlier year, it's an "old friend", not a new one.

## The soundtrack

The reel plays 30-second iTunes previews from the soundtracks of the films on each slide, falling back to your top-rated films when a slide's films don't have one. The matching is picky on purpose: the album has to actually be that film's soundtrack. Before I tightened it, Fallen Angels played a country song called "When Fallen Angels Fly".

Use the slider next to the speaker for volume, or ↑/↓. M mutes.

## Where things live

- `js/importer.js` reads the zip, CSVs or RSS feed and merges them
- `js/stats.js` works out every number in the reel
- `js/story.js` has the slides and the player
- `js/tmdb.js` handles the TMDB lookups
- `js/music.js` handles the soundtrack
- `js/share.js` draws the share card
- `js/demo.js` is the demo viewer (made-up diary, real films)

## Things to know

- "The crowd" means TMDB's user average, not critics. Rotten Tomatoes or Metacritic would need an OMDb key.
- "Films nobody has seen" means films with few ratings on TMDB, not films your friends haven't seen. Importing friends' exports would make it literal, and that's probably next.
- If you host this somewhere with `js/key.local.js` in place, anyone can read that key in the page source. Leave the file out and people paste their own.

Not affiliated with Letterboxd. Film data from TMDB, but not endorsed or certified by TMDB.

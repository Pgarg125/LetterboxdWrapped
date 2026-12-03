"""Local server for Wrapped+.

Serves the site with caching turned off (so edits show up on a plain reload),
and fetches public Letterboxd RSS feeds for the username import, since a
browser page isn't allowed to read letterboxd.com directly.

    python serve.py          only this computer (http://localhost:5178)
    python serve.py --lan    also phones and laptops on the same Wi-Fi
"""
import http.server
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.request

args = [a for a in sys.argv[1:] if not a.startswith("--")]
LAN = "--lan" in sys.argv
PORT = int(args[0]) if args else 5178
os.chdir(os.path.dirname(os.path.abspath(__file__)))

USERNAME = re.compile(r"^[A-Za-z0-9_]{1,40}$")
FEED_TTL = 600  # seconds; Letterboxd only refreshes the feed when you log something
feeds = {}


def fetch_feed(user):
    hit = feeds.get(user.lower())
    if hit and time.time() - hit[0] < FEED_TTL:
        return hit[1]
    req = urllib.request.Request(
        f"https://letterboxd.com/{user}/rss/",
        headers={"User-Agent": "Mozilla/5.0 (Wrapped+ local server)"},
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        body = res.read()
    feeds[user.lower()] = (time.time(), body)
    return body


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript", ".mjs": "text/javascript"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_GET(self):
        if self.path.startswith("/api/rss/"):
            return self.rss(self.path[len("/api/rss/"):].split("?")[0].strip("/"))
        # No js/key.local.js yet: hand back an empty key instead of a 404.
        if self.path.split("?")[0] == "/js/key.local.js" and not os.path.exists(os.path.join(self.directory, "js", "key.local.js")):
            return self.reply(200, "export default '';", "text/javascript; charset=utf-8")
        return super().do_GET()

    def rss(self, user):
        if not USERNAME.match(user):
            return self.reply(400, "That doesn't look like a Letterboxd username")
        try:
            body = fetch_feed(user)
        except urllib.error.HTTPError as e:
            return self.reply(404 if e.code == 404 else 502, "No public profile with that username" if e.code == 404 else f"Letterboxd answered {e.code}")
        except (urllib.error.URLError, TimeoutError):
            return self.reply(502, "Couldn't reach Letterboxd")
        self.send_response(200)
        self.send_header("Content-Type", "application/rss+xml; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def reply(self, code, text, kind="text/plain; charset=utf-8"):
        data = text.encode()
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def lan_ip():
    # Asks the OS which interface it would use to reach the internet; nothing is sent.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("8.8.8.8", 80))
            return s.getsockname()[0]
        except OSError:
            return None


if __name__ == "__main__":
    print(f"Wrapped+ on http://localhost:{PORT}")
    if LAN:
        print(f"On your phone (same Wi-Fi): http://{lan_ip() or '<this PC IP>'}:{PORT}")
    http.server.ThreadingHTTPServer(("0.0.0.0" if LAN else "127.0.0.1", PORT), Handler).serve_forever()

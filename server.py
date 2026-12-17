"""Minimal local server with fallback for the app's history-based routes."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parent


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        requested = self.translate_path(self.path)
        if self.path == "/" or (not Path(requested).exists() and not Path(self.path).suffix):
            self.path = "/index.html"
        return super().send_head()


if __name__ == "__main__":
    address = ("127.0.0.1", 4173)
    print(f"SmartSupply AI demo running at http://{address[0]}:{address[1]}")
    ThreadingHTTPServer(address, AppHandler).serve_forever()

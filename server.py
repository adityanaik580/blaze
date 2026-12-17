"""Minimal local server with fallback for the app's history-based routes."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import json
import os


ROOT = Path(__file__).resolve().parent


class AppHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        requested = self.translate_path(self.path)
        if not Path(requested).exists() and not Path(self.path).suffix:
            self.path = "/index.html"
        return super().send_head()

    def do_GET(self):
        if self.path == "/runtime-config.js":
            payload = {
                "apiBaseUrl": os.environ.get("VITE_API_BASE_URL", "http://127.0.0.1:8000").strip(),
                "inventoryForecastPath": os.environ.get("VITE_INVENTORY_FORECAST_PATH", "").strip(),
                "googleMapsApiKey": os.environ.get("VITE_GOOGLE_MAPS_API_KEY", "").strip(),
                "googleMapsMapId": os.environ.get("VITE_GOOGLE_MAPS_MAP_ID", "").strip(),
            }
            body = f"window.RUNTIME_CONFIG = {json.dumps(payload)};".encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


if __name__ == "__main__":
    address = ("127.0.0.1", int(os.environ.get("PORT", "4173")))
    print(f"SmartSupply AI demo running at http://{address[0]}:{address[1]}")
    ThreadingHTTPServer(address, AppHandler).serve_forever()

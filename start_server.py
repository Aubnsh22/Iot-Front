import http.server
import socketserver
import os

PORT = 8000
DIRECTORY = "dashboard"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

print(f"🌐 Starting server at http://localhost:{PORT}")
print(f"📂 Serving files from: {os.path.abspath(DIRECTORY)}")
print("🔗 Open: http://localhost:8000/index.html")
print("Press Ctrl+C to stop\n")

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    httpd.serve_forever()
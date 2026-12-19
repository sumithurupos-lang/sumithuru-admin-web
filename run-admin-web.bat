@echo off
title CloudPOS Admin Dashboard Web Hub
cd /d "%~dp0"

echo ========================================================
echo   CloudPOS — Real-Time Admin Web Hub (No-Cache Server)
echo   Starting web server on http://localhost:3000 ...
echo ========================================================

start "" cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:3000"
python -c "import http.server, socketserver; socketserver.TCPServer.allow_reuse_address = True; Handler = type('NoCacheHandler', (http.server.SimpleHTTPRequestHandler,), {'end_headers': lambda self: (self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0'), self.send_header('Pragma', 'no-cache'), self.send_header('Expires', '0'), http.server.SimpleHTTPRequestHandler.end_headers(self))}); http.server.ThreadingHTTPServer(('', 3000), Handler).serve_forever()"
pause

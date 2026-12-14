import os
import sys
import time
import socket
import threading
import uvicorn
import webview

# Ensure backend module can be imported
base_dir = getattr(sys, '_MEIPASS', os.path.abspath(os.path.dirname(__file__)))
if base_dir not in sys.path:
    sys.path.insert(0, base_dir)

from backend.app.main import app

def find_available_port(start_port=8000, max_attempts=50):
    """Find an available port starting from start_port."""
    for port in range(start_port, start_port + max_attempts):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(('127.0.0.1', port))
                return port
            except OSError:
                continue
    return start_port

def run_server(host, port):
    """Run uvicorn server in background thread."""
    config = uvicorn.Config(
        app=app,
        host=host,
        port=port,
        log_level="warning",
        access_log=False
    )
    server = uvicorn.Server(config)
    server.run()

def wait_for_server(host, port, timeout=10.0):
    """Wait until the FastAPI backend accepts connections."""
    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            with socket.create_connection((host, port), timeout=0.5):
                return True
        except OSError:
            time.sleep(0.1)
    return False

def main():
    host = "127.0.0.1"
    port = find_available_port(8000)

    # Start FastAPI backend in a daemon thread
    server_thread = threading.Thread(target=run_server, args=(host, port), daemon=True)
    server_thread.start()

    # Wait for the backend to be responsive
    wait_for_server(host, port)

    url = f"http://{host}:{port}/?v={int(time.time())}"

    # Create PyWebView native window
    # Microsoft Edge WebView2 on Windows provides smooth hardware acceleration & modern web support
    window = webview.create_window(
        title="Gruhastha 1.0.1",
        url=url,
        width=1360,
        height=880,
        min_size=(960, 640),
        maximized=True,
        background_color="#000000"
    )

    # webview.start blocks until the user closes the window
    webview.start(private_mode=False)

if __name__ == "__main__":
    main()

"""Start the local simulator and open the served dashboard."""
import socket
import threading
import time
import webbrowser
from http.client import HTTPConnection

import uvicorn


def open_when_ready(port):
    for _ in range(120):
        connection = HTTPConnection("127.0.0.1", port, timeout=1)
        try:
            connection.request("GET", "/api/simulator/model")
            if connection.getresponse().status == 200:
                webbrowser.open(f"http://127.0.0.1:{port}/")
                return
        except OSError:
            pass
        finally:
            connection.close()
        time.sleep(0.25)


if __name__ == "__main__":
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        port = listener.getsockname()[1]
        print(f"Dashboard: http://127.0.0.1:{port}/", flush=True)
        threading.Thread(target=open_when_ready, args=(port,), daemon=True).start()
        uvicorn.Server(uvicorn.Config("src.web.app:app")).run(sockets=[listener])

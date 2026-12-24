import functools
import http.server
import ssl
import sys


class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def send_error(self, code, message=None, explain=None):
        self.send_response(code, message)
        self.send_header("Content-Length", "0")
        self.end_headers()


site, certificate, key = sys.argv[1:]
context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
context.minimum_version = ssl.TLSVersion.TLSv1_3
context.load_cert_chain(certificate, key)
server = http.server.ThreadingHTTPServer(("127.0.0.1", 443), functools.partial(Handler, directory=site))
server.socket = context.wrap_socket(server.socket, server_side=True)
server.serve_forever()

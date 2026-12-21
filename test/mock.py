"""Mock of the Smarfle public API (shapes from https://www.smarfle.com/api/v1/openapi.json) that logs every request."""
import json, sys, uuid
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

LOG = sys.argv[2] if len(sys.argv) > 2 else 'requests.log'
TOKEN = 'Bearer smk_mocktestkey'
hooks = {}


def cust(i):
    return {"id": f"c{i}", "object": "customer", "first_name": f"Test{i}", "last_name": "Person", "company_name": None,
            "email": f"t{i}@example.com", "phone": None, "status": "lead", "address": None, "notes": None, "tags": [],
            "created_at": "2026-12-21T00:00:00Z", "updated_at": "2026-12-21T00:00:00Z"}


def page(items, qs):
    limit = int(qs.get('limit', ['25'])[0])
    start = int(qs.get('cursor', ['0'])[0])
    chunk = items[start:start + limit]
    nxt = start + limit
    more = nxt < len(items)
    return {"object": "list", "data": chunk, "has_more": more, "next_cursor": str(nxt) if more else None}


ALL_CUSTOMERS = [cust(i) for i in range(1, 131)]


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, obj, headers=None):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def handle_any(self, method):
        u = urlparse(self.path)
        qs = parse_qs(u.query)
        n = int(self.headers.get('Content-Length') or 0)
        raw = self.rfile.read(n) if n else b''
        body = json.loads(raw) if raw else None
        with open(LOG, 'a') as f:
            f.write(json.dumps({"method": method, "path": u.path, "qs": qs, "body": body,
                                "auth_ok": self.headers.get('Authorization') == TOKEN}) + '\n')
        if self.headers.get('Authorization') != TOKEN:
            return self.send(401, {"error": {"code": "unauthorized", "message": "Invalid API key."}})
        p = u.path.removeprefix('/api/v1')
        if p == '/me':
            return self.send(200, {"object": "account", "business": {"name": "Mock Pest Co"}, "key": {"access": "write"}})
        if p == '/customers' and method == 'GET':
            items = ALL_CUSTOMERS
            if 'q' in qs:
                items = [c for c in items if qs['q'][0].lower() in c['first_name'].lower()]
            return self.send(200, page(items, qs))
        if p == '/customers' and method == 'POST':
            return self.send(201, {**cust(999), **body, "id": "c999"})
        if p.startswith('/customers/') and method == 'GET':
            return self.send(200, cust(p.split('/')[-1].lstrip('c') or 1))
        if p.startswith('/customers/') and method == 'PATCH':
            return self.send(200, {**cust(1), **body, "id": p.split('/')[-1]})
        if p == '/jobs' and method == 'POST':
            return self.send(201, {"id": "j1", "object": "job", "status": "requested", **body})
        if p == '/jobs' and method == 'GET':
            return self.send(200, page([{"id": f"j{i}", "object": "job", "status": "scheduled"} for i in range(3)], qs))
        if p.startswith('/jobs/'):
            return self.send(200, {"id": p.split('/')[-1], "object": "job", "status": "scheduled"})
        if p == '/invoices':
            return self.send(200, page([{"id": "i1", "object": "invoice", "status": "paid", "total": 120}], qs))
        if p.startswith('/invoices/'):
            return self.send(200, {"id": p.split('/')[-1], "object": "invoice", "items": [{"description": "Ant treatment"}]})
        if p == '/services':
            return self.send(200, page([{"id": "s1", "object": "service", "name": "Ant treatment", "price": 120}], qs))
        if p == '/webhooks' and method == 'GET':
            return self.send(200, {"object": "list", "data": [{"id": k, **v, "active": True} for k, v in hooks.items()],
                                   "has_more": False, "next_cursor": None})
        if p == '/webhooks' and method == 'POST':
            wid = str(uuid.uuid4())
            hooks[wid] = {"url": body['url'], "events": body['events']}
            with open('hook.json', 'w') as f:
                json.dump({"id": wid, "url": body['url'], "secret": "whsec_mocksecret"}, f)
            return self.send(201, {"id": wid, "object": "webhook", "url": body['url'], "events": body['events'],
                                   "active": True, "secret": "whsec_mocksecret"})
        if p.startswith('/webhooks/') and method == 'DELETE':
            hooks.pop(p.split('/')[-1], None)
            return self.send(200, {"id": p.split('/')[-1], "deleted": True})
        return self.send(404, {"error": {"code": "not_found", "message": "Not found."}})

    def do_GET(self):
        self.handle_any('GET')

    def do_POST(self):
        self.handle_any('POST')

    def do_PATCH(self):
        self.handle_any('PATCH')

    def do_DELETE(self):
        self.handle_any('DELETE')


HTTPServer(('127.0.0.1', int(sys.argv[1])), H).serve_forever()

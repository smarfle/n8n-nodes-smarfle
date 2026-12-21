import json, sys
reqs = [json.loads(l) for l in open('requests.log')]
fails = []
def find(method, path, pred=lambda r: True):
    return [r for r in reqs if r['method'] == method and r['path'] == '/api/v1' + path and pred(r)]
def expect(cond, msg):
    print(('PASS ' if cond else 'FAIL ') + msg)
    if not cond: fails.append(msg)
q = lambda r, k: (r['qs'].get(k) or [None])[0]
expect(all(r['auth_ok'] for r in reqs), 'every request carried the Bearer API key')
c = find('POST', '/customers')
expect(len(c) == 1 and c[0]['body'] == {'first_name': 'Jane', 'email': 'jane@example.com', 'status': 'lead'}, f'create customer sends only filled fields: {c and c[0]["body"]}')
u = find('PATCH', '/customers/c7')
expect(len(u) == 1 and u[0]['body'] == {'phone': '5125550100'}, f'update customer sends only changed fields: {u and u[0]["body"]}')
expect(len(find('GET', '/customers/c7')) == 1, 'get customer by id')
lists = [r for r in find('GET', '/customers') if q(r, 'q') is None]
print('  return all requests:', [(q(r, 'limit'), q(r, 'cursor')) for r in lists])
cursors = [q(r, 'cursor') for r in lists]
expect(len(lists) == 2 and cursors == [None, '100'] and all(q(r, 'limit') == '100' for r in lists), f'return all reads 100 a page and follows next_cursor ({len(lists)} pages)')
out = open('actions-output.json').read()
expect('Test130' in out, 'return all brought back the last of the 130 customers')
s = find('GET', '/customers', lambda r: q(r, 'limit') == '5')
expect(len(s) == 1 and q(s[0], 'q') == 'Test1' and q(s[0], 'status') == 'lead', 'customer search filters go in the query')
j = find('POST', '/jobs')
expect(len(j) == 1 and j[0]['body'] == {'customer_id': 'c7', 'title': 'Ant treatment', 'preferred_date': '2026-12-30', 'address_city': 'Austin'}, f'job request body: {j and j[0]["body"]}')
expect(len(find('GET', '/jobs', lambda r: q(r, 'limit') == '2' and q(r, 'status') == 'scheduled')) == 1, 'jobs list with filters')
expect(len(find('GET', '/invoices/i1')) == 1, 'get invoice')
expect(len(find('GET', '/invoices', lambda r: q(r, 'status') == 'paid')) == 1, 'invoices list with status')
expect(len(find('GET', '/services', lambda r: q(r, 'active') == 'true')) == 1, 'services list, active only')
hooks = find('POST', '/webhooks')
expect(len(hooks) == 1 and sorted(hooks[0]['body']['events']) == ['client.created', 'invoice.paid'] and hooks[0]['body']['url'].startswith('http://127.0.0.1:5678/webhook/'), f'trigger subscribed on activation: {hooks and hooks[0]["body"]}')
d = json.load(open('deliveries.json'))
expect(d['good'] == 200, f'signed delivery accepted ({d["good"]})')
expect(d['bad'] == 401, f'forged delivery refused ({d["bad"]})')
expect(len(find('GET', '/customers/c42')) == 1, 'signed event started the workflow (next node fetched data.id c42)')
expect(len(find('GET', '/customers/c66')) == 0, 'forged event did not start the workflow')
print(f'{len(fails)} failed')
sys.exit(1 if fails else 0)

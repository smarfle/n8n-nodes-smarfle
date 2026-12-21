import hashlib, hmac, json, urllib.request, urllib.error
hook = json.load(open('hook.json'))
def post(payload, secret):
    body = json.dumps(payload).encode()
    sig = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    req = urllib.request.Request(hook['url'], data=body, headers={'Content-Type': 'application/json', 'X-Webhook-Signature': sig, 'X-Webhook-Timestamp': '2026-12-21T00:00:00Z'})
    try:
        return urllib.request.urlopen(req, timeout=20).status
    except urllib.error.HTTPError as e:
        return e.code
good = post({'event': 'client.created', 'timestamp': '2026-12-21T00:00:00Z', 'data': {'id': 'c42', 'first_name': 'Signed'}}, hook['secret'])
bad = post({'event': 'client.created', 'timestamp': '2026-12-21T00:00:00Z', 'data': {'id': 'c66', 'first_name': 'Forged'}}, 'whsec_wrong')
print('signed delivery ->', good, '| forged delivery ->', bad)
json.dump({'good': good, 'bad': bad}, open('deliveries.json', 'w'))

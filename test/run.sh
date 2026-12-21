#!/usr/bin/env bash
# End-to-end test: the built nodes run inside the official n8n Docker image against test/mock.py, a mock of the
# Smarfle API built from https://www.smarfle.com/api/v1/openapi.json. No real Smarfle account or key is used.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGE="${N8N_IMAGE:-docker.n8n.io/n8nio/n8n:latest}"
WORK="$(mktemp -d)"
HOME_DIR="$WORK/n8n"
PKG="$HOME_DIR/nodes/node_modules/n8n-nodes-smarfle"

mkdir -p "$PKG"
cp -r "$ROOT/dist" "$ROOT/package.json" "$PKG/"
grep -rl 'https://www.smarfle.com/api/v1' "$PKG/dist" | xargs sed -i 's#https://www.smarfle.com/api/v1#http://127.0.0.1:8789/api/v1#g'
echo '{"name":"installed-nodes","private":true,"dependencies":{"n8n-nodes-smarfle":"*"}}' > "$HOME_DIR/nodes/package.json"
chmod -R 777 "$WORK"

cd "$ROOT/test"
rm -f requests.log hook.json
python3 mock.py 8789 requests.log &
MOCK=$!
trap 'kill $MOCK 2>/dev/null || true; docker rm -f n8n-test >/dev/null 2>&1 || true' EXIT
sleep 1

ENVS=(-e N8N_ENCRYPTION_KEY=test-only-key -e N8N_DIAGNOSTICS_ENABLED=false -e N8N_WEBHOOK_URL=http://127.0.0.1:5678/ -e WEBHOOK_URL=http://127.0.0.1:5678/)
start_n8n() {
  docker rm -f n8n-test >/dev/null 2>&1 || true
  docker run -d --name n8n-test --network host -v "$HOME_DIR:/home/node/.n8n" -v "$ROOT/test:/data" "${ENVS[@]}" "$IMAGE" start >/dev/null
  for i in $(seq 1 90); do curl -sf http://127.0.0.1:5678/healthz >/dev/null && return 0; sleep 2; done
  docker logs n8n-test | tail -50; echo "n8n did not start"; exit 1
}
n8n() { docker exec n8n-test n8n "$@"; }

# First start sets n8n up (database, encryption key); then the test data goes in through its CLI.
start_n8n
n8n import:credentials --input=/data/credentials.json
n8n import:workflow --input=/data/workflow-actions.json
n8n import:workflow --input=/data/workflow-trigger.json
n8n publish:workflow --id=smarfleTrigger1 2>/dev/null || n8n update:workflow --id=smarfleTrigger1 --active=true

# The running n8n holds the task broker port, so the one-off execute gets its own.
docker exec -e N8N_RUNNERS_BROKER_PORT=5681 n8n-test n8n execute --id=smarfleActions1 --rawOutput > "$WORK/actions-output.json" 2> "$WORK/actions-stderr.txt" || {
  echo "--- execute stdout"; tail -c 4000 "$WORK/actions-output.json"; echo "--- execute stderr"; tail -c 4000 "$WORK/actions-stderr.txt"; exit 1; }
echo "execute stdout bytes: $(wc -c < "$WORK/actions-output.json")"
cp "$WORK/actions-output.json" "$ROOT/test/actions-output.json"

# Restart so n8n activates the trigger workflow; it subscribes through POST /webhooks on the mock.
docker restart n8n-test >/dev/null
for i in $(seq 1 90); do [ -f hook.json ] && break; sleep 2; done
[ -f hook.json ] || { docker logs n8n-test | tail -50; echo "trigger never subscribed"; exit 1; }
sleep 3
python3 send_events.py
sleep 5
docker logs n8n-test 2>&1 | tail -20
python3 check.py

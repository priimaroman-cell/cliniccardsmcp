#!/usr/bin/env bash
set -eu

if [[ -z ${CONTROL_PLANE_API_KEY:-} || -z ${CONTROL_PLANE_TUNNEL_ID:-} ]]; then
  unset CONTROL_PLANE_API_KEY CONTROL_PLANE_TUNNEL_ID
  exec node dist/src/http.js
fi

if [[ -n ${MCP_AUTH_TOKEN:-} ]]; then
  echo "MCP_AUTH_TOKEN несумісний із тунелем OpenAI" >&2
  exit 1
fi

# Кожному процесу передаємо тільки його ключ.
env -u CONTROL_PLANE_API_KEY -u CONTROL_PLANE_TUNNEL_ID node dist/src/http.js &
server=$!
env -u CLINICCARDS_API_KEY MCP_SERVER_URL="http://127.0.0.1:${PORT:-5000}/mcp" tunnel-client run &
tunnel=$!
trap 'kill "$server" "$tunnel" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
# Bash у node:22-slim підтримує wait -n.
wait -n || true
exit 1

#!/usr/bin/env bash
# Сервер і тунель в одному контейнері. Якщо падає один, виходимо, щоб хмара перезапустила обидва.
set -u
node dist/src/http.js &
tunnel-client run \
  --control-plane.tunnel-id "${CONTROL_PLANE_TUNNEL_ID:?не задано}" \
  --mcp.server-url "http://127.0.0.1:${PORT:-5000}/mcp" &
wait -n
exit 1

#!/bin/zsh
# Запускає MCP-сервер і тунель разом. Зупинити: Ctrl+C
cd "${0:A:h}" || exit 1

command -v tunnel-client >/dev/null || { echo "Спершу: brew install openai/tools/tunnel-client"; exit 1; }

PORT=$(sed -n 's/^PORT=//p' .env); PORT=${PORT:-5000}
[[ -n $TUNNEL_ID ]] || read "TUNNEL_ID?ID тунелю (tunnel_...): "
while [[ $CONTROL_PLANE_API_KEY != sk-* ]]; do
  read -rs "CONTROL_PLANE_API_KEY?Ключ OpenAI, починається з sk- (не відображається): " || exit 1; echo
done

npm run build --silent || exit 1
node dist/src/http.js &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1
kill -0 $SERVER 2>/dev/null || { echo "Сервер не запустився (порт $PORT зайнятий?)"; exit 1; }

CONTROL_PLANE_API_KEY="$CONTROL_PLANE_API_KEY" tunnel-client run \
  --control-plane.tunnel-id "$TUNNEL_ID" \
  --mcp.server-url "http://127.0.0.1:$PORT/mcp"

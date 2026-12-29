ARG TUNNEL_CLIENT_VERSION=v0.0.17
FROM ghcr.io/openai/tunnel-client:${TUNNEL_CLIENT_VERSION} AS tunnel

FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY test ./test
RUN npm test && npm prune --omit=dev

# Лише сервер (для compose.yaml на власному VPS)
FROM node:22-slim AS app
ENV PORT=5000 TZ=Europe/Kyiv
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/src/http.js"]

# Сервер і тунель разом (Railway збирає цей, останній, етап)
FROM app AS cloud
USER root
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=tunnel /usr/bin/tunnel-client /usr/bin/tunnel-client
RUN tunnel-client --version
COPY scripts/entrypoint.sh ./entrypoint.sh
USER node
CMD ["bash", "entrypoint.sh"]

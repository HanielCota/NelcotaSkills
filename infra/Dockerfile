# Build: the same Bun version as package.json, so bun.lock installs exactly.
FROM oven/bun:1.4.5-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY patches/ ./patches/
RUN bun ci
COPY . .
RUN bun run build

# Serve: the prerendered site is plain files, so Caddy is all production needs.
FROM caddy:alpine
COPY infra/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/csp.caddy /etc/caddy/csp.caddy
RUN caddy validate --config /etc/caddy/Caddyfile
COPY --from=build /app/dist/client /usr/share/caddy
USER 65534:65534
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]

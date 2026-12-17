# Build: the same Bun version as package.json, so bun.lock installs exactly.
FROM oven/bun:1.4.5-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY patches/ ./patches/
RUN bun ci
COPY . .
RUN bun run build

# Serve: the prerendered site is plain files, so nginx is all production needs.
FROM nginx:mainline-alpine
COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/client /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]

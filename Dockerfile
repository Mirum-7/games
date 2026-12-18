FROM oven/bun:1.4.2 AS bun
FROM node:22.23.0-bookworm-slim
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
# Prisma detects the system TLS library when generating the client and migrating.
RUN apt-get update && apt-get install -y --no-install-recommends libssl3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY . .
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile && bun run build
ENV NODE_ENV=production
USER node
CMD ["bun", "apps/api/dist/index.js"]

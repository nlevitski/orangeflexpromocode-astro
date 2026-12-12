FROM node:24-bookworm-slim AS builder
WORKDIR /app
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 ASTRO_TELEMETRY_DISABLED=1
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG NEXT_PUBLIC_ORIGIN=https://orangeflexpromocode.pl
ARG PUBLIC_ORIGIN=${NEXT_PUBLIC_ORIGIN}
ENV PUBLIC_ORIGIN=${PUBLIC_ORIGIN}
RUN pnpm build

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3018
COPY --from=builder --chown=node:node /app/dist ./dist
USER node
EXPOSE 3018
CMD ["node", "dist/server/entry.mjs"]

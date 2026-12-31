FROM node:24-bookworm-slim AS builder
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm run build

# adapter-node bundles every dependency into build/, so the runtime needs no node_modules.
FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080
COPY --from=builder /app/package.json ./
COPY --from=builder /app/build ./build
USER node
EXPOSE 8080
CMD ["node", "build"]

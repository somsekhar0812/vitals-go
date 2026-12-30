# Build from the repository root: docker build -f apps/api/Dockerfile .
FROM --platform=linux/amd64 node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@9.15.5 --activate
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages packages
COPY apps/api/package.json apps/api/tsconfig.json apps/api/

FROM base AS build
RUN pnpm install --frozen-lockfile --filter "@vitalsgo/api..."
COPY apps/api/prisma/schema.prisma apps/api/prisma/
COPY apps/api/src apps/api/src
RUN pnpm --filter @vitalsgo/api db:generate && pnpm --filter "@vitalsgo/api..." build

FROM base AS production
RUN pnpm install --frozen-lockfile --prod --filter "@vitalsgo/api..."
COPY --from=build /app/node_modules/.pnpm /tmp/built-store
RUN client=$(cd /tmp/built-store && ls -d @prisma+client*) \
  && cp -r "/tmp/built-store/$client/node_modules/.prisma" "node_modules/.pnpm/$client/node_modules/"
COPY --from=build /app/packages /tmp/packages
RUN for name in contracts validation; do cp -r "/tmp/packages/$name/dist" "packages/$name/"; done

# The final image has only Node.js and what the API needs to run.
FROM --platform=linux/amd64 node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY --from=production /app /app
COPY --from=build /app/apps/api/dist /app/apps/api/dist
COPY apps/api/data /app/apps/api/data
USER node
WORKDIR /app/apps/api
EXPOSE 3001
CMD ["node", "dist/main.js"]

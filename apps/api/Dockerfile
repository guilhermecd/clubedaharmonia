# API image (built from the repository root: docker build -f apps/api/Dockerfile .)
FROM node:24-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@10.28.0
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter "@clube/api..." --filter "clube-da-harmonia"
# prisma generate only reads the schema; the address is never used
RUN DATABASE_URL=postgresql://build:build@localhost/build pnpm --filter "@clube/api..." build
RUN pnpm --filter @clube/api deploy --prod --legacy /app
# keeps the migration engine inside the image, instead of downloading it at every start
RUN cd /app && DATABASE_URL=postgresql://build:build@localhost/build node_modules/.bin/prisma version

FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app ./
USER node
EXPOSE 3000
# new migrations first; if one fails the API does not start and the previous version stays up
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]

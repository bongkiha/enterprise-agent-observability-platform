FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api-server ./apps/api-server
COPY packages ./packages
RUN corepack enable && pnpm install --frozen-lockfile=false
RUN pnpm --filter @enterprise/api-server build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /workspace/apps/api-server/dist ./dist
COPY --from=build /workspace/apps/api-server/package.json ./package.json
COPY --from=build /workspace/node_modules ./node_modules
EXPOSE 3000
CMD ["node", "dist/server.js"]


FROM node:22-alpine AS build
WORKDIR /workspace
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/admin-web ./apps/admin-web
COPY packages ./packages
RUN corepack enable && pnpm install --frozen-lockfile=false
RUN pnpm --filter @enterprise/admin-web build

FROM nginx:1.27-alpine
COPY --from=build /workspace/apps/admin-web/dist /usr/share/nginx/html
EXPOSE 80


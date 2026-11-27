# Stage 1: build the PWA. Stage 2: Caddy serves it and reverse-proxies the API.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run icons && npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv

#   2. development stage: Local dev with hot reload (vite dev server)

FROM node:20-alpine as builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .

# Build arguments passed at build time (e.g. from railway.json buildArgs)
ARG VITE_API_URL
ARG VITE_APP_NAME="Eagles & Eaglets"
ARG VITE_SENTRY_DSN
ARG VITE_STORE_ENABLED

ENV VITE_API_URL=$VITE_API_URL \
    VITE_APP_NAME=$VITE_APP_NAME \
    VITE_SENTRY_DSN=$VITE_SENTRY_DSN \
    VITE_STORE_ENABLED=$VITE_STORE_ENABLED

RUN npm run build

# Local dev with hot reload
FROM node:20-alpine as development

WORKDIR /app

COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY . .

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

# Production stage (the default, so it must be last)
FROM nginx:alpine as production

# The nginx image can lag behind Alpine security fixes, so take them here.
RUN apk upgrade --no-cache && apk add --no-cache curl

RUN rm -rf /usr/share/nginx/html/*

COPY --from=builder /app/dist /usr/share/nginx/html

COPY nginx-http.conf /etc/nginx/conf.d/00-http.conf
COPY nginx-security-headers.conf /etc/nginx/security-headers.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf.template

RUN addgroup -g 1000 -S appgroup && \
    adduser -u 1000 -S appuser -G appgroup && \
    chown -R appuser:appgroup /usr/share/nginx/html && \
    chown -R appuser:appgroup /var/cache/nginx && \
    chown -R appuser:appgroup /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown -R appuser:appgroup /var/run/nginx.pid

ENV PORT=80

EXPOSE $PORT

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:${PORT:-80}/health || exit 1

CMD ["/bin/sh", "-c", "envsubst '$$PORT' < /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]

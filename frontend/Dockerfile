# syntax=docker/dockerfile:1

# ==============================================================================
# Stage 1: Dependencies — cached layer when package manifests do not change
# ==============================================================================
FROM node:22-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ==============================================================================
# Stage 2: Builder — TypeScript typecheck + Vite production bundle
# ==============================================================================
FROM deps AS builder

WORKDIR /app

COPY dev.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src

ARG VITE_API_BASE_URL=
ARG VITE_APP_NAME=AegisRAG
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_APP_NAME=${VITE_APP_NAME} \
    NODE_ENV=production

RUN npm run build

# ==============================================================================
# Stage 3: Runtime — minimal unprivileged Nginx Alpine image
# ==============================================================================
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime

LABEL org.opencontainers.image.title="AegisRAG Frontend" \
      org.opencontainers.image.description="AegisRAG Web Console & Reverse Proxy"

USER root
RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder --chown=101:101 /app/dist/dev.html /usr/share/nginx/html/index.html
COPY --from=builder --chown=101:101 /app/dist/favicon.svg /usr/share/nginx/html/favicon.svg
COPY --from=builder --chown=101:101 /app/dist/assets /usr/share/nginx/html/assets
COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf

USER 101:101

EXPOSE 8080
STOPSIGNAL SIGQUIT

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["wget", "-qO-", "http://127.0.0.1:8080/nginx-health"]

CMD ["nginx", "-g", "daemon off;"]

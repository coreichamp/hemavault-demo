# ─────────────────────────────────────────────────────────────────────────────
# HemaVault — Cloud Run single-container image
# Combines frontend build + backend runtime in one image
# ─────────────────────────────────────────────────────────────────────────────

# Stage 1: Build frontend
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build backend
FROM node:20-slim AS backend-builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci
COPY backend/tsconfig.json ./
COPY backend/src ./src
RUN npm run build

# Stage 3: Runtime — production only
FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

# Install only production dependencies
COPY backend/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled backend
COPY --from=backend-builder /app/backend/dist ./dist

# Copy DB migrations (read at startup)
COPY backend/drizzle ./drizzle

# Copy built frontend to /app/public (served by Express)
COPY --from=frontend-builder /app/frontend/dist ./public

# Cloud Run injects PORT env var (default 8080)
ENV PORT=8080
EXPOSE 8080

CMD ["node", "dist/index.js"]

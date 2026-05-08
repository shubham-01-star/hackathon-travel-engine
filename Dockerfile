# ─── Multi-Stage Dockerfile for Google Cloud Run ─────────────────────────────
# Stage 1: Build frontend
# Stage 2: Build backend
# Stage 3: Production runner (minimal image)

# ── Stage 1: Frontend Build ──────────────────────────────────────────────────
FROM node:20-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --ignore-scripts
COPY frontend/ ./
RUN npm run build

# ── Stage 2: Backend Build ───────────────────────────────────────────────────
FROM node:20-alpine AS backend-builder
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --ignore-scripts
COPY backend/ ./
RUN npm run build

# ── Stage 3: Production ─────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

# Install production dependencies only
COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --omit=dev --ignore-scripts

# Copy compiled backend
COPY --from=backend-builder /app/backend/dist ./dist

# Copy frontend build into public/ for express.static
COPY --from=frontend-builder /app/frontend/dist ./public

# Create data directory for SQLite
RUN mkdir -p /app/data

# Cloud Run injects PORT via env var
ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["node", "dist/index.js"]

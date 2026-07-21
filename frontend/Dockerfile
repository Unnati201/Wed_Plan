# ── Stage 1: Build React app ───────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build with empty API URL so all /api calls go to same-origin Express
ENV VITE_API_URL=
RUN npm run build

# ── Stage 2: Production Express server ────────────────────────
FROM node:20-alpine
WORKDIR /app

# Copy built React static files
COPY --from=builder /app/dist ./dist

# Copy server source and install only production deps
COPY package*.json ./
COPY server/ ./server/
RUN npm ci --omit=dev

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server/index.js"]

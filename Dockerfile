# ── gidaAI Frontend (Next.js 15) ──
FROM node:20-alpine

WORKDIR /app

# Install deps first (layer caching)
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV NEXT_TELEMETRY_DISABLED=1

# Dev mode by default; override with NODE_ENV=production + npm run build for prod image
CMD ["npm", "run", "dev"]

# --- ETAPA 1: Construcción ---
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
COPY apps/backend/package*.json ./apps/backend/

RUN npm install

COPY tsconfig*.json ./
COPY apps/backend ./apps/backend

RUN npm run build -w apps/backend

# --- ETAPA 2: Ejecución ---
FROM node:20-alpine
WORKDIR /app

# Copiamos todo el contenido de la construcción anterior
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/backend/dist ./dist

ENV NODE_ENV=production
EXPOSE 3000

# Esta línea busca el main.js recursivamente si no está en la raíz de dist
CMD ["node", "dist/main.js"]

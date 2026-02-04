# ==========================================
# 1. ETAPA DE CONSTRUCCIÓN (Build)
# ==========================================
FROM node:20-alpine AS build

WORKDIR /app

# VITAL: Copiar el package.json de la RAÍZ para que reconozca el monorepo
COPY package*.json ./
# Copiar el package.json específico de la app
COPY apps/frontendAdmin/package*.json ./apps/frontendAdmin/

# Instalar dependencias respetando los workspaces
RUN npm install

# Copiar el código fuente
COPY apps/frontendAdmin ./apps/frontendAdmin

# Construir usando el comando que definiste en el package.json de la raíz
RUN npm run build:admin

# ==========================================
# 2. ETAPA DE EJECUCIÓN (Servidor Web)
# ==========================================
FROM nginx:alpine

# Copiamos el resultado del build al directorio de Nginx
COPY --from=build /app/apps/frontendAdmin/dist /usr/share/nginx/html

# Ajuste de puerto (5174 como pediste) y manejo de rutas de React (SPA)
RUN sed -i 's/listen[[:space:]]*80;/listen 5174;/g' /etc/nginx/conf.d/default.conf \
    && sed -i '/index  index.html index.htm;/a \        try_files $uri $uri/ /index.html;' /etc/nginx/conf.d/default.conf

EXPOSE 517

CMD ["nginx", "-g", "daemon off;"]
# ==========================================
# 1. ETAPA DE CONSTRUCCIÓN (Build)
# ==========================================
FROM node:20-alpine AS build

WORKDIR /app

# Copiamos archivos de la raíz (Vital para Workspaces)
COPY package*.json ./
# Copiamos el package.json específico
COPY apps/frontendCliente/package*.json ./apps/frontendCliente/

# Instalamos dependencias
RUN npm install

# Copiamos el código fuente
COPY apps/frontendCliente ./apps/frontendCliente

# Construimos (Usando el workspace)
RUN npm run build -w apps/frontendCliente

# ==========================================
# 2. ETAPA DE EJECUCIÓN (Servidor Web)
# ==========================================
FROM nginx:alpine

# Copiamos los archivos estáticos generados por Vite
COPY --from=build /app/apps/frontendCliente/dist /usr/share/nginx/html

# OPCIÓN A: Si tienes el archivo fisico nginx.conf
COPY apps/frontendCliente/nginx.conf /etc/nginx/conf.d/default.conf

# OPCIÓN B: Configuración directa por comandos (Más limpio si no quieres crear archivos)
# RUN sed -i 's/listen[[:space:]]*80;/listen 5173;/g' /etc/nginx/conf.d/default.conf \
#   && sed -i '/index  index.html index.htm;/a \        try_files $uri $uri/ /index.html;' /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
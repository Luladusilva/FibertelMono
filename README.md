# Cerlum
Software de McSyra para ISP´s a medida para Fibertel


📡 ISP Billing & Customer Platform

Web · App Móvil · Cobranza · Facturación Electrónica · UISP

Plataforma integral para ISPs que permite gestionar clientes, servicios, pagos, facturación electrónica y soporte, integrándose con UISP, Izipay (Yape), NubeFact y WhatsApp, con una arquitectura moderna y escalable.

🚀 Objetivo del Proyecto

Centralizar en una sola plataforma:

Registro y gestión de clientes ISP

Sincronización de clientes y servicios con UISP

Cobranza digital (Yape vía Izipay)

Emisión automática de boletas y facturas electrónicas (SUNAT) usando NubeFact

Portal Web y App Móvil para clientes

Soporte técnico (tickets)

Notificaciones por WhatsApp

🧠 Principios de Diseño

Paga primero → factura después

1 comprobante electrónico por mes, incluso si el cliente paga varios meses juntos

Pago completo del periodo (no pagos parciales)

Una sola base de datos central (PostgreSQL)

Web y App consumen la misma API

Seguridad y auditoría desde el diseño

🏗️ Arquitectura General
[ App Móvil Cliente ] ──┐
                        ├──▶ API Core ──▶ PostgreSQL
[ Web (Astro) ] ────────┘        │
                                 ├── UISP API
                                 ├── Izipay (Yape) ──▶ Webhook
                                 ├── NubeFact (SUNAT)
                                 └── WhatsApp API
Auth: Keycloak (OIDC)

🧩 Componentes
🌐 Frontend Web

Astro

TailwindCSS

Panel cliente y panel operador

No accede directamente a la base de datos

📱 App Móvil Cliente

Flutter o React Native

Funciones:

Mis servicios

Estado de cuenta

Pago en línea

Descarga de comprobantes

Tickets de soporte

⚙️ Backend (API Core)

NestJS o Fastify

Lógica de negocio

Seguridad

Integraciones externas

🔐 Autenticación

Keycloak

OpenID Connect (OIDC)

Roles: cliente, operador, admin

🗄️ Base de Datos

PostgreSQL

Base central para:

clientes

servicios

facturación

pagos

documentos SUNAT

tickets

🧾 Facturación Electrónica

NubeFact

Emisión automática:

Boleta (DNI)

Factura (RUC)

Emisión solo después del pago confirmado

💳 Pagos

Izipay

Canal: Yape

Webhook validado e idempotente

💬 Mensajería

WhatsApp Business API

Envíos:

Estado de cuenta

Link de pago

Confirmación de pago

Comprobante disponible

🗂️ Backoffice (opcional)

NocoDB

Uso interno

Lectura / edición controlada

No expuesto al público

🔄 Flujo Principal de Pago

Se genera una invoice mensual por servicio

El cliente visualiza su deuda en la Web o App

El cliente selecciona 1 o más meses

Se genera un link Izipay

El cliente paga (Yape)

Izipay envía webhook

El backend:

valida el pago

marca invoices como pagadas

emite 1 comprobante por mes vía NubeFact

Se notifica al cliente (WhatsApp + App)

🗃️ Modelo de Datos (resumen)

customers

services

plans

invoices (una por mes)

payment_intents

payments

payment_allocations (1 pago → N invoices)

documents (boleta/factura SUNAT)

tickets

🔐 Seguridad

Webhooks con validación de firma

Idempotencia en pagos

Tokens JWT (Keycloak)

Backoffice solo por VPN o red interna

Auditoría de eventos críticos

🧱 Infraestructura (Proxmox + LXC)
Servicio	RAM	CPU
PostgreSQL	2–4 GB	2
API Core	1–2 GB	2
Keycloak	1.5 GB	2
NocoDB	512 MB	1
n8n	512 MB	1
📦 Repositorio (estructura sugerida)
/
├─ backend/
├─ web/
├─ mobile/
├─ database/
│  ├─ schema.sql
│  └─ migrations/
├─ docs/
│  ├─ architecture.md
│  ├─ flows.md
│  └─ api.md
└─ README.md

🛣️ Roadmap

 Diseño ERD final

 SQL inicial

 API base (clientes / invoices / pagos)

 Integración UISP

 Integración Izipay

 Integración NubeFact

 WhatsApp automatizado

 App móvil MVP

 Panel operador

📄 Licencia

Proyecto privado – uso interno ISP
Licencia a definir según despliegue comercial.

✨ Estado del Proyecto

🟢 Diseño cerrado
🟡 En fase de implementación
🔒 Arquitectura preparada para producción
